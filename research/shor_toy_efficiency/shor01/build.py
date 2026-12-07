"""SHOR-01: finite toy modular-order-finding CPU benchmark and gated Fez payload."""
import argparse, hashlib, itertools, json, math
from pathlib import Path
from fractions import Fraction
import numpy as np
from qiskit import QuantumCircuit, transpile, qpy, __version__
from qiskit.circuit.library import UnitaryGate
from qiskit.quantum_info import Operator, Statevector
from qiskit.synthesis import synth_qft_full
from qiskit.transpiler import CouplingMap

HERE=Path(__file__).resolve().parent
LAYOUT=[136,145,123,142,144,146,143]
EDGES=[(0,6),(0,2),(3,6),(4,6),(1,4),(1,5)]
BASIS=["rz","sx","x","cz"]
SEEDS=(431220,431221,431222)
CASES=((7,2,4),(15,2,3))  # finite toy arithmetic, N,a,phase bits
HARDWARE_CASE=(7,2,4)  # non-dyadic order; fixed prior to CPU results
ARMS=("generic_exact","structured_exact","structured_qft_cut1","structured_qft_cut2")
SHOTS=1024
def ck(x,msg):
    if not x: raise ValueError(msg)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,x):
    with p.open("x") as f:json.dump(x,f,indent=2,allow_nan=False);f.write("\n")
def native(c):
    return [{"op":i.operation.name,"q":[c.find_bit(q).index for q in i.qubits],
             "c":[c.find_bit(b).index for b in i.clbits],"params":[float(v) for v in i.operation.params]} for i in c.data]
def native_hash(x):
    return hashlib.sha256(json.dumps(x,sort_keys=True,separators=(",",":"),allow_nan=False).encode()).hexdigest()
def table(N,a):
    w=(N-1).bit_length()
    t=[a*x%N if x<N else x for x in range(1<<w)]
    ck(sorted(t)==list(range(1<<w)),"not reversible")
    return t
def wire_perm(t):
    # Infer a wire permutation from the complete public multiplication table,
    # then verify EVERY basis state, including invalid encodings. No order input.
    w=(len(t)-1).bit_length()
    dest=[]
    for i in range(w):
        v=t[1<<i]
        if v==0 or v&(v-1):return None
        dest.append(v.bit_length()-1)
    if sorted(dest)!=list(range(w)):return None
    if any(sum(((x>>i)&1)<<dest[i] for i in range(w))!=t[x] for x in range(len(t))):return None
    return dest
def expected_control(t):
    n=2*len(t)
    mat=np.zeros((n,n),dtype=complex)
    for x in range(len(t)):
        mat[2*x,2*x]=1
        mat[2*t[x]+1,2*x+1]=1
    return mat
def controlled_multiplier(N,a,structured):
    t=table(N,a);w=(len(t)-1).bit_length()
    c=QuantumCircuit(w+1)
    if structured:
        dest=wire_perm(t);ck(dest is not None,"no certified wire permutation")
        positions=list(range(w));target=[dest.index(j) for j in range(w)]
        for j in range(w):
            if positions[j]!=target[j]:
                k=positions.index(target[j]);c.cswap(0,j+1,k+1)
                positions[j],positions[k]=positions[k],positions[j]
        ck(positions==target,"wire permutation")
    else:
        # Standard dense-unitary synthesis of the full controlled multiplication.
        # This is a generic compiler baseline, not an optimal modular arithmetic implementation.
        c.append(UnitaryGate(expected_control(t),label="controlled_table"),list(range(w+1)))
    mat=Operator(c).data
    ck(np.max(np.abs(mat-expected_control(t)))<1e-10,"controlled oracle basis mismatch")
    return c
def order(N,a):
    # Evaluator ONLY; never used by synthesis.
    for r in range(1,N+1):
        if pow(a,r,N)==1:return r
    raise ValueError("order")
def valid_order_sample(y,Q,N,a):
    # Continued fraction denominator plus exact verification and minimality.
    # Do not multiply guesses by the known order. Try convergents in increasing order.
    num,den=y,Q;p0,p1=0,1;q0,q1=1,0
    while den:
        z,num,den=num//den,den,num%den
        p0,p1=p1,z*p1+p0;q0,q1=q1,z*q1+q0
        if 1<q1<N and pow(a,q1,N)==1:
            if all(pow(a,d,N)!=1 for d in range(1,q1) if q1%d==0):
                return q1
    return None
def expected_dist(N,a,m):
    # Direct exact ideal Fourier marginal from the modular exponentiation table.
    Q=1<<m
    groups={}
    for x in range(Q):groups.setdefault(pow(a,x,N),[]).append(x)
    return np.array([sum(abs(sum(np.exp(-2j*np.pi*x*y/Q) for x in xs))**2 for xs in groups.values())/Q**2 for y in range(Q)])
