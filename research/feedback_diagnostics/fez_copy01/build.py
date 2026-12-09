"""Create fixed noncryptographic diagnostic circuits. No device client."""
import argparse,hashlib,json
from pathlib import Path
from collections import Counter
from qiskit import QuantumCircuit,qpy,__version__
from qiskit.circuit import Clbit
HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())
BITS=P["measurementBits"]
def ck(ok,msg):
    if not ok:raise ValueError(msg)
def sha(raw):return hashlib.sha256(raw).hexdigest()
def signature(c):
    def walk(block,qs,bs):
        result=[]
        for i in block.data:
            o=i.operation;q=[qs[block.find_bit(x).index] for x in i.qubits]
            b=[bs[block.find_bit(x).index] for x in i.clbits]
            x={"op":o.name,"q":q,"c":b}
            if o.name=="if_else":
                bit,v=o.condition;ck(isinstance(bit,Clbit) and len(o.blocks)==1,"condition")
                x.update({"condition":[bs[block.find_bit(bit).index],int(v)],"body":walk(o.blocks[0],q,b)})
            else:ck(o.name in ("reset","x","measure"),"unexpected op")
            result.append(x)
        return result
    return {"name":c.name,"width":c.num_qubits,"classicalBits":c.num_clbits,
        "registers":[[r.name,r.size] for r in c.cregs],"phase":float(c.global_phase),"ops":walk(c,list(range(c.num_qubits)),list(range(c.num_clbits)))}
def fingerprint(sig):return sha(json.dumps(sig,sort_keys=True,separators=(",",":")).encode())
def build(row):
    c=QuantumCircuit(4,10,name=row["name"])
    v=row["prepared"];mode=row["mode"]
    for i,(site,b) in enumerate(zip(row["sites"],BITS,strict=True)):
        q=P["siteOrder"].index(site)
        if mode!="repeat_read" or i<4:
            c.reset(q)
            if mode=="copy" and i:
                with c.if_test((c.clbits[BITS[i-1]],1)):c.x(q)
            elif v:c.x(q)
        c.measure(q,b)
    return c
def ideal(sig):
    # All instructions preserve computational basis states. No amplitude simulation is needed.
    q=[0]*sig["width"];c=[0]*sig["classicalBits"];measured=[];counter=Counter()
    def walk(seq):
        for i in seq:
            name=i["op"];counter[name]+=1
            if name=="reset":q[i["q"][0]]=0
            elif name=="x":q[i["q"][0]]^=1
            elif name=="measure":c[i["c"][0]]=q[i["q"][0]];measured.append([i["q"][0],i["c"][0]])
            elif name=="if_else":
                if c[i["condition"][0]]==i["condition"][1]:walk(i["body"])
            else:raise ValueError(name)
    walk(sig["ops"])
    return "".join(map(str,reversed(c))),measured
def resource(sig):
    count=Counter()
    def walk(seq):
        for i in seq:
            count[i["op"]]+=1
            if i["op"]=="if_else":walk(i["body"])
    walk(sig["ops"])
    return dict(count)
def verify(c,row):
    sig=signature(c);got,measurement=ideal(sig)
    expected="0111101111" if row["prepared"] else "0000000000"
    ck(got==expected,"ideal outcome")
    ck(measurement==[[P["siteOrder"].index(q),b] for q,b in zip(row["sites"],BITS,strict=True)],"measurement map")
    count=resource(sig)
    ck(count.get("measure",0)==8 and count.get("reset",0)==(4 if row["mode"]=="repeat_read" else 8),"operation roster")
    ck(count.get("if_else",0)==(7 if row["mode"]=="copy" else 0),"feedback roster")
    if row["mode"]=="copy":
        ck([i["condition"] for i in sig["ops"] if i["op"]=="if_else"]==[[b,1] for b in BITS[:-1]],"copy dependencies")
    return {**row,"expected":expected,"counts":count,"signature":sig,"fingerprint":fingerprint(sig)}
def main(out):
    ck(__version__==P["qiskit"],"version")
    out.mkdir(parents=True,exist_ok=False)
    circuits=[build(r) for r in P["roster"]]
    reg=[verify(c,r) for c,r in zip(circuits,P["roster"],strict=True)]
    ck(len(reg)==24 and len({x["name"] for x in reg})==24,"roster")
    for i in range(8):
        for v in (0,1):
            for mode in P["policies"]:
                ck(sorted(x["sites"][i] for x in reg if x["mode"]==mode and x["prepared"]==v)==sorted(P["siteOrder"]),"rotation balance")
    q=out/"compact.qpy"
    with q.open("wb") as f:qpy.dump(circuits,f)
    with q.open("rb") as f:restored=qpy.load(f)
    ck([verify(c,r) for c,r in zip(restored,P["roster"],strict=True)]==reg,"serialization replay")
    receipt={"schema":"fez-copy01-cpu-v1","protocolSha256":sha((HERE/"protocol.json").read_bytes()),
        "compactQpySha256":sha(q.read_bytes()),"registry":reg,"shotsPerPub":P["shotsPerPub"],"windows":[P["window1"],P["window2"]],
        "idealChecks":24,"serializedChecks":24,"rotationChecks":48,"entanglingGates":0,"hardwareReady":False,"qpuSeconds":0}
    (out/"receipt.json").write_text(json.dumps(receipt,indent=2,allow_nan=False)+"\n")
    print(json.dumps({k:v for k,v in receipt.items() if k!="registry"}))
if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("--out",type=Path,required=True);main(a.parse_args().out)
