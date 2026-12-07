"use strict";
// IX-51: generic exact integer interval policy and charged synthetic probes.
const policies=["none","always","service-gated","pivotal","net-now"];
const caps=[{"p":4,"q":16,"e":1,"g":4},{"p":4,"q":16,"e":2,"g":8},{"p":16,"q":16,"e":1,"g":8}];
function assert(x,m){if(!x)throw Error(m)}

function safe(x){assert(Number.isSafeInteger(x),"unsafe integer");return x}

function valid(b){assert(Array.isArray(b)&&b.length===4&&b.every(x=>Number.isSafeInteger(x)&&x>=0)&&b[0]<=b[1]&&b[2]<=b[3],"bad interval");return b}

function rent(b){return [Math.max(0,b[0]-b[3]),Math.max(0,b[1]-b[2])]}

function nested(a,b){return a[0]<=b[0]&&b[1]<=a[1]&&a[2]<=b[2]&&b[3]<=a[3]}

function decide(s,b,bh,c){
 const l=rent(b)[0],L=safe(s.L+b[0]),R=safe(s.R+l);
 if(s.bought)return l>0?"cache":"forward";
 return l>0&&R>=bh&&safe(c.q*bh)<=safe(safe(c.q*l)+safe((c.p-c.e)*L))?"buy":"forward";
}

function gate(mode,s,b,bh,c,m){
 const a=decide(s,b,bh,c),best=decide(s,[b[1],b[1],b[2],b[2]],bh,c),u=rent(b)[1],pivotal=a==="forward"&&best!=="forward";
 if(mode==="none")return false;
 if(mode==="always")return true;
 if(mode==="service-gated")return s.bought?pivotal:a==="forward";
 if(mode==="pivotal")return pivotal;
 if(mode==="net-now")return pivotal&&u>(s.bought?0:bh)+m;
 throw Error("unknown policy");
}

function run(build,events,c,mode){
 const [bl,bh]=build,{p,q,e,g}=c;
 assert(policies.includes(mode)&&[bl,bh,p,q,e,g].every(x=>Number.isSafeInteger(x)&&x>=0)&&bl<=bh&&p>e&&q>0,"invalid configuration");
 let s={L:0,R:0,H:0,S:0,W:0,bought:false};const out=[];
 for(const ev of events){
  let b=valid(ev.box),[l,u]=rent(b),m=0,affordable=false,accepted=false,probe=false;
  const coarse=decide(s,b,bh,c),optimistic=decide(s,[b[1],b[1],b[2],b[2]],bh,c);
  if(ev.offer){
   const v=ev.offer.upper;assert(Number.isSafeInteger(v)&&v>=0,"invalid probe");
   affordable=safe(q*safe(s.H+v))<=safe(e*safe(s.L+b[0]))&&safe(q*safe(s.H+v))<=safe(g*Math.min(bl,safe(s.R+l)));
   accepted=gate(mode,s,b,bh,c,v);
   if(affordable&&accepted){const next=valid(ev.offer.reveal());assert(nested(b,next),"nonnested probe");b=next;[l,u]=rent(b);m=v;probe=true}
  }
  const action=decide(s,b,bh,c);
  s={L:safe(s.L+b[0]),R:safe(s.R+l),H:safe(s.H+m),S:safe(s.S+(action==="forward"?0:l)),W:safe(s.W+u-l),bought:s.bought||action==="buy"};
  assert(safe(q*s.H)<=safe(e*s.L)&&safe(q*s.H)<=safe(g*Math.min(bl,s.R)),"probe budgets");
  assert(safe(q*((s.bought?bh:0)-s.S))<=safe((p-e)*s.L),"build/service reserve");
  out.push({action,probe,m,coarse,optimistic,affordable,accepted,l,u,...s});
 }
 return out;
}

function observed(events,calls){
 return events.map((x,i)=>({box:x.box,...(x.refine?{offer:{upper:x.m,reveal:()=>{if(calls)calls.push(i);return x.refine}}}:{})}));
}

