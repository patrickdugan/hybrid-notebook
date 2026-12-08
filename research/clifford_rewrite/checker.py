"""CPU-only signed Clifford rewrite certificates.

Circuit JSON: {"n": 2, "original": [["cx",0,1]], "rewritten": ...}
Execution order, zero-based wires, word letters listed in q0..q(n-1) order.
The bounded exact Lean certificate is mandatory for a verified verdict.
"""
from __future__ import annotations
import argparse
import hashlib
import itertools
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
MAX_QUBITS = 4
MAX_GATES = 64
ONE = {"h", "s", "sdg", "x", "y", "z", "sx", "sxdg"}
TWO = {"cx", "cz", "swap"}
ZERO = (0, 0)
ONE_G = (1, 0)
I_G = (0, 1)

# U† P U, not forward conjugation. Lowercase means a negative local letter.
LOCAL = {
    "h":    {"I":"I", "X":"Z", "Y":"y", "Z":"X"},
    "s":    {"I":"I", "X":"y", "Y":"X", "Z":"Z"},
    "sdg":  {"I":"I", "X":"Y", "Y":"x", "Z":"Z"},
    "x":    {"I":"I", "X":"X", "Y":"y", "Z":"z"},
    "y":    {"I":"I", "X":"x", "Y":"Y", "Z":"z"},
    "z":    {"I":"I", "X":"x", "Y":"y", "Z":"Z"},
    "sx":   {"I":"I", "X":"X", "Y":"z", "Z":"Y"},
    "sxdg": {"I":"I", "X":"X", "Y":"Z", "Z":"y"},
}
BITS = {"I":(0,0), "X":(1,0), "Y":(1,1), "Z":(0,1)}
LETTERS = {v:k for k,v in BITS.items()}

class Refusal(ValueError):
    def __init__(self, status, reason):
        super().__init__(reason)
        self.status = status

def ck(ok, message):
    if not ok:
        raise ValueError(message)

def validate(obj):
    if not isinstance(obj, dict) or set(obj) != {"n","original","rewritten"}:
        raise Refusal("INVALID", "Expected exactly n, original, rewritten")
    n = obj["n"]
    if type(n) is not int or n <= 0:
        raise Refusal("INVALID", "n must be a positive integer")
    for key in ("original","rewritten"):
        if not isinstance(obj[key], list):
            raise Refusal("INVALID", key+" must be a list")
        for g in obj[key]:
            if not isinstance(g,list) or not g or not isinstance(g[0],str):
                raise Refusal("INVALID","Gate must be a nonempty list starting with a name")
            if g[0] not in ONE | TWO:
                raise Refusal("UNSUPPORTED","Unsupported gate "+g[0])
            arity=1 if g[0] in ONE else 2
            if len(g)!=arity+1 or any(type(q) is not int or not 0<=q<n for q in g[1:]) or len(set(g[1:]))!=arity:
                raise Refusal("INVALID","Invalid operands for "+g[0])
    if n>MAX_QUBITS or any(len(obj[key])>MAX_GATES for key in ("original","rewritten")):
        raise Refusal("RESOURCE_LIMIT",f"Kernel matrix certificate limits: n<={MAX_QUBITS}, gates/circuit<={MAX_GATES}")
    return n

def local_one(word, neg, op, q):
    p=LOCAL[op][word[q]]
    word[q]=p.upper()
    return neg ^ p.islower()

def local_cx(word, neg, c, t):
    xc,zc=BITS[word[c]]
    xt,zt=BITS[word[t]]
    neg ^= bool(xc & zt & (xt ^ zc ^ 1))
    word[c]=LETTERS[(xc,zc^zt)]
    word[t]=LETTERS[(xt^xc,zt)]
    return neg

def pullback(gs, word, negative=False):
    w=list(word)
    for g in reversed(gs):
        op,*q=g
        if op in ONE:
            negative=local_one(w,negative,op,q[0])
        elif op=="cx":
            negative=local_cx(w,negative,*q)
        elif op=="cz":
            negative=local_one(w,negative,"h",q[1])
            negative=local_cx(w,negative,*q)
            negative=local_one(w,negative,"h",q[1])
        elif op=="swap":
            w[q[0]],w[q[1]]=w[q[1]],w[q[0]]
        else:
            raise Refusal("UNSUPPORTED",op)
    return {"negative":bool(negative),"letters":"".join(w)}

def generators(n):
    return ["I"*q+a+"I"*(n-q-1) for q in range(n) for a in "XZ"]

def rows(n,gs):
    return [pullback(gs,w) for w in generators(n)]

def product_expectation(word,axes):
    if any(p!="I" and p!=q for p,q in zip(word["letters"],axes,strict=True)):
        return 0
    return -1 if word["negative"] else 1

