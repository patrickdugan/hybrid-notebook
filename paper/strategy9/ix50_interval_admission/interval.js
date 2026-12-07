"use strict";
// IX-50 exact integer interval model; generic synthetic prices.
const cfgs=[{"name":"tight-cap","p":1,"q":16,"e":0,"g":0},{"name":"exact-cap","p":4,"q":16,"e":0,"g":0},{"name":"probe-reserve-1","p":4,"q":16,"e":1,"g":4},{"name":"probe-reserve-2","p":4,"q":16,"e":2,"g":8},{"name":"wide-cap","p":16,"q":16,"e":1,"g":8}];
function assert(x,msg){if(!x)throw Error(msg)}

function box(b){assert(Array.isArray(b)&&b.length===4&&b.every(x=>Number.isSafeInteger(x)&&x>=0)&&b[0]<=b[1]&&b[2]<=b[3],"invalid price box");return b}

function rent(b){return [Math.max(0,b[0]-b[3]),Math.max(0,b[1]-b[2])]}

function nested(a,b){return a[0]<=b[0]&&b[1]<=a[1]&&a[2]<=b[2]&&b[3]<=a[3]}

function run(build,observations,c){
 const [bl,bh]=build,{p,q,e,g}=c;
 assert([bl,bh,p,q,e,g].every(x=>Number.isSafeInteger(x)&&x>=0)&&bl<=bh&&q>0&&p>e,"invalid build or cap");
 const safe=x=>{assert(Number.isSafeInteger(x),"integer overflow");return x};
 let L=0,R=0,H=0,S=0,W=0,bought=false;
 const rows=[];
 for(const event of observations){
  let b=box(event.box),[l,u]=rent(b),probe=false,m=0;
  if(event.offer){
   const v=event.offer.upper;
   assert(Number.isSafeInteger(v)&&v>=0,"invalid probe upper");
   if(safe(q*safe(H+v))<=safe(e*safe(L+b[0]))&&safe(q*safe(H+v))<=safe(g*Math.min(bl,safe(R+l)))){
    const next=box(event.offer.reveal());
    assert(nested(b,next),"probe did not refine");
    b=next;[l,u]=rent(b);H=safe(H+v);probe=true;m=v;
   }
  }
  L=safe(L+b[0]);R=safe(R+l);W=safe(W+u-l);
  let action="forward";
  if(bought){if(l>0){action="cache";S=safe(S+l)}}
  else if(l>0&&R>=bh&&safe(q*bh)<=safe(q*l+safe((p-e)*L))){
   bought=true;action="buy";S=safe(S+l);
  }
  assert(safe(q*H)<=safe(e*L)&&safe(q*H)<=safe(g*Math.min(bl,R)),"probe budgets");
  assert(safe(q*((bought?bh:0)-S))<=safe((p-e)*L),"service/build reserve");
  rows.push({action,probe,m,L,R,H,S,W,l,u});
 }
 return rows;
}

function observe(events){return events.map(x=>({box:x.box,offer:x.refine?{upper:x.m,reveal:()=>x.refine}:undefined}))}

