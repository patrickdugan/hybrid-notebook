"use strict";
// IX55: generic causal retrospective credit ledger, exact integer costs.
const cfg={"p":4,"q":16,"e":1,"g":4};
const modes=["irreversible","retro-all","retro-4","retro-same"];
const fields=["paid","forward","base","opt","buys","oneBatchBuys","probes","reads","retroReads","probeCost","readCost","retroCost","recoveredR","recoveredL","removedWidth","liveWidth","issuedWidth","debt","missUpper","missSlack","forgotten"];
function assert(x,m){if(!x)throw Error(m)}

function safe(x){assert(Number.isSafeInteger(x),"unsafe integer");return x}

function valid(b){assert(Array.isArray(b)&&b.length===4&&b.every(x=>Number.isSafeInteger(x)&&x>=0)&&b[0]<=b[1]&&b[2]<=b[3],"invalid box");return b}

function contains(b,F,G){return b[0]<=F&&F<=b[1]&&b[2]<=G&&G<=b[3]}

function eq(a,b){return a.length===b.length&&a.every((x,i)=>x===b[i])}

function intersect(a,b){const x=[Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3])];return x[0]<=x[1]&&x[2]<=x[3]?x:null}

function rent(b){return [Math.max(0,b[0]-b[3]),Math.max(0,b[1]-b[2])]}

function distance(x,i,y,j,M){assert(x.length===y.length,"dimension drift");return safe(x.reduce((s,v,k)=>safe(s+Math.abs(v-y[k])),0)+safe(M.time*Math.abs(i-j)))}

function lift(b,d,M){const f=safe(M.F*d),g=safe(M.G*d);return [Math.max(0,b[0]-f),safe(b[1]+f),Math.max(0,b[2]-g),safe(b[3]+g)]}

function guard(L,R,F,r,bh,c){return r>0&&safe(R+r)>=bh&&safe(c.q*bh)<=safe(safe(c.q*r)+safe((c.p-c.e)*safe(L+F)))}

function decide(s,b,bh,c){const l=rent(b)[0];return s.bought?(l>0?"cache":"forward"):(guard(s.L,s.R,b[0],l,bh,c)?"buy":"forward")}

function optimistic(s,b,bh,c){return s.bought?rent(b)[1]>0:guard(s.U,s.V,b[1],rent(b)[1],bh,c)}

function gate(s,b,bh,c){return decide(s,b,bh,c)==="forward"&&optimistic(s,b,bh,c)}

function eligible(s,b,m,bl,c){const l=rent(b)[0];return safe(c.q*safe(s.H+m))<=safe(c.e*safe(s.L+b[0]))&&safe(c.q*safe(s.H+m))<=safe(c.g*Math.min(bl,safe(s.R+l)))}

function uncertain(b){const [l,u]=rent(b);return b[0]!==b[1]||l!==u}

function revise(s,b,z){
 const [l,u]=rent(b),[ll,uu]=rent(z);
 assert(z[0]>=b[0]&&z[1]<=b[1]&&ll>=l&&uu<=u,"nonnested revision");
 s.L=safe(s.L+z[0]-b[0]);s.U=safe(s.U+z[1]-b[1]);
 s.R=safe(s.R+ll-l);s.V=safe(s.V+uu-u);
 return {rent:ll-l,forward:z[0]-b[0],width:(u-l)-(uu-ll)};
}