function score(B,build,events,c,mode){
 const calls=[],rows=run(build,observed(events,calls),c,mode),[bl,bh]=build,{p,q,e,g}=c,d=p-e,k=Math.max(d,q);
 const v={paid:0,forward:0,base:0,opt:0,buys:0,oneBatchBuys:0,probes:0,probeCost:0,changed:0,unchanged:0,prebuyProbes:0,postbuyProbes:0,acquireProbes:0,affordableSkipped:0,checks:0,relativeChecks:0,firstBuy:-1};
 const ok=(x,m)=>{assert(x,m);v.checks++};
 ok(bl<=B&&B<=bh,"build containment");
 let R=0,relative=bh<=2*bl;const prefixes=[];
 for(let i=0;i<rows.length;i++){
  const x=rows[i],z=events[i],{F,G}=z,r=Math.max(0,F-G),b=x.probe?z.refine:z.box;
  ok(z.box[0]<=F&&F<=z.box[1]&&z.box[2]<=G&&G<=z.box[3],"coarse containment");
  ok(b[0]<=F&&F<=b[1]&&b[2]<=G&&G<=b[3]&&x.l<=r&&r<=x.u,"refined containment");
  ok(x.probe===(x.affordable&&x.accepted),"gate enforcement");
  if(x.probe){
   ok(z.h>=0&&z.h<=x.m,"charged probe containment");v.paid+=z.h;v.probeCost+=z.h;v.probes++;
   if(x.action===x.coarse)v.unchanged++;else v.changed++;
   if(v.buys)v.postbuyProbes++;else if(x.action==="buy")v.acquireProbes++;else v.prebuyProbes++;
  }else if(x.affordable)v.affordableSkipped++;
  if(x.action==="buy"){ok(v.buys===0,"duplicate buy");v.buys++;v.firstBuy=i;v.paid+=B+G}
  else if(x.action==="cache"){ok(v.buys===1,"cache without acquisition");v.paid+=G}
  else v.paid+=F;
  R+=r;v.forward+=F;v.base+=Math.min(F,G);const O=Math.min(B,R),E=v.paid-v.base;v.opt=v.base+O;
  ok(q*v.paid<=(q+p)*v.forward,"true prefix cap");
  ok(E>=O,"offline lower");
  ok(d*(E-x.W-v.probeCost)<=(d+k)*O+k*(bh-B),"IX50 additive bound");
  ok(q*v.probeCost<=g*O,"IX50 relative probe cap");
  ok(v.paid-v.forward<=x.H+(x.bought?bh:0)-x.S,"actual ledger certificate");
  relative=relative&&x.u<=2*x.l;
  if(relative){ok(d*q*E<=((d+4*k)*q+g*d)*O,"IX50 factor-two interval bound");v.relativeChecks++}
  prefixes.push(v.paid);
 }
 ok(JSON.stringify(calls)===JSON.stringify(rows.flatMap((x,i)=>x.probe?[i]:[])),"probe callbacks");
 if(events.length===1)v.oneBatchBuys=v.buys;
 return {v,rows,prefixes};
}

function fixture(F,G,w,m,h=m,kind="exact"){
 const b=[Math.max(0,F-w),F+w,Math.max(0,G-w),G+w];
 const refine=kind==="none"?b:kind==="half"?[Math.max(0,F-Math.floor(w/2)),F+Math.floor(w/2),Math.max(0,G-Math.floor(w/2)),G+Math.floor(w/2)]:[F,F,G,G];
 return {F,G,box:b,refine,m,h};
}

function verifyPivotal(){
 const c=caps[0],boxes=[];
 for(let f=0;f<=3;f++)for(let F=f;F<=3;F++)for(let g=0;g<=3;g++)for(let G=g;G<=3;G++)boxes.push([f,F,g,G]);
 let states=0,pointChecks=0,nestedChecks=0;
 for(const bought of [false,true])for(let L=0;L<=6;L++)for(let R=0;R<=L;R++)for(let B=0;B<=6;B++)for(const b of boxes){
  const s={bought,L,R},base=decide(s,b,B,c);let differs=false;
  for(let F=b[0];F<=b[1];F++)for(let G=b[2];G<=b[3];G++){
   const point=[F,F,G,G],a=decide(s,point,B,c);pointChecks++;
   if(a!==base)differs=true;
   assert(base==="forward"||base===a,"nonmonotone decision");
  }
  const p=gate("pivotal",s,b,B,c,0);assert(p===differs,"pivotal point characterization");
  for(const inner of boxes)if(nested(b,inner)){
   const a=decide(s,inner,B,c);assert(a===base||p,"nested refinement changed nonpivotal action");nestedChecks++;
  }
  states++;
 }
 return {states,pointChecks,nestedChecks};
}