function inspect(B,build,events,c){
 const a=run(build,observe(events),c),{p,q,e,g}=c,[bl,bh]=build,d=p-e,k=Math.max(q,d);
 let paid=0,forward=0,base=0,actualRent=0,actualProbe=0,checks=0,relativeChecks=0,buys=0,probes=0,oneBatchBuys=0,maxCap=[0,1],maxExcess=[0,1],relative=bh<=2*bl;
 const ok=(b,msg)=>{assert(b,msg);checks++};
 ok(bl<=B&&B<=bh,"build truth containment");
 for(let i=0;i<a.length;i++){
  const x=a[i],z=events[i],{F,G}=z,b=x.probe?z.refine:z.box,r=Math.max(0,F-G);
  ok(b[0]<=F&&F<=b[1]&&b[2]<=G&&G<=b[3],"price truth containment");
  ok(x.l<=r&&r<=x.u,"rent containment");
  forward+=F;base+=Math.min(F,G);actualRent+=r;
  if(x.probe){ok(z.h>=0&&z.h<=x.m,"probe truth containment");paid+=z.h;actualProbe+=z.h;probes++}
  if(x.action==="buy"){paid+=B+G;buys++}else if(x.action==="cache"){ok(buys===1,"cache ownership");paid+=G}else paid+=F;
  const E=paid-base,O=Math.min(B,actualRent);
  ok(q*paid<=(q+p)*forward,"true prefix cap");
  ok(E>=O,"unconstrained offline lower bound");
  ok(d*(E-x.W-actualProbe)<=(d+k)*O+k*(bh-B),"additive excess bound");
  ok(q*actualProbe<=g*O,"charged measurement excess budget");
  ok(paid-forward<=x.H+(buys?bh:0)-x.S,"true cost certificate");
  relative=relative&&x.u<=2*x.l;
  if(relative){ok(d*q*E<=((d+4*k)*q+g*d)*O,"relative excess bound");relativeChecks++}
  if(forward&&paid*maxCap[1]>maxCap[0]*forward)maxCap=[paid,forward];
  if(O&&E*maxExcess[1]>maxExcess[0]*O)maxExcess=[E,O];
 }
 ok(buys<=1,"one buy");if(events.length===1)oneBatchBuys=buys;
 return {checks,relativeChecks,paid,forward,base,opt:base+Math.min(B,actualRent),buys,probes,actualProbe,oneBatchBuys,maxCap,maxExcess};
}

function fixture(F,G,w,m,h=m){return {F,G,box:[Math.max(0,F-w),F+w,Math.max(0,G-w),G+w],refine:[F,F,G,G],m,h}}

function audit(){
 const alphabet=[fixture(0,0,0,0),fixture(0,4,2,1),fixture(3,0,0,1),fixture(4,1,1,1),fixture(4,3,3,0),fixture(9,0,2,1,0),fixture(2,5,1,2),fixture(7,1,3,3,2)];
 const rows=cfgs.map(c=>({...c,sequences:0,prefixes:0,checks:0,relativeChecks:0,buys:0,probes:0,maxCap:[0,1]}));
 function add(B,build,events,i){
  const x=inspect(B,build,events,cfgs[i]),r=rows[i];
  r.sequences++;r.prefixes+=events.length;
  for(const key of ["checks","relativeChecks","buys","probes"])r[key]+=x[key];
  if(x.maxCap[0]*r.maxCap[1]>r.maxCap[0]*x.maxCap[1])r.maxCap=x.maxCap;
 }
 for(const B of [0,1,4,9,16])for(const w of [0,1,3])for(let n=0;n<alphabet.length**4;n++){
  let t=n;const events=[];for(let j=0;j<4;j++){events.push(alphabet[t%alphabet.length]);t=Math.floor(t/alphabet.length)}
  for(let i=0;i<cfgs.length;i++)add(B,[Math.max(0,B-w),B+w],events,i);
 }
 let seed=5061207;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>8)%n};
 let causalityChecks=0;
 for(let trial=0;trial<384;trial++){
  const B=rng(257),w=rng(33),build=[Math.max(0,B-w),B+w],events=Array.from({length:24},()=>{const F=rng(257),G=rng(257),w=rng(65),m=rng(17);return fixture(F,G,w,m,rng(m+1))});
  for(let i=0;i<cfgs.length;i++){
   add(B,build,events,i);
   const a=run(build,observe(events),cfgs[i]),n=1+trial%events.length;
   assert(JSON.stringify(a.slice(0,n))===JSON.stringify(run(build,observe(events.slice(0,n)),cfgs[i])),"prefix causality");causalityChecks++;
  }
 }
 // Relative-certification grid, including exact zero rents and factor-two rents.
 for(const B of [0,2,8])for(const n of [1,4,16,64]){
  const events=Array.from({length:n},(_,i)=>i%2?{F:3,G:0,box:[2,4,0,0]}:{F:2,G:2,box:[2,2,2,2]});
  for(let i=0;i<cfgs.length;i++)add(B,[B,B===0?0:2*B],events,i);
 }
 const hidden=Array.from({length:100},()=>({box:[0,100,0,0],offer:{upper:1,reveal:()=>{throw Error("unaffordable probe invoked")}}}));
 const witness=run([1,1],hidden,cfgs[2]);
 assert(witness.every(x=>x.action==="forward"&&!x.probe),"wide quote witness");
 let rejectionChecks=0;
 for(const f of [()=>run([2,1],[],cfgs[0]),()=>run([1,1],[{box:[2,3,0,0],offer:{upper:0,reveal:()=>[1,3,0,0]}}],cfgs[2]),()=>run([1,1],[{box:[2,1,0,0]}],cfgs[0])]){
  let failed=false;try{f()}catch{failed=true}assert(failed,"invalid input accepted");rejectionChecks++;
 }
 return {schema:"ix50-interval-audit-v1",rows,sequences:rows.reduce((s,x)=>s+x.sequences,0),prefixes:rows.reduce((s,x)=>s+x.prefixes,0),checks:rows.reduce((s,x)=>s+x.checks,0)+causalityChecks+rejectionChecks+1,relativeChecks:rows.reduce((s,x)=>s+x.relativeChecks,0),causalityChecks,rejectionChecks,wideWitness:{B:1,batches:100,lowTruthPaid:0,highTruthPaid:10000,highTruthOffline:1,highTruthRatio:10000}};
}