function run(build,events,c,opt){
 const [bl,bh]=build,{mode,M,capacity=64,maxAge=1000000,historyCapacity=64,historyAge=1000000,retroMultiplier=1}=opt;
 assert(modes.includes(mode)&&[bl,bh,c.p,c.q,c.e,c.g,M.F,M.G,M.time,capacity,maxAge,historyCapacity,historyAge,retroMultiplier].every(x=>Number.isSafeInteger(x)&&x>=0)&&bl<=bh&&c.p>c.e&&c.q>0,"bad config");
 let records=[],history=[],s={L:0,U:0,R:0,V:0,H:0,S:0,issuedR:0,issuedV:0,issuedW:0,D:0,J:0,missLo:0,missHi:0,bought:false};const rows=[];
 for(let i=0;i<events.length;i++){
  const e=events[i],coarse=valid(e.box);assert(Array.isArray(e.x)&&e.x.length&&e.x.every(x=>Number.isSafeInteger(x)&&x>=0)&&Number.isSafeInteger(e.fee)&&e.fee>=0,"bad observation");
  if(i)assert(e.x.length===events[0].x.length,"dimension drift");
  records=records.filter(r=>i-r.i<=maxAge);
  const oldH=history.length;history=history.filter(r=>i-r.i<=historyAge);let forgotten=oldH-history.length;
  let b=coarse,reads=0,readCost=0,probe=false,probeCost=0,source=null,retroReads=0,retroCost=0,recoveredR=0,recoveredL=0,removedWidth=0;
  const revisions=[];
  if(gate(s,b,bh,c)&&records.length&&eligible(s,b,e.fee,bl,c)){
   let r=null,d=Infinity;for(const t of records){const dd=distance(e.x,i,t.x,t.i,M);if(dd<d||dd===d&&t.i>r.i){r=t;d=dd}}
   source={i:r.i,d};reads=1;readCost=e.fee;s.H=safe(s.H+readCost);
   const z=intersect(b,lift(r.box,d,M));assert(z!==null,"anchor conflict");b=z;
  }
  if(e.offer){
   const m=e.offer.upper;assert(Number.isSafeInteger(m)&&m>=0,"bad probe quote");
   if(gate(s,b,bh,c)&&!(b[0]===b[1]&&b[2]===b[3])&&eligible(s,b,m,bl,c)){
    const f=valid(e.offer.reveal()),z=intersect(b,f);assert(eq(intersect(coarse,f)||[],f)&&z!==null,"fresh conflict");
    b=z;probe=true;probeCost=m;s.H=safe(s.H+m);
    if(capacity){records.push({x:e.x.slice(),i,box:b.slice()});if(records.length>capacity)records.shift()}
   }
  }
  // Current price evidence is now available. Historical reads are charged
  // before inspecting a stored box; selection uses only feature/time metadata.
  if(mode!=="irreversible"&&!s.bought&&gate(s,b,bh,c)&&history.length){
   const candidates=history.filter(r=>mode!=="retro-same"||eq(r.x,e.x)).map(r=>({r,d:distance(e.x,i,r.x,r.i,M)})).sort((a,b)=>a.d-b.d||a.r.i-b.r.i);
   const fee=safe(e.fee*retroMultiplier),limit=mode==="retro-4"?4:candidates.length;
   for(const {r,d} of candidates.slice(0,limit)){
    if(!eligible(s,b,fee,bl,c))break;
    // Stop when enough credit is recovered for this batch.
    if(mode==="retro-4"&&decide(s,b,bh,c)==="buy")break;
    s.H=safe(s.H+fee);retroReads++;retroCost=safe(retroCost+fee);
    const prior=r.box.slice(),next=intersect(prior,lift(b,d,M));assert(next!==null,"historical conflict");
    const delta=revise(s,prior,next);r.box=next;
    recoveredR=safe(recoveredR+delta.rent);recoveredL=safe(recoveredL+delta.forward);removedWidth=safe(removedWidth+delta.width);
    revisions.push({i:r.i,d,prior,next:next.slice(),...delta});
   }
   history=history.filter(r=>uncertain(r.box));
  }
  const [l,u]=rent(b),action=decide(s,b,bh,c),waiting=!s.bought&&action==="forward",postMiss=s.bought&&action==="forward";
  if(!s.bought){s.missLo=safe(s.R+(waiting?l:0));s.missHi=safe(s.V+(waiting?u:0))}
  else if(postMiss){s.missLo=safe(s.missLo+l);s.missHi=safe(s.missHi+u)}
  s.L=safe(s.L+b[0]);s.U=safe(s.U+b[1]);s.R=safe(s.R+l);s.V=safe(s.V+u);
  s.issuedR=safe(s.issuedR+l);s.issuedV=safe(s.issuedV+u);s.issuedW=safe(s.issuedW+u-l);
  s.S=safe(s.S+(action==="forward"?0:l));
  if(waiting){s.D=Math.max(s.D,s.issuedV-s.issuedR);if(mode!=="irreversible"&&historyCapacity&&uncertain(b)){history.push({i,x:e.x.slice(),box:b.slice()});if(history.length>historyCapacity){history.shift();forgotten++}}}
  if(postMiss)s.J=safe(s.J+u);
  s.bought=s.bought||action==="buy";if(s.bought)history=[];
  assert(safe(c.q*s.H)<=safe(c.e*s.L)&&safe(c.q*s.H)<=safe(c.g*Math.min(bl,s.R)),"information reserve");
  assert(safe(c.q*((s.bought?bh:0)-s.S))<=safe((c.p-c.e)*s.L),"service reserve");
  rows.push({action,box:b.slice(),l,u,probe,probeCost,reads,readCost,source,retroReads,retroCost,recoveredR,recoveredL,removedWidth,revisions,forgotten,history:history.length,anchors:records.length,waiting,postMiss,liveWidth:s.V-s.R,...s});
 }
 return rows;
}

