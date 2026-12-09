"""Read-only replay of archived noncryptographic copy controls."""
import argparse,hashlib,json
from pathlib import Path
HERE=Path(__file__).resolve().parent
P=json.loads((HERE/"protocol.json").read_text())
ROOT=HERE.parents[2]
def ck(x,m):
    if not x:raise ValueError(m)
def blob(b):return hashlib.sha1(f"blob {len(b)}\0".encode()+b).hexdigest()
def main():
    windows=[]
    root=ROOT/"research/toy_ec_notebook/native05/artifacts/live"
    for w in (1,2):
        path=root/f"window{w}/counts.json";raw=path.read_bytes()
        ck(blob(raw)==P["historicalCountsBlobs"][w-1],"historical raw identity")
        counts=json.loads(raw);timing=json.loads((path.parent/"live-timing.json").read_text())
        rows=[]
        for v,label in ((0,"zero"),(1,"one")):
            h=counts["control_copy_"+label];n=sum(h.values())
            ck(n==1024,"original count")
            steps=[]
            for i,b in enumerate(P["measurementBits"]):
                site=P["siteOrder"][i%4]
                er=transition=pc=pw=drop=restore=0
                for key,count in h.items():
                    z=int(key,2);x=(z>>b)&1
                    er+=count*(x!=v)
                    if i:
                        y=(z>>P["measurementBits"][i-1])&1
                        transition+=count*(x!=y)
                        if y==v:pc+=count;drop+=count*(x!=v)
                        else:pw+=count;restore+=count*(x==v)
                steps.append({"position":i+1,"site":site,"bit":b,"errors":er,"transitions":transition if i else None,
                    "previousCorrect":pc if i else None,"previousWrong":pw if i else None,
                    "wrongGivenPreviousCorrect":drop/pc if i and pc else None,
                    "correctGivenPreviousWrong":restore/pw if i and pw else None,
                    "newErrors":drop if i else None,"restorations":restore if i else None})
            rows.append({"preparedBit":v,"shots":n,"exact":h.get("0111101111" if v else "0000000000",0),"steps":steps})
        cal=next(x for x in timing["nativeCalibrations"] if x["operation"]=="measure" and x["sites"]==[16])
        windows.append({"window":w,"countsBlob":blob(raw),"controls":rows,"site16Measurement":cal})
    ck([w["controls"][1]["steps"][6]["transitions"] for w in windows]==[22,222],"historical transition identity")
    return {"schema":"fez-copy01-historical-v1","windows":windows,"scope":"Retrospective selection of diagnostic focus; recorded outcomes conflate reset, preparation, feedforward, and readout. No causal attribution.","qpuSeconds":0}
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--out",type=Path);a=p.parse_args()
    r=main()
    if a.out:a.out.write_text(json.dumps(r,indent=2,allow_nan=False)+"\n")
    print(json.dumps(r))