def witness(n,ra,rb):
    for k,(a,b) in enumerate(zip(ra,rb,strict=True)):
        if a==b:
            continue
        for axes in itertools.product("XYZ",repeat=n):
            ea,eb=product_expectation(a,axes),product_expectation(b,axes)
            if ea!=eb:
                return {"generator_index":k,"observable":generators(n)[k],
                        "input_axes":"".join(axes),"input_states":[{"X":"|+>","Y":"|+i>","Z":"|0>"}[s] for s in axes],
                        "original_expectation":ea,"rewritten_expectation":eb,
                        "original_image":a,"rewritten_image":b}
    raise ValueError("Unequal signed rows without product-state witness")

# Exact independent matrix oracle using integer pairs, no floating point.
def add(a,b):return (a[0]+b[0],a[1]+b[1])
def mul(a,b):return (a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0])
def neg(a):return (-a[0],-a[1])
def conj(a):return (a[0],-a[1])
def norm2(a):return a[0]*a[0]+a[1]*a[1]
def gsum(items):
    s=ZERO
    for a in items:s=add(s,a)
    return s
def matmul(a,b):
    d=len(a)
    return [[gsum(mul(a[r][k],b[k][c]) for k in range(d)) for c in range(d)] for r in range(d)]
def dagger(a):return [[conj(a[c][r]) for c in range(len(a))] for r in range(len(a))]
def ident(n):
    return [[ONE_G if r==c else ZERO for c in range(1<<n)] for r in range(1<<n)]
def scaled(k,m):
    return [[mul(k,v) for v in r] for r in m]
def one_entry(op,r,c):
    if op=="h":return (-1,0) if r and c else ONE_G
    if op=="s":return (I_G if c else ONE_G) if r==c else ZERO
    if op=="sdg":return ((0,-1) if c else ONE_G) if r==c else ZERO
    if op=="x":return ONE_G if r!=c else ZERO
    if op=="y":return ((0,-1) if c else I_G) if r!=c else ZERO
    if op=="z":return ((-1,0) if c else ONE_G) if r==c else ZERO
    if op=="sx":return ONE_G if r==c else (0,-1)
    if op=="sxdg":return ONE_G if r==c else I_G
    raise ValueError(op)
def gate_entry(g,r,c):
    op,*qs=g
    if op in ONE:
        q=qs[0];mask=1<<q
        if (r&~mask)!=(c&~mask):return ZERO
        return one_entry(op,(r>>q)&1,(c>>q)&1)
    a,b=qs
    if op=="cx":return ONE_G if r==(c^((1<<b) if (c>>a)&1 else 0)) else ZERO
    if op=="cz":return ((-1,0) if (c>>a)&(c>>b)&1 else ONE_G) if r==c else ZERO
    if op=="swap":
        target=c if (c>>a)&1==(c>>b)&1 else c^(1<<a)^(1<<b)
        return ONE_G if r==target else ZERO
    raise ValueError(op)
def gate_mat(n,g):
    return [[gate_entry(g,r,c) for c in range(1<<n)] for r in range(1<<n)]
def circuit_mat(n,gs):
    a=ident(n)
    s=1
    for g in gs:
        a=matmul(gate_mat(n,g),a)
        if g[0] in ("h","sx","sxdg"):s*=2
    ck(matmul(dagger(a),a)==scaled((s,0),ident(n)),"exact scaled unitarity")
    return a,s
def word_mat(n,w):
    def entry(r,c):
        v=(-1,0) if w["negative"] else ONE_G
        for q,p in enumerate(w["letters"]):
            a,b=(r>>q)&1,(c>>q)&1
            v=mul(v,(ONE_G if a==b else ZERO) if p=="I" else one_entry(p.lower(),a,b))
        return v
    return [[entry(r,c) for c in range(1<<n)] for r in range(1<<n)]
def verify_rows(n,a,rs):
    for p,q in zip(generators(n),rs,strict=True):
        m=word_mat(n,{"negative":False,"letters":p})
        ck(matmul(m,a)==matmul(a,word_mat(n,q)),"independent exact image "+p)
def pivot(a,sa,b,sb):
    for r in range(len(a)):
        for c in range(len(a)):
            alpha,beta=a[r][c],b[r][c]
            if alpha==ZERO or beta==ZERO:continue
            ck(scaled(beta,a)==scaled(alpha,b),"signed equality disagrees with projective matrices")
            ck(norm2(alpha)*sb==norm2(beta)*sa,"pivot phase modulus")
            return [r,c]
    raise ValueError("No common nonzero pivot")

def analyze(obj):
    try:
        n=validate(obj)
    except Refusal as e:
        return {"status":e.status,"reason":str(e),"lean_verified":False}
    a,b=obj["original"],obj["rewritten"]
    ra,rb=rows(n,a),rows(n,b)
    ma,sa=circuit_mat(n,a);mb,sb=circuit_mat(n,b)
    verify_rows(n,ma,ra);verify_rows(n,mb,rb)
    result={"status":"CANDIDATE_EQUIVALENT" if ra==rb else "CANDIDATE_DISTINGUISHABLE",
            "n":n,"generators":generators(n),"original_images":ra,"rewritten_images":rb,
            "comparison_count":2*n,"lean_verified":False}
    if ra==rb:
        result["pivot"]=pivot(ma,sa,mb,sb)
    else:
        result["witness"]=witness(n,ra,rb)
    return result