function observe(z,calls){return z.map((e,i)=>({x:e.x,box:e.box,fee:e.fee,...(e.refine?{offer:{upper:e.m,reveal:()=>{if(calls)calls.push(i);return e.refine}}}:{})}))}

function score(B,build,z,c,opt){
 const calls=[],a=run(build,observe(z,calls),c,opt),[bl,bh]=build,d=c.p-c.e,k=Math.max(d,c.q);
 const v={paid:0,forward:0,base:0,opt:0,buys:0,oneBatchBuys:0,probes:0,reads:0,retroReads:0,probeCost:0,readCost:0,retroCost:0,recoveredR:0,recoveredL:0,removedWidth:0,liveWidth:0,issuedWidth:0,debt:0,missUpper:0,missSlack:0,forgotten:0,peakHistory:0,checks:0,relativeChecks:0,firstBuy:-1,exactFirstBuy:-1};
 const ok=(x,m)=>{assert(x,m);v.checks++};ok(bl<=B&&B<=bh,"build truth");
 let L=0,R=0,P=0,miss=0,relative=true;const ledger=[],prefixes=[];
 for(let i=0;i<a.length;i++){
  const x=a[i],e=z[i],{F,G}=e,r=Math.max(0,F-G);
  ok(contains(e.box,F,G)&&(!e.refine||contains(e.refine,F,G)),"quote truth");
  for(let j=0;j<i;j++){const y=z[j],dist=distance(e.x,i,y.x,j,opt.M);ok(Math.abs(F-y.F)<=opt.M.F*dist&&Math.abs(G-y.G)<=opt.M.G*dist,"metric truth")}
  ok(contains(x.box,F,G),"current truth");ok(x.history<=(opt.historyCapacity??64)&&x.anchors<=(opt.capacity??64),"bounded retention");
  ok(x.reads===+(x.source!==null)&&x.readCost===x.reads*e.fee,"current read charge");
  if(x.source)ok(x.source.i<i&&x.source.d===distance(e.x,i,z[x.source.i].x,x.source.i,opt.M),"causal anchor");
  ok(x.retroReads===x.revisions.length&&x.retroCost===x.retroReads*e.fee*(opt.retroMultiplier??1),"history charge");
  const seen=new Set();let recR=0,recL=0,recW=0;
  for(const t of x.revisions){
   ok(t.i<i&&!seen.has(t.i)&&ledger[t.i].action==="forward"&&v.buys===0,"unique historical waiting entry");seen.add(t.i);
   ok(eq(t.prior,ledger[t.i].box),"historical replacement not addition");
   ok(t.d===distance(e.x,i,z[t.i].x,t.i,opt.M)&&eq(t.next,intersect(t.prior,lift(x.box,t.d,opt.M))||[]),"independent revision");
   ok(contains(t.next,z[t.i].F,z[t.i].G),"historical truth");
   const [l,u]=rent(t.prior),[ll,uu]=rent(t.next);
   ok(t.rent===ll-l&&t.forward===t.next[0]-t.prior[0]&&t.width===u-l-uu+ll,"replacement deltas");
   recR+=t.rent;recL+=t.forward;recW+=t.width;ledger[t.i].box=t.next.slice();
  }
  ok(recR===x.recoveredR&&recL===x.recoveredL&&recW===x.removedWidth,"revision totals");
  if(x.probe){ok(e.h>=0&&e.h<=x.probeCost,"probe accounting");P+=e.h;v.probeCost+=e.h;v.probes++}
  P+=x.readCost+x.retroCost;
  if(v.exactFirstBuy<0&&guard(L,R,F,r,bh,c))v.exactFirstBuy=i;
  if(x.action==="buy"){ok(v.buys===0,"duplicate buy");v.buys++;v.firstBuy=i;v.paid+=B+G}
  else if(x.action==="cache"){ok(v.buys===1,"ownership");v.paid+=G}
  else{v.paid+=F;miss+=r}
  v.paid+=(x.probe?e.h:0)+x.readCost+x.retroCost;L+=F;R+=r;v.forward=L;v.base+=Math.min(F,G);
  ledger.push({box:x.box.slice(),issued:x.box.slice(),action:x.action});
  const sums=ledger.reduce((s,t)=>{const [l,u]=rent(t.box),[il,iu]=rent(t.issued);s[0]+=t.box[0];s[1]+=t.box[1];s[2]+=l;s[3]+=u;s[4]+=il;s[5]+=iu;if(t.action==="forward"){s[6]+=l;s[7]+=u}return s},Array(8).fill(0));
  ok(eq(sums,[x.L,x.U,x.R,x.V,x.issuedR,x.issuedV,x.missLo,x.missHi]),"independent full ledger recomputation");
  ok(x.L<=L&&L<=x.U&&x.R<=R&&R<=x.V&&x.missLo<=miss&&miss<=x.missHi,"true ledger containment");
  const O=Math.min(B,R),E=v.paid-v.base;v.opt=v.base+O;
  ok(E===(x.bought?B:0)+miss+P,"exact excess decomposition");
  ok(c.q*v.paid<=(c.q+c.p)*L,"true cap");
  ok(E>=O,"offline lower");
  ok(E<=(x.bought?bh:0)+x.missHi+x.H,"direct observable excess bound");
  ok(d*(E-x.issuedW-P)<=(d+k)*O+k*(bh-B),"immutable width bound");
  ok(d*(E-x.D-x.J-P)<=(d+k)*O+k*(bh-B),"immutable debt bound");
  ok(c.q*P<=c.g*O,"information budget");
  ok(v.paid-L<=x.H+(x.bought?bh:0)-x.S,"actual cap certificate");
  if(x.waiting)ok(bh===0?x.issuedR===0:d*x.issuedR<k*bh,"issued threshold");
  relative=relative&&bh<=2*bl&&x.u<=2*x.l;
  if(relative){ok(d*c.q*E<=((d+4*k)*c.q+c.g*d)*O,"issued relative bound");v.relativeChecks++}
  for(const key of ["reads","retroReads","readCost","retroCost","recoveredR","recoveredL","removedWidth","forgotten"])v[key]+=x[key];
  v.liveWidth=x.liveWidth;v.issuedWidth=x.issuedW;v.debt=x.D;v.missUpper=x.missHi;v.missSlack=x.missHi-miss;v.peakHistory=Math.max(v.peakHistory,x.history);prefixes.push(v.paid);
 }
 ok(eq(calls,a.flatMap((x,i)=>x.probe?[i]:[])),"probe callbacks");
 if(z.length===1)v.oneBatchBuys=v.buys;
 return {v,rows:a,prefixes};
}