def logical(N,a,m,arm):
    w=(N-1).bit_length();c=QuantumCircuit(m+w,m,name=f"N{N}_a{a}_{arm}")
    c.x(m)  # |1> work input
    for j in range(m):c.h(j)
    # Generic repeated squaring of the public multiplier; no precomputed period.
    multiplier=a%N
    for j in range(m):
        u=controlled_multiplier(N,multiplier,arm!="generic_exact")
        c.compose(u,[j]+list(range(m,m+w)),inplace=True)
        multiplier=multiplier*multiplier%N
    degree={"structured_qft_cut1":1,"structured_qft_cut2":2}.get(arm,0)
    c.compose(synth_qft_full(m,do_swaps=True,approximation_degree=degree,inverse=True),range(m),inplace=True)
    c.measure(range(m),range(m))
    return c
def marginal(c):
    meas={}
    for i in c.data:
        if i.operation.name=="measure":
            q=c.find_bit(i.qubits[0]).index;b=c.find_bit(i.clbits[0]).index
            ck(b not in meas,"duplicate measurement");meas[b]=q
    ck(set(meas)==set(range(c.num_clbits)),"measurement map")
    v=Statevector.from_instruction(c.remove_final_measurements(inplace=False))
    return np.asarray(v.probabilities(qargs=[meas[i] for i in range(c.num_clbits)]),dtype=float)
def compile_native(c,seed):
    n=c.num_qubits
    ck(n==7,"known seven-wire graph")
    coupling=CouplingMap([e for a,b in EDGES for e in [(a,b),(b,a)]])
    return transpile(c,basis_gates=BASIS,coupling_map=coupling,initial_layout=list(range(n)),
                     optimization_level=3,seed_transpiler=seed)
def physical(c,name):
    q=QuantumCircuit(156,c.num_clbits,name=name)
    allowed={frozenset(e) for e in EDGES}
    for i in c.data:
        op=i.operation.name;qs=[c.find_bit(x).index for x in i.qubits];bs=[c.find_bit(x).index for x in i.clbits]
        ck(op in BASIS+["measure","barrier"],"unsupported native operation "+op)
        if op=="barrier":continue
        if op=="cz":ck(frozenset(qs) in allowed,"coupling edge")
        q.append(i.operation,[LAYOUT[x] for x in qs],bs)
    return q
def metrics(c):
    return {"cz":int(c.count_ops().get("cz",0)),"sx":int(c.count_ops().get("sx",0)),
            "rz":int(c.count_ops().get("rz",0)),"x":int(c.count_ops().get("x",0)),"depth":c.depth()}
def evaluate():
    results={};compiled={}
    for N,a,m in CASES:
        Q=1<<m;r=order(N,a);ref=expected_dist(N,a,m)
        good=[y for y in range(Q) if valid_order_sample(y,Q,N,a)==r]
        ck(good and abs(float(sum(ref))-1)<1e-10,"reference distribution")
        case={"modulus":N,"base":a,"phase_bits":m,"work_bits":(N-1).bit_length(),"evaluator_order":r,
              "success_bins":good,"uniform_success":len(good)/Q,"exact_distribution":ref.tolist(),"arms":{}}
        for arm in ARMS:
            c=logical(N,a,m,arm);p=marginal(c)
            if arm.endswith("exact"):ck(np.max(np.abs(p-ref))<1e-10,"exact Fourier marginal")
            ideal=float(sum(p[y] for y in good));tv=float(np.sum(np.abs(p-ref))/2)
            trials=[]
            for seed in SEEDS:
                q=compile_native(c,seed);v=marginal(q)
                err=float(np.max(np.abs(v-p)))
                ck(err<1e-9,"compiled distribution "+arm)
                trials.append({"seed":seed,**metrics(q),"max_distribution_error":err})
                compiled[N,a,m,arm,seed]=q
            best=min(trials,key=lambda x:(x["cz"],x["depth"],x["seed"]))
            case["arms"][arm]={"ideal_distribution":p.tolist(),"ideal_order_success":ideal,"tv_vs_exact":tv,
                               "compiled_trials":trials,"selected":best}
        results[f"N{N}_a{a}_m{m}"]=case
    return results,compiled