function audit(parentRun){
 const test=verifyPivotal(),alphabet=[fixture(0,0,0,0),fixture(0,4,2,1),fixture(4,0,0,1),fixture(4,1,1,1),fixture(4,3,3,0),fixture(9,0,2,1,0,"half"),fixture(2,5,1,2,1,"none")];
 const byPolicy=policies.map(mode=>({mode,streams:0,prefixes:0,checks:0,relativeChecks:0,buys:0,probes:0}));
 let parentChecks=0,acquisitionChecks=0,dominanceChecks=0,causalityChecks=0;
 function add(B,build,events,c,causal=false){
  const results=policies.map((mode,i)=>{const x=score(B,build,events,c,mode),t=byPolicy[i];t.streams++;t.prefixes+=events.length;for(const key of ["checks","relativeChecks","buys","probes"])t[key]+=x.v[key];if(causal){const n=1+events.length%7;assert(JSON.stringify(run(build,observed(events.slice(0,n)),c,mode))===JSON.stringify(x.rows.slice(0,n)),"noncausal prefix");causalityChecks++}return x});
  const a=results[1],s=results[2],old=parentRun(build,observed(events),c);
  for(let i=0;i<events.length;i++){
   for(const key of ["action","probe","m","L","R","H","S","W","l","u"]){assert(a.rows[i][key]===old[i][key],"IX50 always mismatch");parentChecks++}
  }
  assert(a.v.firstBuy===s.v.firstBuy,"service-gated acquisition drift");acquisitionChecks++;
  if(a.v.firstBuy===-1||events.slice(a.v.firstBuy+1).every(z=>{const [l,u]=rent(z.box);return l>0||u===0})){
   for(let i=0;i<events.length;i++){assert(s.rows[i].action===a.rows[i].action&&s.prefixes[i]<=a.prefixes[i],"sign-certified dominance");dominanceChecks++}
  }
 }
 for(const B of [0,1,4,9,16])for(const w of [0,2])for(let n=0;n<alphabet.length**3;n++){
  let t=n;const z=[];for(let i=0;i<3;i++){z.push(alphabet[t%alphabet.length]);t=Math.floor(t/alphabet.length)}
  for(const c of caps)add(B,[Math.max(0,B-w),B+w],z,c);
 }
 let seed=5161207;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>8)%n};
 for(let j=0;j<384;j++){const B=rng(128),w=rng(32),z=Array.from({length:24},()=>{const F=rng(129),G=rng(129),w=rng(33),m=rng(9);return fixture(F,G,w,m,rng(m+1),["exact","half","none"][rng(3)])});for(const c of caps)add(B,[Math.max(0,B-w),B+w],z,c,true)}
 // Zero-price probe: pivotal discards all credit-only observations and never buys.
 const hidden=Array.from({length:128},()=>({F:8,G:0,box:[0,8,0,0],refine:[8,8,0,0],m:0,h:0}));
 const wa=score(10,[10,10],hidden,caps[0],"always").v,wp=score(10,[10,10],hidden,caps[0],"pivotal").v;
 assert(wa.firstBuy===1&&wa.paid===18&&wp.firstBuy===-1&&wp.paid===1024,"credit-only witness");
 // Positive-price version with initial certified credit and ample coarse forward budget.
 const charged=[{F:16,G:0,box:[16,16,0,0]},...Array.from({length:16},()=>({F:30,G:0,box:[16,30,0,16],refine:[30,30,0,0],m:1,h:1}))];
 const ca=score(100,[100,100],charged,caps[0],"always").v,cp=score(100,[100,100],charged,caps[0],"pivotal").v;
 assert(ca.firstBuy>=0&&cp.firstBuy===-1&&cp.probes===0&&cp.paid>ca.paid,"charged credit-only witness");
 // Costs can make a locally pivotal reveal unprofitable; both actions remain safe.
 const loss=[{F:16,G:0,box:[16,16,0,0]},{F:20,G:0,box:[16,20,0,16],refine:[20,20,0,0],m:1,h:1}];
 const la=score(20,[20,20],loss,caps[0],"pivotal").v,ln=score(20,[20,20],loss,caps[0],"net-now").v;
 assert(la.firstBuy===1&&ln.firstBuy===-1&&ln.paid<la.paid,"net-now stopping witness");
 const pick=v=>({paid:v.paid,buyBatch:v.firstBuy<0?null:v.firstBuy+1,probes:v.probes,probeCost:v.probeCost,opt:v.opt});
 return {schema:"ix51-decision-audit-v1",byPolicy,streams:byPolicy.reduce((a,x)=>a+x.streams,0),prefixes:byPolicy.reduce((a,x)=>a+x.prefixes,0),policyChecks:byPolicy.reduce((a,x)=>a+x.checks,0),relativeChecks:byPolicy.reduce((a,x)=>a+x.relativeChecks,0),...test,parentChecks,acquisitionChecks,dominanceChecks,causalityChecks,witnesses:{freeCredit:{batches:hidden.length,always:pick(wa),pivotal:pick(wp)},chargedCredit:{batches:charged.length,always:pick(ca),pivotal:pick(cp)},netNow:{batches:loss.length,pivotal:pick(la),netNow:pick(ln)}}};
}