function quote(F,G,w){return [Math.floor(F*(100-w)/100),Math.ceil(F*(100+w)/100),Math.floor(G*(100-w)/100),Math.ceil(G*(100+w)/100)]}

function event(F,G,x,w,m,fee,quality="exact"){const box=quote(F,G,w);return {F,G,x,box,refine:quality==="none"?box:quality==="half"?quote(F,G,w/2):[F,F,G,G],m,h:m,fee}}

function audit(parentScore){
 let streams=0,prefixes=0,checks=0,relativeChecks=0,causalChecks=0,parentChecks=0,stationaryChecks=0,mutationChecks=0;
 const stats=modes.map(mode=>({mode,streams:0,prefixes:0,probes:0,reads:0,retroReads:0,recoveredR:0}));
 function add(B,build,z,c,opt,stationary){
  for(const [i,mode] of modes.entries()){
   const x=score(B,build,z,c,{...opt,mode}),v=x.v,t=stats[i];
   streams++;prefixes+=z.length;checks+=v.checks;relativeChecks+=v.relativeChecks;t.streams++;t.prefixes+=z.length;
   for(const k of ["probes","reads","retroReads","recoveredR"])t[k]+=v[k];
   if(mode==="irreversible"){
    const y=parentScore(B,build,z,c,{...opt,mode:"margin",numerator:0,denominator:16});
    for(const k of ["paid","forward","base","opt","buys","probes","reads","probeCost","firstBuy"]){assert(v[k]===y.v[k],"IX54 margin mismatch "+k);parentChecks++}
    assert(v.readCost===y.v.transferCost&&v.issuedWidth===y.v.width,"IX54 ledger mismatch");parentChecks+=2;
   }
   if(stationary&&(mode==="retro-all"||mode==="retro-same")){
    assert(v.firstBuy===v.exactFirstBuy&&v.probes<=1,"stationary exact timing and one probe");stationaryChecks+=2;
   }
   const n=Math.min(z.length,1+z.length%7);assert(JSON.stringify(run(build,observe(z.slice(0,n)),c,{...opt,mode}))===JSON.stringify(x.rows.slice(0,n)),"prefix causality");causalChecks++;
  }
 }
 const pairs=[[0,0],[8,0],[12,7],[7,12]];
 for(const B of [0,1,10,25,64])for(const w of [25,100])for(let n=0;n<4**4;n++){
  let j=n;const z=[];for(let i=0;i<4;i++){const id=j%4;j=Math.floor(j/4);z.push(event(pairs[id][0],pairs[id][1],[id],w,0,0))}
  add(B,[B,B],z,cfg,{M:{F:12,G:12,time:0},capacity:8,historyCapacity:8},false);
 }
 for(const B of [0,1,10,25,64,100])for(const w of [10,25,100])for(const [F,G] of pairs)for(const n of [1,4,16]){
  const z=Array.from({length:n},()=>event(F,G,[0],w,0,0));
  add(B,[B,B],z,cfg,{M:{F:0,G:0,time:0},capacity:32,historyCapacity:32},true);
 }
 let seed=5561207;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>8)%n};
 for(let j=0;j<384;j++){
  const B=rng(180),w=rng(76)+25,M={F:3,G:2,time:j%2},z=[],f=rng(60),g=rng(30);
  for(let i=0;i<24;i++){const x=[rng(9),rng(9)],F=f+3*x[0]+2*x[1]+M.time*i,G=g+x[0]+2*x[1]+M.time*i;z.push(event(F,G,x,w,rng(5),rng(3),["exact","half","none"][rng(3)]))}
  add(B,[Math.max(0,B-5),B+5],z,{...cfg,e:j%2?2:1,g:j%2?8:4},{M,capacity:rng(8),maxAge:rng(12),historyCapacity:rng(10),historyAge:rng(15),retroMultiplier:rng(4)},false);
 }
 const repeated=Array.from({length:3},()=>({...event(8,0,[0],100,0,0),box:[0,8,0,0]})),opts={M:{F:0,G:0,time:0},capacity:64,historyCapacity:64};
 const old=score(10,[10,10],repeated,cfg,{...opts,mode:"irreversible"}),fixed=score(10,[10,10],repeated,cfg,{...opts,mode:"retro-all"});
 assert(old.v.firstBuy===2&&fixed.v.firstBuy===1&&fixed.v.recoveredR===8,"delayed credit witness");mutationChecks++;
 // After a long period without offers, exact later evidence can erase live
 // width without erasing paid rent. The immutable bound is essential.
 const late=Array.from({length:17},(_,i)=>{const e={...event(8,0,[0],100,0,0),box:[0,8,0,0]};if(i<16)delete e.refine;return e});
 const h=score(10,[10,10],late,cfg,{...opts,mode:"retro-all"}),last=h.rows.at(-1);
 assert(h.v.firstBuy===16&&last.liveWidth===0&&h.v.paid===138&&3*h.v.paid>19*10,"live width counterexample");mutationChecks++;
 const dropped=score(10,[10,10],repeated,cfg,{...opts,mode:"retro-all",historyCapacity:0});
 assert(dropped.v.firstBuy===2&&dropped.v.recoveredR===0,"retention limit");mutationChecks++;
 const pick=x=>({paid:x.v.paid,buyBatch:x.v.firstBuy<0?null:x.v.firstBuy+1,probes:x.v.probes,retroReads:x.v.retroReads,recoveredR:x.v.recoveredR,liveWidth:x.v.liveWidth,issuedWidth:x.v.issuedWidth,missUpper:x.v.missUpper});
 return {schema:"ix55-retro-audit-v1",streams,prefixes,checks,relativeChecks,causalChecks,parentChecks,stationaryChecks,mutationChecks,stats,witnesses:{credit:{irreversible:pick(old),retro:pick(fixed),capacityZero:pick(dropped)},liveWidth:pick(h)}};
}