def lean_gate(g):
    op,*q=g
    return ("Gate.one One."+op+" "+str(q[0])) if op in ONE else "Gate."+op+" "+" ".join(map(str,q))
def lean_circuit(gs):
    return "["+", ".join(lean_gate(g) for g in gs)+"]"
def lean_letters(s):
    return "["+", ".join("Letter."+c.lower() for c in s)+"]"
def lean_word(w):
    return "⟨"+str(w["negative"]).lower()+", "+lean_letters(w["letters"])+"⟩"
def lean_rows(rows):
    return "["+", ".join(lean_word(r) for r in rows)+"]"
def lean_int(a):return "("+str(a)+")"
def declaration(obj,result,name):
    ck(name.isidentifier() and name.isascii(),"invalid declaration name")
    n=obj["n"];a=lean_circuit(obj["original"]);b=lean_circuit(obj["rewritten"])
    ra=lean_rows(result["original_images"]);rb=lean_rows(result["rewritten_images"])
    if result["status"]=="CANDIDATE_EQUIVALENT":
        r,c=result["pivot"]
        claim=f"SignedEquivalence {n} {a} {b} {ra} {r} {c}"
    elif result["status"]=="CANDIDATE_DISTINGUISHABLE":
        w=result["witness"]
        claim=f"DistinguishingCert {n} {a} {b} {ra} {rb} {lean_letters(w['input_axes'])} {w['generator_index']} {lean_int(w['original_expectation'])} {lean_int(w['rewritten_expectation'])}"
    else:
        raise ValueError("No certificate for refusal")
    return f"theorem {name} : {claim} := by decide +kernel\n#print axioms {name}\n"

HEADER = "import Checker\nopen SignedClifford\nset_option maxRecDepth 100000\nset_option maxHeartbeats 0\n\n"
def git_blob(raw):
    return hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
def lean_run(args, work):
    env=dict(os.environ,LEAN_PATH=str(work))
    run=subprocess.run(["lean",*args],cwd=work,env=env,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=240)
    if run.returncode or any(x in run.stdout for x in ("sorryAx","ofReduceBool","native_decide")):
        raise RuntimeError("Lean kernel rejected certificate:\n"+run.stdout)
    return run.stdout
def compile_kernel(work):
    for file in ("QuantumDiamond.lean","Checker.lean","lean-toolchain"):
        shutil.copyfile(HERE/file,work/file)
    ck(git_blob((work/"QuantumDiamond.lean").read_bytes())=="495a64d2c0db4b61ae5ee6f1cbd0460d935651ba","MathCan blob")
    return lean_run(["--version"],work)+lean_run(["-o","QuantumDiamond.olean","QuantumDiamond.lean"],work)+lean_run(["-o","Checker.olean","Checker.lean"],work)
def verify_declarations(source):
    with tempfile.TemporaryDirectory(prefix="signed-clifford-") as t:
        work=Path(t)
        log=compile_kernel(work)
        (work/"Certificate.lean").write_text(source,encoding="utf8")
        return log+lean_run(["Certificate.lean"],work)
def promote(result):
    result["status"]=result["status"].removeprefix("CANDIDATE_")
    result["lean_verified"]=True
    return result
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("input",type=Path);p.add_argument("--certificate",type=Path)
    p.add_argument("--emit-only",action="store_true",help="Unverified candidate, no final proof verdict")
    a=p.parse_args()
    try:
        obj=json.loads(a.input.read_text())
        result=analyze(obj)
        if result["status"].startswith("CANDIDATE_"):
            source=HEADER+declaration(obj,result,"checked")
            if a.certificate:
                a.certificate.write_text(source,encoding="utf8")
            result["certificate_sha256"]=hashlib.sha256(source.encode()).hexdigest()
            if not a.emit_only:
                log=verify_declarations(source);promote(result)
                result["lean_log"]=log
    except (OSError,ValueError,RuntimeError,subprocess.SubprocessError) as e:
        result={"status":"PROOF_FAILED","reason":str(e),"lean_verified":False}
    print(json.dumps(result,indent=2,sort_keys=True))
    return {"EQUIVALENT":0,"DISTINGUISHABLE":1,"UNSUPPORTED":2,"INVALID":3,"RESOURCE_LIMIT":4,
            "PROOF_FAILED":5,"CANDIDATE_EQUIVALENT":6,"CANDIDATE_DISTINGUISHABLE":6}[result["status"]]
if __name__=="__main__":
    sys.exit(main())