function replay(cases,solve,parentReplay){
 const fields=["paid","forward","base","opt","buys","oneBatchBuys","probes","probeCost","changed","unchanged","prebuyProbes","postbuyProbes","acquireProbes","affordableSkipped"];
 const cfg=caps[0],arms=[];
 for(const w of [10,25,50,100])for(const mode of policies)arms.push({mode,w,cost:1,quality:"exact",primary:true});
 for(const w of [25,50])for(const cost of [5,10])for(const mode of policies)arms.push({mode,w,cost,quality:"exact",primary:false});
 for(const w of [25,50])for(const quality of ["half","none"])for(const mode of policies)arms.push({mode,w,cost:1,quality,primary:false});
 const interval=(x,w)=>[Math.floor(x*(100-w)/100),Math.ceil(x*(100+w)/100)];
 const all=[];let batches=0,epochs=0;
 for(const s of cases){
  const events=solve(s,"rent",()=>0,true).model,eps=[];
  for(const x of events){if(x.reset)eps.push({B:x.B,events:[]});const ep=eps.at(-1);assert(ep.B===x.B,"build drift");ep.events.push(x)}
  batches+=events.length;epochs+=eps.length;
  const results=arms.map(a=>{
   const v=Object.fromEntries(fields.map(k=>[k,0]));
   for(const {B,events} of eps){
    const build=interval(B,a.w);
    const z=events.map(({F,G})=>{const box=[...interval(F,a.w),...interval(G,a.w)],m=Math.ceil(F*a.cost/100),refine=a.quality==="exact"?[F,F,G,G]:a.quality==="none"?box:[...interval(F,a.w/2),...interval(G,a.w/2)];return {F,G,box,refine,m,h:m}});
    const x=score(B,build,z,cfg,a.mode).v;for(const key of fields)v[key]+=x[key];
   }
   return v;
  });
  all.push({case:s,batches:events.length,epochs:eps.length,results});
 }
 const aggregates=arms.map((a,i)=>({...a,...Object.fromEntries(fields.map(k=>[k,all.reduce((s,x)=>s+x.results[i][k],0)]))}));
 let parentComparisons=0;
 for(const a of aggregates.filter(x=>x.primary&&x.mode==="always")){
  const old=parentReplay.aggregates.find(x=>x.name===a.w+"pct-probe");
  for(const key of ["paid","forward","base","opt","buys","oneBatchBuys","probes"]){assert(old[key]===a[key],"IX50 replay drift");parentComparisons++}
  assert(old.actualProbe===a.probeCost,"IX50 probe charge drift");parentComparisons++;
 }
 return {schema:"ix51-decision-replay-v1",cases:all.length,epochs,batches,cfg,armCount:arms.length,parentComparisons,aggregates,caseRows:all.map(x=>({case:x.case,batches:x.batches,epochs:x.epochs,primary:x.results.slice(0,20)}))};
}
module.exports={run,gate,decide,score,audit,replay};
if(require.main===module){if(process.argv[2]==="replay"){const {cases,solve}=require("../ix48_lifetime_admission/lifetime");console.log(JSON.stringify(replay(cases,solve,require("../ix50_interval_admission/replay.json"))))}else console.log(JSON.stringify(audit(require("../ix50_interval_admission/interval").run)))}