function arms(stress){
 const a=[];
 for(const width of [25,50])for(const fee of [0,1,5])for(const mode of modes)a.push({width,fee,mode,quality:"exact",historyCapacity:64,retroMultiplier:1,primary:fee===1});
 if(stress){
  for(const width of [25,50])for(const quality of ["half","none"])for(const mode of modes)a.push({width,fee:1,mode,quality,historyCapacity:64,retroMultiplier:1,primary:false});
  for(const width of [25,50])for(const historyCapacity of [4,16])for(const mode of ["retro-all","retro-4","retro-same"])a.push({width,fee:1,mode,quality:"exact",historyCapacity,retroMultiplier:1,primary:false});
  for(const width of [25,50])for(const retroMultiplier of [5,10])for(const mode of ["retro-all","retro-4"])a.push({width,fee:1,mode,quality:"exact",historyCapacity:64,retroMultiplier,primary:false});
 }
 return a;
}

function evalEpoch(B,M,z,a){
 const ev=z.map(({F,G,x})=>event(F,G,x,a.width,Math.ceil(F/100),Math.ceil(F*a.fee/1000),a.quality));
 return score(B,quote(B,B,a.width).slice(0,2),ev,cfg,{...a,M,capacity:64}).v;
}

function aggregates(as,rows){return as.map((a,i)=>({...a,...Object.fromEntries(fields.map(k=>[k,rows.reduce((s,x)=>s+x.results[i][k],0)]))}))}