def choose(case):
    A=case["arms"]
    # Exact arithmetic comparison: generic compiler vs structure-aware synthesis.
    # Require a substantial reduction, a usable-depth baseline and unchanged ideal distribution.
    g=A["generic_exact"];s=A["structured_exact"]
    def resources(a,b):
        x=A[a]["selected"];y=A[b]["selected"]
        return x["cz"]>0 and x["cz"]<=500 and y["cz"]<=500 and y["cz"]<=.90*x["cz"] and y["depth"]<=x["depth"]
    checks={"arithmetic":resources("generic_exact","structured_exact") and abs(s["ideal_order_success"]-g["ideal_order_success"])<1e-10}
    for arm in ARMS[2:]:
        c=A[arm];checks[arm]=resources("structured_exact",arm) and c["ideal_order_success"]>=s["ideal_order_success"]-.02 and c["tv_vs_exact"]<=.05
    # Priority fixed: exact arithmetic comparison first; add one QFT approximation only if it passes.
    chosen=[]
    if checks["arithmetic"]:chosen=["generic_exact","structured_exact"]
    passing=[x for x in ARMS[2:] if checks[x]]
    if passing:
        best=min(passing,key=lambda x:(A[x]["selected"]["cz"],A[x]["selected"]["depth"],x))
        if "structured_exact" not in chosen:chosen.append("structured_exact")
        chosen.append(best)
    return checks,chosen
def build(out):
    ck(__version__=="2.6.2","Qiskit version")
    out.mkdir(parents=True,exist_ok=False)
    results,compiled=evaluate();N,a,m=HARDWARE_CASE
    case=results[f"N{N}_a{a}_m{m}"];gates,arms=choose(case)
    # The design freezes before any hardware data. If CPU gate fails, export no QPY.
    receipt={"id":"SHOR-01","scope":"tiny public modular-order-finding; structural synthesis and optional approximate QFT; no general factoring scaling claim",
             "qiskit":__version__,"cases":results,"hardware_case":list(HARDWARE_CASE),"cpu_gates":gates,"selected_arms":arms,
             "hardware_ready":bool(arms),"shots_per_pub":SHOTS,"max_jobs":2,"conditional_qpu_cap_s_per_job":10,
             "conditional_qpu_cap_s_total":20,"qpu_seconds":0,"layout":LAYOUT,
             "selection":"all three fixed transpiler seeds per arm; min native CZ then depth then seed; arithmetic priority, at most one QFT candidate; no hardware tuning"}
    if arms:
        rows=[];groups=[]
        # Two readout controls: counting register all zero/all one, same logical physical readout mapping as each selected arm.
        # To avoid extra remapping controls, simply use the identical arm circuits and report raw counts.
        # Each group is a balanced reverse-order repeat, with all arms and two direct physical readout controls per group.
        # Controls use physical counting readout of structured_exact arm and are descriptive.
        stable={}
        for arm in arms:
            best=case["arms"][arm]["selected"];c=compiled[N,a,m,arm,best["seed"]];stable[arm]=c
        readmap={cbit:LAYOUT[stable["structured_exact"].find_bit(inst.qubits[0]).index] for inst in stable["structured_exact"].data if inst.operation.name=="measure" for cbit in [stable["structured_exact"].find_bit(inst.clbits[0]).index]}
        ck(set(readmap)==set(range(m)),"readout map")
        for job in (1,2):
            order=arms if job==1 else list(reversed(arms))
            cs=[]
            for arm in order:
                q=physical(stable[arm],f"j{job}_{arm}");seq=native(q)
                rows.append({"name":q.name,"job":job,"arm":arm,"native":seq,"native_sha256":native_hash(seq),**metrics(q)})
                cs.append(q)
            for bit in (0,1):
                q=QuantumCircuit(156,m,name=f"j{job}_readout_{bit}")
                for i in range(m):
                    if bit:q.x(readmap[i])
                    q.measure(readmap[i],i)
                seq=native(q);rows.append({"name":q.name,"job":job,"arm":f"readout_{bit}","native":seq,"native_sha256":native_hash(seq),**metrics(q)});cs.append(q)
            path=out/f"job{job}.qpy"
            with path.open("xb") as f:qpy.dump(cs,f)
            with path.open("rb") as f:replay=qpy.load(f)
            ck([c.name for c in replay]==[c.name for c in cs] and all(native(a)==native(b) for a,b in zip(replay,cs)),"QPY roundtrip")
            groups.append({"job":job,"order":[c.name for c in cs],"pubs":len(cs),"shots_per_pub":SHOTS,"total_shots":len(cs)*SHOTS,
                           "file":path.name,"sha256":sha(path),"conditional_qpu_cap_s":10})
        receipt["groups"]=groups;receipt["registry_rows"]=rows;receipt["success_bins"]=case["success_bins"]
        receipt["primary_pair"]=["generic_exact","structured_exact"] if gates["arithmetic"] else ["structured_exact",arms[-1]]
    write(out/"registry.json",receipt)
    compact={**receipt};compact.pop("registry_rows",None)
    # Full receipt (including ideal and compiled distributions) in artifact; compact log for review.
    print(json.dumps(compact,sort_keys=True),flush=True)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--out",type=Path,required=True);build(p.parse_args().out)