function replay(cases,solve,threshold){
 const arms=[{name:"exact",w:0,e:0,g:0,probe:false},{name:"10pct",w:10,e:0,g:0,probe:false},{name:"25pct",w:25,e:0,g:0,probe:false},{name:"50pct",w:50,e:0,g:0,probe:false},{name:"100pct",w:100,e:0,g:0,probe:false},{name:"10pct-probe",w:10,e:1,g:4,probe:true},{name:"25pct-probe",w:25,e:1,g:4,probe:true},{name:"50pct-probe",w:50,e:1,g:4,probe:true},{name:"100pct-probe",w:100,e:1,g:4,probe:true}];
 const fields=["paid","forward","base","opt","buys","probes","actualProbe","oneBatchBuys"];
 const rows=[];let exactChecks=0;
 const interval=(x,w)=>[Math.floor(x*(100-w)/100),Math.ceil(x*(100+w)/100)];
 for(const s of cases){
  const traces=solve(s,"rent",()=>0,true).model,epochs=[];
  for(const x of traces){if(x.reset)epochs.push({B:x.B,events:[]});const ep=epochs.at(-1);assert(ep.B===x.B,"build changes mid epoch");ep.events.push(x)}
  const results=arms.map(a=>{
   const out={name:a.name,...Object.fromEntries(fields.map(k=>[k,0]))};const c={p:4,q:16,e:a.e,g:a.g};
   for(const {B,events} of epochs){
    const build=interval(B,a.w),z=events.map(({F,G})=>{const b=[...interval(F,a.w),...interval(G,a.w)],m=Math.ceil(F/100);return {F,G,box:b,...(a.probe?{refine:[F,F,G,G],m,h:m}:{})}});
    const v=inspect(B,build,z,c);for(const key of fields)out[key]+=v[key];
    if(a.name==="exact"){const old=threshold(B,events.map(x=>[x.F,x.G]),1,4),now=run(build,observe(z),c);for(let i=0;i<now.length;i++){assert(old[i].action===now[i].action||old[i].action==="cache"&&now[i].action==="forward"&&events[i].F===events[i].G,"IX49 action disagreement");exactChecks++}assert(old.at(-1).A===v.paid,"IX49 cost disagreement");exactChecks++}
   }
   return out;
  });
  rows.push({case:s,epochs:epochs.length,batches:traces.length,results});
 }
 return {schema:"ix50-structural-replay-v1",cases:rows.length,epochs:rows.reduce((s,x)=>s+x.epochs,0),batches:rows.reduce((s,x)=>s+x.batches,0),exactChecks,arms,aggregates:arms.map((a,i)=>({name:a.name,...Object.fromEntries(fields.map(k=>[k,rows.reduce((s,x)=>s+x.results[i][k],0)]))})),rows};
}
module.exports={run,inspect,audit,replay};
if(require.main===module){if(process.argv[2]==="replay"){const {cases,solve}=require("../ix48_lifetime_admission/lifetime");const {threshold}=require("../ix49_stopping_risk/frontier");console.log(JSON.stringify(replay(cases,solve,threshold)))}else console.log(JSON.stringify(audit()))}