function match(ag,old){let n=0;for(const a of ag.filter(x=>x.mode==="irreversible"&&x.quality==="exact")){
 const b=old.aggregates.find(x=>x.mode==="margin"&&x.quoteWidth===a.width&&x.fee===a.fee&&x.quality==="exact");assert(b,"parent arm missing");
 for(const k of ["paid","forward","base","opt","buys","probes","reads","probeCost"]){assert(a[k]===b[k],"parent aggregate drift "+k);n++}assert(a.readCost===b.transferCost&&a.issuedWidth===b.width,"parent aggregate ledger");n+=2;
 }return n}

function structural(cases,solve,kscore,old){
 const as=arms(true),rows=[];let epochs=0,batches=0;
 for(const s of cases){
  const src=solve(s,"rent",()=>0,true).model,eps=[];for(const e of src){if(e.reset)eps.push({B:e.B,z:[]});eps.at(-1).z.push(e)}batches+=src.length;epochs+=eps.length;
  const newEps=eps.map((ep,j)=>{
   const d=s.d,k=s.shape==="fixed_sparse"?d/16:d,n=s.B,maxL=s.shape==="fixed_sparse"?d/16:d,center=Math.max(1,Math.floor(maxL/2)),step=Math.max(1,Math.floor(maxL/16)),M={F:19*k*n,G:9*n,time:0};
   const z=ep.z.map((_,i)=>{const l=Math.min(maxL,Math.max(1,center+((i*5+j*3+s.id)%9-4)*step));return {F:n*(Math.min(3*k*l+d,kscore(d)+3*d)+d+16*Math.min(d,k*l)),G:n*(9*l+8),x:[l]}});return {B:ep.B,M,z};
  });
  const results=as.map(a=>{const v=Object.fromEntries(fields.map(k=>[k,0]));for(const ep of newEps){const x=evalEpoch(ep.B,ep.M,ep.z,a);for(const k of fields)v[k]+=x[k]}return v});rows.push({case:s,epochs:eps.length,batches:src.length,results});
 }
 const ag=aggregates(as,rows);return {schema:"ix55-structural-v1",cases:rows.length,batches,epochs,arms:as.length,parentMatches:match(ag,old),aggregates:ag,rows};
}

