"""Post-campaign CPU-only comparator on the frozen seven-wire toy.
No new hardware payload. Full table checks precede compilation.
"""
import hashlib
import importlib.util
import json
import sys
from pathlib import Path
import numpy as np
from qiskit import QuantumCircuit, __version__
from qiskit.quantum_info import Operator
from qiskit.synthesis import synth_permutation_basic
from qiskit.synthesis import synth_qft_full

HERE = Path(__file__).resolve().parent
SRC = HERE.parent.parent / "research/shor_toy_efficiency/shor01/build.py"
raw = SRC.read_bytes()
assert hashlib.sha1(f"blob {len(raw)}\0".encode()+raw).hexdigest()=="2dd02fa59c2ed71cef701ab7af66efe29b8e02dc"
spec=importlib.util.spec_from_file_location("frozen_shor", SRC)
S=importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)

def checked_table_transpositions(t):
    # Generic reversible full-table baseline, without wire recognition.
    # Select swaps of OUTPUT labels to realize the given permutation.
    pos=list(range(len(t))); swaps=[]
    for i,want in enumerate(t):
        if pos[i]!=want:
            a,b=pos[i],want
            swaps.append((a,b))
            pos=[b if x==a else a if x==b else x for x in pos]
    assert pos==t
    return swaps

def neighbor_swap(c, a,b,w):
    # A controlled transposition of two adjacent cube vertices.
    diff=a^b
    assert diff and diff&(diff-1)==0
    q=diff.bit_length()-1
    controls=[j+1 for j in range(w) if j!=q]
    flips=[j+1 for j in range(w) if j!=q and not (a>>j)&1]
    for j in flips:c.x(j)
    c.mcx([0]+controls,q+1)
    for j in flips:c.x(j)

def arbitrary_swap(c,a,b,w):
    vertices=[a]
    for q in range(w):
        if ((a^b)>>q)&1:vertices.append(vertices[-1]^(1<<q))
    edges=list(zip(vertices,vertices[1:]))
    for x,y in edges+edges[:-1][::-1]:neighbor_swap(c,x,y,w)

def oracle(mult, arm):
    t=S.table(7,mult);w=3
    if arm in ("generic_exact","structured_exact"):
        c=S.controlled_multiplier(7,mult,arm=="structured_exact")
    elif arm=="basis_permutation":
        c=QuantumCircuit(w+1)
        for a,b in checked_table_transpositions(t):arbitrary_swap(c,a,b,w)
    elif arm=="standard_wire_permutation":
        dest=S.wire_perm(t)
        assert dest is not None
        # Qiskit's stock wire permutation synthesizer takes the source
        # wire at each destination. The original public full table is checked.
        pattern=[dest.index(j) for j in range(w)]
        p=synth_permutation_basic(pattern)
        c=QuantumCircuit(w+1)
        for inst in p.data:
            assert inst.operation.name=="swap"
            a,b=[p.find_bit(q).index+1 for q in inst.qubits]
            c.cswap(0,a,b)
    else:raise ValueError(arm)
    err=float(np.max(np.abs(Operator(c).data-S.expected_control(t))))
    assert err<1e-10,(arm,mult,err)
    return c,err

def logical(arm):
    c=QuantumCircuit(7,4);c.x(4)
    for j in range(4):c.h(j)
    mult=2; errors=[]
    for j in range(4):
        u,err=oracle(mult,arm);errors.append(err)
        c.compose(u,[j,4,5,6],inplace=True)
        mult=mult*mult%7
    c.compose(synth_qft_full(4,do_swaps=True,approximation_degree=0,inverse=True),range(4),inplace=True)
    c.measure(range(4),range(4))
    return c,errors

def main():
    assert __version__=="2.6.2"
    ref=S.expected_dist(7,2,4); rows=[]
    for arm in ("generic_exact","structured_exact","basis_permutation","standard_wire_permutation"):
        c,errors=logical(arm)
        assert max(abs(S.marginal(c)-ref))<1e-10
        trials=[]
        for seed in S.SEEDS:
            q=S.compile_native(c,seed)
            error=float(np.max(np.abs(S.marginal(q)-ref)))
            assert error<1e-9
            trials.append({"seed":seed,**S.metrics(q),"max_distribution_error":error})
        selected=min(trials,key=lambda x:(x["cz"],x["depth"],x["seed"]))
        rows.append({"arm":arm,"full_controlled_table_entries":4*16,"max_oracle_matrix_error":max(errors),"trials":trials,"selected":selected})
    result={"schema":"shor01-review-comparator-v1","scope":"N=7 a=2 m=4; retrospective CPU comparator only; no new hardware comparison","qiskit":__version__,"source_blob":"2dd02fa59c2ed71cef701ab7af66efe29b8e02dc","coupling":S.EDGES,"basis":S.BASIS,"seeds":list(S.SEEDS),"rows":rows,"qpu_seconds":0}
    # Reproduce original recorded comparators before interpreting new ones.
    assert [rows[i]["selected"]["cz"] for i in (0,1)]==[340,143]
    assert [rows[i]["selected"]["depth"] for i in (0,1)]==[1223,348]
    print(json.dumps(result,indent=2))
if __name__=="__main__":main()
