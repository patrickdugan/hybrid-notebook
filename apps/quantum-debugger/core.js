"use strict";
const E=require("../../paper/strategy9/ix63_demand_tensor/engine");
const B=require("../../paper/strategy9/ix64_structure_selector/batch");
const J=require("../../paper/strategy9/ix69_separator_blocks/journal");
const P=require("../../paper/strategy9/ix56_quantum_observable_notebook/quantum");
const MAX=(1n<<63n)-1n,ES="hybrid-debugger-experiment-v1",MS="hybrid-debugger-counts-v1";
function need(x,m){if(!x)throw Error(m)}
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){const c=a%b;a=b;b=c}return a}
function pauli(p,n){need(typeof p==="string"&&p.length===n&&/^[IXYZ]+$/.test(p)&&/[^I]/.test(p),"invalid nonidentity Pauli: "+p);return p}
function encode(p){let x=0;for(let i=p.length-1,j=0;i>=0;i--,j++)x|="IXYZ".indexOf(p[i])<<(2*j);return x}
function circuit(x){
 need(x&&Number.isInteger(x.qubits)&&x.qubits>=1&&x.qubits<=15,"qubits must be 1..15");
 need(x.initialState==="zero","only zero initial state is supported");
 need(Array.isArray(x.gates)&&x.gates.length>=1&&x.gates.length<=256,"gate count must be 1..256");
 const n=x.qubits;let D=1n,N=1n;
 const gates=x.gates.map(g=>{
  need(g&&[g.c,g.s,g.d].every(Number.isSafeInteger)&&g.d>0&&g.d<=1000000,"invalid rational gate coefficients");
  const c=BigInt(g.c),s=BigInt(g.s),d=BigInt(g.d);need(c*c+s*s===d*d,"rotation requires c*c+s*s=d*d");
  D*=d;need(D<=MAX,"exact expectation denominator exceeds signed 63-bit limit");
  let a=d+c,b=s;if(a===0n&&b===0n){a=0n;b=1n}else{const q=gcd(a,b);a/=q;b/=q}
  N*=a*a+b*b;need(N<=MAX*MAX,"exact statevector amplitude bound exceeds supported range");
  return {pauli:pauli(g.pauli,n),c:g.c,s:g.s,d:g.d};
 });
 return {qubits:n,initialState:"zero",gates};
}
function normalize(x){
 need(x?.schema===ES,"unsupported experiment schema");
 need(typeof x.title==="string"&&x.title.trim().length>0&&x.title.length<=200,"title required");
 const c=circuit(x.circuit),n=c.qubits;
 need(Array.isArray(x.observables)&&x.observables.length>=1&&x.observables.length<=512,"observable count must be 1..512");
 const labels=new Set(),ids=new Set(),observables=x.observables.map(o=>{
  need(o&&typeof o.id==="string"&&o.id.length>0&&o.id.length<=100&&!ids.has(o.id),"duplicate or invalid observable id");
  const p=pauli(o.pauli,n);need(!labels.has(p),"duplicate Pauli: "+p);
  need(o.weight===undefined||Number.isFinite(o.weight)&&Math.abs(o.weight)<=1000000,"invalid energy weight");
  ids.add(o.id);labels.add(p);return {id:o.id,pauli:p,...(o.weight===undefined?{}:{weight:o.weight})};
 });
 return {schema:ES,title:x.title,circuit:c,observables};
}
function compatible(p,b){return [...p].every((x,i)=>x==="I"||x===b[i])}
function plan(raw){
 const e=normalize(raw),basis=[];
 for(const o of e.observables){
  let i=basis.findIndex(b=>[...o.pauli].every((x,j)=>x==="I"||b[j]==="I"||x===b[j]));
  if(i<0){i=basis.length;basis.push("I".repeat(e.circuit.qubits))}
  basis[i]=[...basis[i]].map((x,j)=>x==="I"?o.pauli[j]:x).join("");
 }
 return {schema:MS,circuit:e.circuit,source:{kind:"unfilled",label:"Measurement plan; replace counts and source"},groups:[...new Set(basis.map(x=>x.replace(/I/g,"Z")))].map((basis,i)=>({id:"basis-"+(i+1),basis,counts:{}}))};
}
function counts(raw,e){
 if(raw==null)return {source:{kind:"unfilled",label:"No measurement file"},groups:[],totalShots:0};
 need(raw.schema===MS,"unsupported counts schema");
 need(JSON.stringify(circuit(raw.circuit))===JSON.stringify(e.circuit),"measurement circuit does not match experiment");
 need(raw.source&&["hardware","synthetic","other","unfilled"].includes(raw.source.kind)&&typeof raw.source.label==="string"&&raw.source.label.length<=300,"invalid measurement source");
 need(Array.isArray(raw.groups)&&raw.groups.length<=2048,"invalid measurement groups");
 const ids=new Set();let totalShots=0;
 const groups=raw.groups.map(g=>{
  need(g&&typeof g.id==="string"&&g.id.length>0&&g.id.length<=100&&!ids.has(g.id),"duplicate or invalid measurement group id");ids.add(g.id);
  need(typeof g.basis==="string"&&g.basis.length===e.circuit.qubits&&/^[XYZ]+$/.test(g.basis),"measurement basis must contain X/Y/Z on each qubit");
  need(g.counts&&typeof g.counts==="object"&&!Array.isArray(g.counts),"counts must be an object");
  let shots=0;const entries=Object.entries(g.counts);
  for(const [b,k] of entries){need(b.length===e.circuit.qubits&&/^[01]+$/.test(b)&&Number.isSafeInteger(k)&&k>=0,"invalid count or bitstring: "+b);shots+=k;need(Number.isSafeInteger(shots),"shot sum overflow")}
  totalShots+=shots;need(Number.isSafeInteger(totalShots),"total shot sum overflow");return {id:g.id,basis:g.basis,entries,shots};
 });
 need(raw.source.kind!=="unfilled"||totalShots===0,"label filled counts as hardware, synthetic or other");
 return {source:{kind:raw.source.kind,label:raw.source.label},groups,totalShots};
}
function reference(raw,opt={}){
 const e=normalize(raw),n=e.circuit.qubits,gates=e.circuit.gates.map(g=>({p:encode(g.pauli),c:g.c,s:g.s,d:g.d})),labels=e.observables.map(o=>encode(o.pauli));
 const engine=opt.engine??"auto",batch=opt.batch??5,maxWork=opt.maxWork??24000000,alpha=opt.alpha??.25;
 need(["auto","fresh","orbit","state"].includes(engine),"unknown engine");need(Number.isInteger(batch)&&batch>=1&&batch<=512,"invalid batch size");need(Number.isSafeInteger(maxWork)&&maxWork>0,"invalid max work");need(Number.isFinite(alpha)&&alpha>=0&&alpha<=1,"invalid probe fraction");
 const policy=engine==="state"?"state":engine==="orbit"&&gates.length>1?"block":"fresh";
 const full=B.stateQuote(gates,n,labels.length,1);need(full<=maxWork,"state fallback reserve needs "+full+" logical units; increase max-work or reduce problem");
 const session=J.session(E,B,gates,n,labels.length,{policy,alpha,minN:1,cap:maxWork,capacity:256,layout:"orbit",offset:"auto"});
 const values=[];for(let i=0;i<labels.length;i+=batch)values.push(...session.arrive(labels.slice(i,i+batch)));
 const z=session.snapshot(),den=String(gates.reduce((d,g)=>d*BigInt(g.d),1n));
 // A never-purchased statevector can leave its preparation reserve unused.
 need(z.done===labels.length&&values.length===labels.length&&z.paid+z.reserve<=z.limit,"incomplete reference or reserve");
 return {engine,policy,denominator:den,numerators:values,work:z.paid,fullStateWork:full,limit:z.limit,unusedReserve:z.reserve,visits:z.visits,statePurchases:z.stateBuys,demandPurchases:z.demandBuys,retainedBytes:z.retained?.bytes??0,cacheHits:z.retained?.hits??0,batch,peakScratchEntries:z.peakEntries};
}
function interval(plus,shots,m,alpha){
 if(!shots)return null;
 const mean=2*(plus/shots)-1,radius=Math.min(2,Math.sqrt(2*Math.log(2*m/alpha)/shots));return {mean,radius,lo:Math.max(-1,mean-radius),hi:Math.min(1,mean+radius)};
}
function analyze(raw,measurement,opt={}){
 const e=normalize(raw),m=counts(measurement,e),ref=reference(e,opt),alpha=opt.confidenceAlpha??.05,target=opt.targetRadius??.05;
 need(Number.isFinite(alpha)&&alpha>0&&alpha<1,"confidence alpha must be between zero and one");need(Number.isFinite(target)&&target>=1e-6&&target<=2,"target radius must be in [1e-6,2]");
 const obs=e.observables.map((o,i)=>{
  const numerator=ref.numerators[i],ideal=Number(numerator)/Number(ref.denominator);let plus=0,shots=0;const used=[];
  for(const g of m.groups){if(!g.shots||!compatible(o.pauli,g.basis))continue;used.push(g.id);shots+=g.shots;for(const [bits,k] of g.entries){let parity=0;for(let j=0;j<bits.length;j++)if(o.pauli[j]!=="I"&&bits[j]==="1")parity^=1;if(!parity)plus+=k}}
  const ci=interval(plus,shots,e.observables.length,alpha),status=!ci?"unmeasured":ideal<ci.lo-1e-12||ideal>ci.hi+1e-12?"discrepancy":"within-interval";
  return {...o,numerator,denominator:ref.denominator,ideal,shots,plus,measured:ci?.mean??null,interval:ci?[ci.lo,ci.hi]:null,radius:ci?.radius??null,delta:ci?ci.mean-ideal:null,status,groups:used};
 });
 const weighted=obs.filter(o=>o.weight!==undefined&&o.weight!==0);let energy=null;
 if(weighted.length){const ideal=weighted.reduce((s,o)=>s+o.weight*o.ideal,0),complete=weighted.every(o=>o.interval);let measured=null,lo=null,hi=null;
  if(complete){measured=0;lo=0;hi=0;for(const o of weighted){measured+=o.weight*o.measured;const a=o.weight*o.interval[0],b=o.weight*o.interval[1];lo+=Math.min(a,b);hi+=Math.max(a,b)}}
  energy={ideal,measured,interval:complete?[lo,hi]:null,weightedTerms:weighted.length,measuredTerms:weighted.filter(o=>o.shots).length};
 }
 const targetShots=Math.ceil(2*Math.log(2*obs.length/alpha)/(target*target));
 const suggestions=plan(e).groups.map(g=>{const terms=obs.filter(o=>compatible(o.pauli,g.basis)),missing=terms.filter(o=>!o.shots).length;return {basis:g.basis,terms:terms.map(o=>o.id),missing,worstRadius:Math.max(...terms.map(o=>o.radius??2)),additionalShots:Math.max(0,...terms.map(o=>targetShots-o.shots))}}).filter(g=>g.additionalShots>0).sort((a,b)=>b.missing-a.missing||b.worstRadius-a.worstRadius||a.basis.localeCompare(b.basis));
 const sites=Array.from({length:e.circuit.qubits},(_,q)=>{const ts=obs.filter(o=>o.pauli[e.circuit.qubits-1-q]!=="I");return {qubit:q,measured:ts.filter(o=>o.shots).length,flagged:ts.filter(o=>o.status==="discrepancy").map(o=>o.id)}});
 return {schema:"hybrid-debugger-report-v1",title:e.title,qubits:e.circuit.qubits,gates:e.circuit.gates.length,circuit:e.circuit,source:m.source,totalShots:m.totalShots,confidence:1-alpha,method:"Fixed-roster two-sided Hoeffding intervals with Bonferroni allocation; assumes independent bounded shots and a common mean for each pooled observable. Intervals are not time-uniform. Hardware context dependence, drift and duplicate shots can invalidate inference. Flags indicate discrepancies, not causes.",reference:ref,energy,observables:obs,sites,suggestions,summary:{total:obs.length,measured:obs.filter(o=>o.shots).length,flagged:obs.filter(o=>o.status==="discrepancy").length}};
}
function label(n,terms){const p=Array(n).fill("I");for(const [q,a] of terms)p[n-1-q]=a;return p.join("")}
function ising(n=10){
 need(Number.isInteger(n)&&n>=3&&n<=14,"Ising demo supports 3..14 qubits");const gates=[],observables=[];
 const gate=(terms,c,s,d)=>gates.push({pauli:label(n,terms),c,s,d}),obs=(id,terms,weight)=>observables.push({id,pauli:label(n,terms),...(weight===undefined?{}:{weight})});
 for(let i=0;i<n;i++)gate([[i,"Y"]],0,1,1);
 for(let i=0;i<n-1;i++)gate([[i,"Z"],[i+1,"Z"]],3,4,5);
 for(let i=0;i<n;i++)gate([[i,"X"]],4,3,5);
 for(let i=0;i<n-1;i++)obs("ZZ "+i+"-"+(i+1),[[i,"Z"],[i+1,"Z"]],-1);
 for(let i=0;i<n;i++)obs("X "+i,[[i,"X"]],-.7);
 for(let i=0;i<n;i++)obs("Z "+i,[[i,"Z"]]);
 for(let i=0;i<n-2;i++)obs("ZZ "+i+"-"+(i+2),[[i,"Z"],[i+2,"Z"]]);
 for(let i=0;i<n-1;i++)obs("YY "+i+"-"+(i+1),[[i,"Y"],[i+1,"Y"]]);
 return normalize({schema:ES,title:"Open-chain transverse-field Ising ansatz ("+n+" qubits)",circuit:{qubits:n,initialState:"zero",gates},observables});
}
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296}}
function demoCounts(raw,shots=2048,flip=.25,seed=72123){
 const e=normalize(raw),n=e.circuit.qubits,out=plan(e);
 need(Number.isInteger(shots)&&shots>0&&shots<=1000000,"invalid demo shots");need(flip>=0&&flip<=1,"invalid flip probability");need(e.circuit.gates.every(g=>g.s!==0||g.c===g.d),"demo simulator excludes pi rotations; use the Qiskit bridge");
 const st=P.statevector(e.circuit.gates.map(g=>({p:encode(g.pauli),c:g.c,s:g.s,d:g.d})),n),random=rng(seed);
 for(const g of out.groups){const re=Float64Array.from(st.re),im=Float64Array.from(st.im),h=Math.SQRT1_2;
  for(let q=0;q<n;q++){const a=g.basis[n-1-q];if(a==="Z")continue;const bit=1<<q;
   if(a==="Y")for(let j=0;j<re.length;j++)if(j&bit){const x=re[j];re[j]=im[j];im[j]=-x}
   for(let j=0;j<re.length;j++)if(!(j&bit)){const k=j|bit,r=re[j],s=im[j];re[j]=(r+re[k])*h;im[j]=(s+im[k])*h;re[k]=(r-re[k])*h;im[k]=(s-im[k])*h}}
  const cum=[];let sum=0;for(let j=0;j<re.length;j++){sum+=re[j]*re[j]+im[j]*im[j];cum.push(sum)}need(Math.abs(sum-1)<1e-9,"demo probability normalization");
  for(let i=0;i<shots;i++){const u=random()*sum;let lo=0,hi=cum.length-1;while(lo<hi){const k=(lo+hi)>>1;if(u<cum[k])hi=k;else lo=k+1}let x=lo;if(random()<flip)x^=1;const b=x.toString(2).padStart(n,"0");g.counts[b]=(g.counts[b]??0)+1}
 }
 out.source={kind:"synthetic",label:"Seeded statevector samples with "+(100*flip)+"% classical readout bit-flip on logical q0 in every basis"};return out;
}
module.exports={ES,MS,normalize,encode,plan,counts,reference,analyze,interval,ising,demoCounts};