function latent(old){
 const as=arms(false),rows=[];let seed=530077;const rng=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed>>>8)%n};
 for(let root=0;root<32;root++){
  const M={F:4,G:2,time:0},B=1000+rng(4000),F=[200+rng(100)],G=[20+rng(20)];
  for(let i=1;i<32;i++){F.push(F.at(-1)+rng(5));G.push(G.at(-1)+rng(3))}
  const z=Array.from({length:64},(_,i)=>{const x=(i*7+root*3)%32;return {F:F[x],G:G[x],x:[x]}});
  const results=as.map(a=>{const v=evalEpoch(B,M,z,a);return Object.fromEntries(fields.map(k=>[k,v[k]]))});rows.push({root,B,results});
 }
 const ag=aggregates(as,rows);return {schema:"ix55-latent-v1",roots:rows.length,batches:rows.length*64,arms:as.length,parentMatches:match(ag,old),aggregates:ag,rows};
}
module.exports={run,score,audit,structural,latent};
if(require.main===module){const cmd=process.argv[2];if(cmd==="structural"){const {cases,solve}=require("../ix48_lifetime_admission/lifetime");const {kscore}=require("../ix48_lifetime_admission/kernel");console.log(JSON.stringify(structural(cases,solve,kscore,require("../ix54_credit_compression/structural.json"))))}else if(cmd==="latent")console.log(JSON.stringify(latent(require("../ix54_credit_compression/latent.json"))));else console.log(JSON.stringify(audit(require("../ix54_credit_compression/credit").score)))}
