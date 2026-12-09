// Exact public graph-state streaming, CBC02. No dependencies beyond Node.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
function study(parent){
const ck=(v,m)=>{if(!v)throw Error(m)};
const parity=x=>{let p=0;while(x){x&=x-1;p^=1}return p};
const xor=(cols,z)=>{let v=0;for(let i=0;i<cols.length;i++)if(z&(1<<i))v^=cols[i];return v};
function basis(rows,n){const b=[];let piv=Array(n).fill(0);for(const row of rows){let x=row;while(x){let j=31-Math.clz32(x);if(piv[j])x^=piv[j];else{piv[j]=x;b.push(row);break}}}return b}
function coords(b,v){for(let z=0;z<(1<<b.length);z++)if(xor(b,z)===v)return z;throw Error("not in span")}
function transform(cols,m){
  ck(cols.length===m&&basis(cols,m).length===m,"invertible map");
  const rows=Array.from({length:m},(_,i)=>cols.reduce((s,c,j)=>s|(((c>>i)&1)<<j),0));
  const g=[];
  const add=(a,b)=>{rows[b]^=rows[a];g.push(["CX",a,b])};
  for(let j=0;j<m;j++){let k=j;while(k<m&&!(rows[k]&(1<<j)))k++;ck(k<m,"pivot");
    if(k!==j){add(k,j);add(j,k);add(k,j)}
    for(let i=0;i<m;i++)if(i!==j&&(rows[i]&(1<<j)))add(j,i);
  }
  ck(rows.every((v,i)=>v===(1<<i)),"eliminate");
  return g.reverse();
}
function extend(cols,m){const a=cols.slice();for(let i=0;i<m&&a.length<m;i++){let v=1<<i;if(basis([...a,v],m).length>a.length)a.push(v)}ck(a.length===m,"extend");return a}
function simulate(gates,z){let paths=[[z,1]],h=0;for(const g of gates){let [name,a,b]=g;if(name==="H"){h++;paths=paths.flatMap(([s,p])=>{const bit=(s>>a)&1;return [[s&~(1<<a),p],[s|(1<<a),bit?-p:p]]})}else if(name==="CX"){paths=paths.map(([s,p])=>[s^(((s>>a)&1)<<b),p])}else if(name==="CZ"){paths=paths.map(([s,p])=>[s,p*((s&(1<<a))&&(s&(1<<b))?-1:1)])}else throw Error("gate")}
ck(h===1&&paths.length===2,"single Hadamard");return paths;
}
function stage(old,next,v,adj,remaining){
 const r=old.length,t=next.length,mask=remaining&~(1<<v),m=t+1;
 ck(r<=m,"isometry dimension");
 let restricted=old.map(x=>x&mask),kernel=0;
 for(let z=1;z<(1<<r);z++)if(xor(restricted,z)===0){ck(kernel===0,"kernel dimension");kernel=z}
 let u=[],g=[],k,phaseWire;
 if(kernel){
   const pivot=31-Math.clz32(kernel);
   for(let j=0;j<r;j++)if(j!==pivot)u.push(1<<j);
   const T=[...u,kernel];
   ck((xor(old,kernel)&(1<<v))!==0,"lost syndrome phase");
   const C=Array.from({length:r},(_,j)=>coords(T,1<<j));
   for(let i=r;i<m;i++)C.push(1<<i);
   g.push(...transform(C,m));k=r-1;phaseWire=k;
 }else{
   u=Array.from({length:r},(_,i)=>1<<i);k=r;phaseWire=k;ck(k<m,"fresh phase wire");
 }
 g.push(["H",phaseWire]);
 for(let j=0;j<k;j++)if(xor(old,u[j])&(1<<v))g.push(["CZ",j,phaseWire]);
 const columns=u.map(z=>coords(next,xor(old,z)&mask));
 columns.push(coords(next,adj[v]&mask)|(1<<t));
 g.push(...transform(extend(columns,m),m));
 const table=[];let checks=0;
 for(let z=0;z<(1<<r);z++){
   const s=xor(old,z);
   const expected=[0,1].map(x=>({x,newMemory:coords(next,(s&mask)^(x?(adj[v]&mask):0)),sign:x&&(s&(1<<v))?-1:1}));
   const actual=simulate(g,z).map(([w,sign])=>({x:(w>>t)&1,newMemory:w&((1<<t)-1),sign})).sort((a,b)=>a.x-b.x);
   ck(JSON.stringify(actual)===JSON.stringify(expected),"gate isometry column");
   table.push(expected);checks++;
 }
 return {vertex:v,before:r,after:t,working:m,oldBasis:old,newBasis:next,kernel,gates:g,table,checks};
}
function directEmission(adj,order){let S=0,live=[],out=[];const full=(1<<adj.length)-1;for(const v of order){S|=1<<v;live.push(v);const finished=live.filter(q=>!(adj[q]&(full^S)));out.push(...finished);live=live.filter(q=>adj[q]&(full^S))}ck(out.length===adj.length,"emission");return out}
function run(g,order,label){
 const n=g.n,full=(1<<n)-1,adj=Array(n).fill(0);for(const [u,v] of g.edges){adj[u]|=1<<v;adj[v]|=1<<u}
 let S=0,old=[],stages=[],maxR=0,peak=0,area=0,counts={H:0,CX:0,CZ:0},columnChecks=0;
 for(const v of order){ck(!(S&(1<<v)),"duplicate output");const remaining=full^S;S|=1<<v;const future=full^S;
  const next=basis(adj.filter((_,i)=>S&(1<<i)).map(x=>x&future),n);
  const a=stage(old,next,v,adj,remaining);stages.push(a);peak=Math.max(peak,a.working);maxR=Math.max(maxR,a.after);area+=a.working;columnChecks+=a.checks;for(const x of a.gates)counts[x[0]]++;old=next;
 }
 ck(S===full&&old.length===0,"closed boundary");
 let amplitudeChecks=0;
 for(let z=0;z<(1<<n);z++){let mem=0,sign=1;for(const a of stages){const x=(z>>a.vertex)&1;const w=a.table[mem][x];mem=w.newMemory;sign*=w.sign}let phase=0;for(const [u,v] of g.edges)phase^=((z>>u)&1)&((z>>v)&1);ck(mem===0&&sign===(phase?-1:1),"output amplitude");amplitudeChecks++}
 return {label,order,maxBoundaryQubits:maxR,peakWorkingQubits:peak,workingQubitSteps:area,gateCounts:counts,entanglingGates:counts.CX+counts.CZ,columnChecks,amplitudeChecks,stages:stages.map(({table,...a})=>a)};
}
const rows=[];for(const g of parent.rows){const adj=Array(g.n).fill(0);for(const [a,b] of g.edges){adj[a]|=1<<b;adj[b]|=1<<a}
 const emission=directEmission(adj,g.optimalFrontier.order);
 const rank=run(g,g.optimalRankOrder.order,"rank-optimal output order"),matched=run(g,emission,"matched direct-edge emission order");
 ck(rank.maxBoundaryQubits===g.minimumPeakSchmidtLog2,"rank optimum");
 ck(rank.peakWorkingQubits===rank.maxBoundaryQubits+1,"working upper bound");
 rows.push({name:g.name,n:g.n,edges:g.edges.length,directWidth:g.optimalFrontier.peakWorkingQubits,directCZ:g.edges.length,receiverOutputQubits:g.n,rank,matched});
}
return {schema:"cbc02-v1",scope:"Exact Clifford streaming of public graph states. Receiver stores all emitted quantum outputs; no external shared resource. All-to-all logical gate counts only, no hardware or cryptographic workload.",graphs:rows.length,isometries:rows.reduce((s,r)=>s+2*r.n,0),columnChecks:rows.reduce((s,r)=>s+r.rank.columnChecks+r.matched.columnChecks,0),amplitudeChecks:rows.reduce((s,r)=>s+r.rank.amplitudeChecks+r.matched.amplitudeChecks,0),rows,qpuSeconds:0};
}
const bytes=readFileSync(new URL("../cbc01/receipt.json",import.meta.url));
if(createHash("sha1").update("blob "+bytes.length).update(Buffer.from([0])).update(bytes).digest("hex")!=="90a276533ae9a8fbf67e47d654e35fef57727e6a")throw Error("CBC01 receipt identity");
console.log(JSON.stringify(study(JSON.parse(bytes)),null,2));
