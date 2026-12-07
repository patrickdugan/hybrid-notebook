"""IX-41q CPU preflight, circuit export, and read-only count analysis. No service submission."""
import argparse
import hashlib
import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
MANIFEST = HERE / "manifest.json"

def load():
    return json.loads(MANIFEST.read_text())

def ck(ok, msg):
    if not ok:
        raise ValueError(msg)

def residue(t,x,y):
    return ((t["a"]*x+t["b"]*y)%t["M"])*(8//t["M"])

def pullback(n,c):
    if n<=4:
        return [sum(w[(x+t*y)%n] for t,w in c.items()) for y in range(n) for x in range(n)]
    h=n//2
    out=[0]*(n*n)
    for e in (0,1):
        for f in (0,1):
            child={}
            for t,w in c.items():
                v=child.setdefault(t%h,[0]*h)
                for r in range(h):v[r]+=w[(2*r+e+t*f)%n]
            z=pullback(h,child)
            for y in range(h):
                for x in range(h):out[2*x+e+n*(2*y+f)]=z[x+h*y]
    return out

def field(m,q):
    groups={}
    for t in m["terms"]:
        M,a,b,w=(t[k] for k in ("M","a","b","w"))
        axis=0 if a%2 else 1
        u,v=(a,b) if axis==0 else (b,a)
        slope=(v*pow(u,-1,M))%M
        z=groups.setdefault((M,axis),{}).setdefault(slope,[0]*M)
        for r in range(M):z[r]+=w*q[(u*r%M)*(8//M)]
    fields={key:pullback(key[0],c) for key,c in groups.items()}
    out=[]
    for y in range(8):
        for x in range(8):
            z=0
            for (M,axis),g in fields.items():
                X,Y=(x,y) if axis==0 else (y,x)
                z+=g[X%M+M*(Y%M)]
            out.append(z)
    return out

def preflight(m):
    S,Q=int(m["scale"]),int(m["quantization"])
    ck(S==2**96 and Q==1024 and S%Q==0,"scales")
    a=math.isqrt(S*S//2)
    ck(a*a<=S*S//2<(a+1)**2,"root bound")
    l=[S,a,0,-a-1,-S,-a-1,0,a]
    h=[S,a+1,0,-a,-S,-a,0,a+1]
    ck(l==list(map(int,m["root_lo"])) and h==list(map(int,m["root_hi"])),"root table")
    q=[]
    for x,y in zip(l,h):
        n=x+y
        v=(abs(n)*Q+S)//(2*S)
        q.append(v if n>=0 else -v)
    ck(q==list(map(int,m["quantized_cos"])),"quantization")
    err=max(max(abs(v*(S//Q)-x),abs(v*(S//Q)-y)) for v,x,y in zip(q,l,h))
    ck(err==int(m["quantization_max_error_numerator"]),"error")
    W=sum(t["w"] for t in m["terms"])
    ck(W==8 and all(t["w"]>0 for t in m["terms"]),"weight")
    ck(m["grid"]==8 and m["qubits"]=={"x":[0,1,2],"y":[3,4,5],"ancilla":6},"register")
    ck(len(m["states"])*(1+len(m["terms"]))==m["total_circuits"]==15,"circuit count")
    ck(m["shots_per_circuit"]*m["total_circuits"]==m["total_shots"]==7680,"shots")
    F=field(m,q)
    for y in range(8):
        for x in range(8):
            z=sum(t["w"]*q[residue(t,x,y)] for t in m["terms"])
            ck(F[x+8*y]==z,"field reference mismatch")
    for s in m["states"]:
        supp={0}
        for g,p,*rest in s["gates"]:
            if g=="h":
                ck(all(not(i&(1<<p)) for i in supp),"H on occupied bit")
                supp |= {i^(1<<p) for i in supp}
            elif g=="x":supp={i^(1<<p) for i in supp}
            elif g=="cx":
                r=rest[0]
                supp={i^(1<<r) if i&(1<<p) else i for i in supp}
            else:raise ValueError(g)
        ck(supp=={x+8*y for x,y in s["cells"]},"support")
        H=len(supp)
        lower=upper=0
        for t,r in zip(m["terms"],s["terms"]):
            # Independent exact scalar via raw residue counts.
            bins=[0]*t["M"]
            for x,y in s["cells"]:bins[(t["a"]*x+t["b"]*y)%t["M"]]+=1
            lo=sum(n*l[k*(8//t["M"])] for k,n in enumerate(bins))
            hi=sum(n*h[k*(8//t["M"])] for k,n in enumerate(bins))
            ck([lo,hi,S*H]==[int(r[k]) for k in ("lo","hi","den")],"character reference")
            lower+=t["w"]*lo
            upper+=t["w"]*hi
        ck([lower,upper,S*H*W]==[int(s["exact"][k]) for k in ("lo","hi","den")],"weighted reference")
        z=sum(F[i] for i in supp)
        c=z*(S//Q)
        rad=err*H*W
        ck([z,Q*H*W,c-rad,c+rad,S*H*W]==[int(s["fused"][k]) for k in ("center_integer","quantization_den","lo","hi","den")],"fused reference")
        ck(c-rad<=lower<=upper<=c+rad and rad*200<=S*H*W,"certificate")
    return {"manifest_sha256":hashlib.sha256(MANIFEST.read_bytes()).hexdigest(),"field_cells":64,"states":len(m["states"]),"character_checks":len(m["states"])*len(m["terms"]),"certificate_checks":len(m["states"]),"max_radius":err/S}

def build(m,out):
    from qiskit import QuantumCircuit, qpy
    from qiskit.quantum_info import Statevector
    out.mkdir(parents=True,exist_ok=True)
    circuits=[]
    spec=[]
    for s in m["states"]:
        prep=QuantumCircuit(7)
        for g,p,*r in s["gates"]:
            if g=="h":prep.h(p)
            elif g=="x":prep.x(p)
            elif g=="cx":prep.cx(p,r[0])
            else:raise ValueError(g)
        base=QuantumCircuit(7,6,name=s["id"]+"__basis")
        base.compose(prep,inplace=True)
        base.measure(range(6),range(6))
        probs=Statevector.from_instruction(prep).probabilities()
        supp={x+8*y for x,y in s["cells"]}
        ck(max(abs(float(p)-(1/len(supp) if i in supp else 0)) for i,p in enumerate(probs))<1e-12,"statevector support")
        circuits.append(base)
        spec.append({"name":base.name,"state":s["id"],"kind":"basis","bits":6})
        for j,t in enumerate(m["terms"]):
            qc=QuantumCircuit(7,1,name=f'{s["id"]}__char{j}')
            qc.compose(prep,inplace=True)
            qc.h(6)
            for offset,a in ((0,t["a"]),(3,t["b"])):
                for k in range(3):
                    r=(a*(1<<k))%t["M"]
                    if r:qc.cp(2*math.pi*r/t["M"],6,offset+k)
            qc.h(6)
            probs=Statevector.from_instruction(qc).probabilities()
            val=sum(float(p)*(1 if i<64 else -1) for i,p in enumerate(probs))
            r=s["terms"][j]
            ck(int(r["lo"])/int(r["den"])-1e-12<=val<=int(r["hi"])/int(r["den"])+1e-12,"statevector character")
            qc.measure(6,0)
            circuits.append(qc)
            spec.append({"name":qc.name,"state":s["id"],"kind":"character","term":j,"bits":1})
    with (out/"logical.qpy").open("wb") as f:qpy.dump(circuits,f)
    (out/"circuits.json").write_text(json.dumps(spec,indent=2)+"\n")
    print(json.dumps({"circuits":len(circuits),"logical_sha256":hashlib.sha256((out/"logical.qpy").read_bytes()).hexdigest(),"statevector_checks":len(circuits),"qpu_submission":False}))

def analyze(m,data):
    # Exact count keys, no implicit postselection, no discarded outcomes.
    expected={s["id"]+"__basis":6 for s in m["states"]}
    expected.update({f'{s["id"]}__char{j}':1 for s in m["states"] for j in range(len(m["terms"]))})
    ck(set(data)==set(expected),"circuit set")
    N=m["shots_per_circuit"]
    for name,bits in expected.items():
        c=data[name]
        ck(isinstance(c,dict) and all(isinstance(k,str) and len(k)==bits and set(k)<=set("01") and type(v) is int and v>=0 for k,v in c.items()),"count schema "+name)
        ck(sum(c.values())==N,"shot total "+name)
    W=sum(t["w"] for t in m["terms"])
    ws=[t["w"]/W for t in m["terms"]]
    log=math.log(2*m["simultaneous_tests"]/m["alpha"])
    h_basis=math.sqrt(2*log/N)
    h_char=h_basis
    h_weighted=math.sqrt(2*log*sum(w*w/N for w in ws))
    h_diff=math.sqrt(2*log*(1/N+sum(w*w/N for w in ws)))
    def record(value,half,ref):
        l,h=(int(ref[k])/int(ref["den"]) for k in ("lo","hi"))
        return {"value":value,"halfwidth":half,"ideal_interval":[l,h],"ideal_intersects":value-half<=h and value+half>=l,"residual_to_midpoint":value-(l+h)/2}
    # Decode the measured basis in declared logical classical order.
    F=field(m,list(map(int,m["quantized_cos"])))
    Q=int(m["quantization"])
    quant=float(int(m["quantization_max_error_numerator"])/int(m["scale"]))
    out={}
    for s in m["states"]:
        name=s["id"]
        c=data[name+"__basis"]
        basis=sum(n*F[int(k,2)] for k,n in c.items())/(N*Q*W)
        chars=[]
        for j,r in enumerate(s["terms"]):
            c=data[f'{name}__char{j}']
            v=(c.get("0",0)-c.get("1",0))/N
            chars.append(record(v,h_char,r))
        weighted=sum(w*x["value"] for w,x in zip(ws,chars))
        out[name]={"basis":record(basis,h_basis+quant,s["exact"]),"characters":chars,"weighted_hadamard":record(weighted,h_weighted,s["exact"]),"basis_minus_hadamard":{"value":basis-weighted,"halfwidth":h_diff+quant,"zero_in_interval":abs(basis-weighted)<=h_diff+quant}}
    return {"counts":sum(sum(x.values()) for x in data.values()),"simultaneous_alpha":m["alpha"],"registered_tests":m["simultaneous_tests"],"model":"independent shots and circuits; simultaneous Hoeffding union bound, quantization allowance on basis estimator; drift and device bias not covered","states":out}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("mode",choices=["preflight","build","analyze"])
    p.add_argument("--out",type=Path)
    p.add_argument("--counts",type=Path)
    a=p.parse_args();m=load()
    print(json.dumps(preflight(m),sort_keys=True))
    if a.mode=="build":
        ck(a.out is not None,"--out required");build(m,a.out)
    elif a.mode=="analyze":
        ck(a.counts is not None and a.out is not None,"--counts and --out required")
        result=analyze(m,json.loads(a.counts.read_text()))
        a.out.parent.mkdir(parents=True,exist_ok=True)
        a.out.write_text(json.dumps(result,indent=2)+"\n")
        print(json.dumps(result,sort_keys=True))
if __name__=="__main__":main()
