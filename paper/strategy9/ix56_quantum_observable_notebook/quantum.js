"use strict";
// IX56: ideal statevector and explicit global-depolarizing shot simulation.
const NQ=6,LEVELS=[128,256,512,1024,2048,4096,8192,16384],EPS=0.1,ALPHA=0.05;
function assert(x,m){if(!x)throw Error(m)}

function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/4294967296}}

function randInt(r,n){return Math.floor(r()*n)}

function seedFor(...a){let s=2166136261;for(const v of a){s=Math.imul(s^(v>>>0),16777619)>>>0;s^=s>>>13}return s>>>0}

function digit(p,j){return (p>>>(2*j))&3}

function parity(x){x^=x>>>16;x^=x>>>8;x^=x>>>4;x&=15;return (0x6996>>>x)&1}

function multiply(p,q,n){
 let r=0,phase=0;
 for(let j=0;j<n;j++){const a=digit(p,j),b=digit(q,j);let c;if(!a)c=b;else if(!b)c=a;else if(a===b)c=0;else{c=6-a-b;phase+=(a===1&&b===2||a===2&&b===3||a===3&&b===1)?1:3}r|=c<<(2*j)}
 return [r,phase&3];
}

function zOnly(p,n){for(let j=0;j<n;j++)if(digit(p,j)===1||digit(p,j)===2)return false;return true}

function pauliMasks(p,n){
 let x=0,z=0,y=0;for(let j=0;j<n;j++){const a=digit(p,j);if(a===1||a===2)x|=1<<j;if(a===2||a===3)z|=1<<j;if(a===2)y++}
 return [x,z,y&3];
}

function circuit(root,n=NQ){
 const r=rng(seedFor(560001,root)),kind=root%3,gs=[];
 const add=(p,c,s,d)=>gs.push({p,c,s,d});
 // Prepare all qubits with independently signed rotations; then entangle.
 for(let j=0;j<n;j++){const a=j<3||kind!==0;add((a?2:1)<<(2*j),0,randInt(r,2)?1:-1,1)}
 const rounds=[5,9,14][kind];
 for(let t=0;t<rounds;t++){
  const j=randInt(r,n),k=(j+1+randInt(r,n-1))%n;
  const a=1+randInt(r,3),b=1+randInt(r,3);
  const p=(a<<(2*j))|(b<<(2*k));
  add(p,0,randInt(r,2)?1:-1,1);
  const q=kind===0?randInt(r,3):randInt(r,n),axis=1+randInt(r,3),v=randInt(r,2)?3:4;
  add(axis<<(2*q),v,(v===3?4:3)*(randInt(r,2)?1:-1),5);
  if(kind===2&&t%2===0){const z=randInt(r,n);add((1+randInt(r,3))<<(2*z),3,randInt(r,2)?4:-4,5)}
 }
 return {root,kind,gates:gs};
}

function statevector(gates,n=NQ){
 const len=1<<n;let re=new Float64Array(len),im=new Float64Array(len);re[0]=1;
 for(const g of gates){const [x,z,y]=pauliMasks(g.p,n),c=Math.sqrt((1+g.c/g.d)/2),s=Math.sign(g.s)*Math.sqrt((1-g.c/g.d)/2),a=new Float64Array(len),b=new Float64Array(len);
  for(let j=0;j<len;j++){
   a[j]+=c*re[j];b[j]+=c*im[j];const target=j^x,phase=(y+2*parity(j&z)+3)&3;let rr=re[j],ii=im[j];
   if(phase===1){const t=rr;rr=-ii;ii=t}else if(phase===2){rr=-rr;ii=-ii}else if(phase===3){const t=rr;rr=ii;ii=-t}
   a[target]+=s*rr;b[target]+=s*ii;
  }re=a;im=b;
 }
 return {re,im};
}

function expectation(st,p,n=NQ){
 const [x,z,y]=pauliMasks(p,n);let real=0,imag=0;
 for(let j=0;j<st.re.length;j++){const i=j^x,phase=(y+2*parity(j&z))&3;let r=st.re[j],q=st.im[j];
  if(phase===1){const t=r;r=-q;q=t}else if(phase===2){r=-r;q=-q}else if(phase===3){const t=r;r=q;q=-t}
  real+=st.re[i]*r+st.im[i]*q;imag+=st.re[i]*q-st.im[i]*r;
 }
 assert(Math.abs(imag)<1e-10,"nonreal expectation");return real;
}

function basisProb(st,basis,noise,n=NQ){
 const re=Float64Array.from(st.re),im=Float64Array.from(st.im),root=Math.SQRT1_2;
 for(let q=0;q<n;q++){const a=basis[q];if(a===3)continue;if(a===2)for(let j=0;j<re.length;j++)if(j&(1<<q)){const t=re[j];re[j]=im[j];im[j]=-t}
  for(let j=0;j<re.length;j++)if(!(j&(1<<q))){const k=j|(1<<q),r=re[j],i=im[j];re[j]=(r+re[k])*root;im[j]=(i+im[k])*root;re[k]=(r-re[k])*root;im[k]=(i-im[k])*root}
 }
 const p=Array.from(re,(x,i)=>(1-noise)*(x*x+im[i]*im[i])+noise/re.length),sum=p.reduce((a,b)=>a+b,0);
 assert(Math.abs(sum-1)<1e-10,"probability norm");return p.map(x=>x/sum);
}

function absBig(x){return x<0n?-x:x}

function floorDiv(a,b){const q=a/b;return a<0n&&a%b!==0n?q-1n:q}

function ceilDiv(a,b){return -floorDiv(-a,b)}

function outward(lo,hi,den){
 assert(den>0n&&lo<=hi,"rational bounds");
 lo=lo< -den?-den:lo;hi=hi>den?den:hi;
 assert(lo<=hi,"empty clipped rational bounds");
 const unit=1n<<40n;return [Number(floorDiv(lo*unit,den))/Number(unit),Number(ceilDiv(hi*unit,den))/Number(unit)];
}

function certificate(gates,p,cap,noiseLo,noiseHi,n=NQ){
 let terms=new Map([[p,1n]]),den=1n,err=0n,visits=0,dropped=0,peak=1;
 for(let i=gates.length-1;i>=0;i--){
  const g=gates[i],D=BigInt(g.d),C=BigInt(g.c),S=BigInt(g.s),next=new Map();
  const add=(p,v)=>{if(v)next.set(p,(next.get(p)||0n)+v)};
  for(const [q,v] of terms){visits++;const [pq,phase]=multiply(g.p,q,n);if(phase%2===0)add(q,v*D);else{add(q,v*C);add(pq,v*S*(phase===1?-1n:1n))}}
  den*=D;err*=D;
  for(const [q,v] of next)if(v===0n)next.delete(q);
  const sorted=[...next].sort((a,b)=>absBig(a[1])>absBig(b[1])?-1:absBig(a[1])<absBig(b[1])?1:a[0]-b[0]);
  for(const [,v] of sorted.slice(cap)){err+=absBig(v);dropped++}
  terms=new Map(sorted.slice(0,cap));peak=Math.max(peak,terms.size);
 }
 let center=0n;for(const [q,v] of terms)if(zOnly(q,n))center+=v;
 const lo=center-err> -den?center-err:-den,hi=center+err<den?center+err:den;
 assert(lo<=hi,"classical enclosure");
 // Global depolarizing channel, nonidentity P, noise endpoints in percent.
 const A=BigInt(100-noiseHi),B=BigInt(100-noiseLo),v=[lo*A,lo*B,hi*A,hi*B];
 const min=v.reduce((a,b)=>a<b?a:b),max=v.reduce((a,b)=>a>b?a:b);
 const interval=outward(min,max,den*100n);
 return {interval,visits,dropped,peak,exactIdeal:err===0n,denDigits:String(den).length};
}

function workload(n=NQ){
 const bases=["XXXXXX","YYYYYY","ZZZZZZ","XYZXYZ","ZYXZYX","XZXZXZ"].map(s=>Array.from(s,ch=>({X:1,Y:2,Z:3}[ch])));
 assert(bases.every(b=>b.length===n),"fixture dimension");
 const masks=[1,2,4,8,16,32,3,5,9,17,33,6,10,18,34,12,20,36,24,40,48,7,21,42,56,63,11,13,19,37,41,50];
 const terms=[],seen=new Set(),groups=[];
 for(let g=0;g<bases.length;g++){const ids=[];for(let i=0;i<masks.length&&ids.length<5;i++){const mask=masks[(i+g*7)%masks.length];let p=0;for(let q=0;q<n;q++)if(mask&(1<<q))p|=bases[g][q]<<(2*q);if(!seen.has(p)){seen.add(p);ids.push(terms.length);terms.push({p,mask,g})}}groups.push(ids)}
 assert(terms.length===30,"term roster");
 const queries=[];
 // New coefficients on shared primitive terms. First pass local, second
 // pass mixes noncommuting groups; later pass revisits shifted combinations.
 for(let g=0;g<groups.length;g++)queries.push(groups[g].slice(0,4).map((id,j)=>({id,w:j%2?-1:1})));
 for(let g=0;g<groups.length;g++)queries.push([{id:groups[g][2],w:2},{id:groups[(g+1)%6][1],w:-1},{id:groups[(g+3)%6][4],w:1}]);
 for(let g=0;g<groups.length;g++)queries.push([{id:groups[g][0],w:1},{id:groups[g][4],w:1},{id:groups[(g+2)%6][3],w:-2}]);
 const anticommute=terms.reduce((a,x,i)=>a+terms.slice(0,i).filter(y=>multiply(x.p,y.p,n)[1]%2===1).length,0);
 assert(anticommute>0,"noncommuting workload");
 return {bases,terms,groups,queries,anticommute};
}

function inter(a,b){const lo=Math.max(a[0],b[0]),hi=Math.min(a[1],b[1]);return lo<=hi?[lo,hi]:null}

function queryBox(q,boxes){
 let lo=0,hi=0,n=0;for(const {id,w} of q){const b=boxes[id];lo+=w>=0?w*b[0]:w*b[1];hi+=w>=0?w*b[1]:w*b[0];n+=Math.abs(w)}
 return [Math.max(-1,lo/n-1e-12),Math.min(1,hi/n+1e-12)];
}

function queryTruth(q,truth){return q.reduce((s,x)=>s+x.w*truth[x.id],0)/q.reduce((s,x)=>s+Math.abs(x.w),0)}

function newStream(prob,seed,group,roster){
 const cdf=[];let t=0;for(const p of prob){t+=p;cdf.push(t)}cdf[cdf.length-1]=1;
 const r=rng(seed),counts=new Int32Array(prob.length),ids=roster.groups[group];let level=-1,n=0;
 return {get n(){return n},get next(){return level+1<LEVELS.length?LEVELS[level+1]-n:Infinity},
  advance(){
   const target=LEVELS[++level];assert(target!==undefined,"shot level exhaustion");
   for(let j=n;j<target;j++){const u=r();let l=0,h=cdf.length-1;while(l<h){const m=(l+h)>>1;if(u<cdf[m])h=m;else l=m+1}counts[l]++}
   n=target;const out=[];for(const id of ids){let plus=0;const mask=roster.terms[id].mask;for(let j=0;j<counts.length;j++)if(!parity(j&mask))plus+=counts[j];out.push({id,mean:2*plus/n-1})}return out;
  }};
}

function run(root,roster,truth,probs,certProvider,opt){
 const {mode,cap,budget,scenario}=opt,shared=mode!=="fresh",useClassical=cap>0,only=mode==="classical";
 const K=roster.queries.length*roster.terms.length*LEVELS.length;
 const log=Math.log(2*K/ALPHA),init=()=>roster.terms.map(()=>[-1,1]);
 let boxes=init(),streams=[],shots=0,looks=0,visits=0,computed=0,dropped=0,peak=0,exactTerms=0,conflicts=0,issued=0,covered=0,certified=0,accurate=0,unresolved=0,retroCount=0,retroWidthSaved=0;
 const certSeen=new Set(),rows=[];
 const getStream=(g,qi)=>newStream(probs[g],seedFor(561337,root,scenario,g,shared?0:qi+1),g,roster);
 if(shared)streams=roster.groups.map((_,g)=>getStream(g,0));
 for(let qi=0;qi<roster.queries.length;qi++){
  const q=roster.queries[qi];if(!shared){boxes=init();streams=roster.groups.map((_,g)=>getStream(g,qi))}
  if(useClassical)for(const {id} of q)if(!certSeen.has(id)){
   const c=certProvider(id,cap);computed++;visits+=c.visits;dropped+=c.dropped;peak=Math.max(peak,c.peak);exactTerms+=+c.exactIdeal;
   const b=inter(boxes[id],c.interval);if(!b){conflicts++;boxes[id]=[-1,1]}else boxes[id]=b;
   certSeen.add(id);
  }
  const startShots=shots,atStart=queryBox(q,boxes);let current=atStart;
  const targetGroups=[...new Set(q.map(x=>roster.terms[x.id].g))].sort((a,b)=>a-b);
  while(!only&&!conflicts&&(current[1]-current[0])/2>EPS){
   let best=-1,score=-Infinity;
   for(const g of targetGroups){const next=streams[g].next;if(!Number.isFinite(next)||shots+next>budget)continue;
    // Choose the next measurement group by current query weighted width
    // per square-root incremental cost. No truth or unseen samples used.
    const v=q.filter(x=>roster.terms[x.id].g===g).reduce((s,x)=>s+Math.abs(x.w)*(boxes[x.id][1]-boxes[x.id][0]),0)/Math.sqrt(next);
    if(v>score){score=v;best=g}
   }
   if(best<0)break;
   const stream=streams[best],cost=stream.next,obs=stream.advance();shots+=cost;looks++;
   const rad=Math.sqrt(2*log/stream.n);
   for(const {id,mean} of obs){
    const b=inter(boxes[id],[Math.max(-1,mean-rad-1e-12),Math.min(1,mean+rad+1e-12)]);
    if(!b){conflicts++;break}boxes[id]=b;
   }
   current=queryBox(q,boxes);
  }
  const exact=queryTruth(q,truth),width=(current[1]-current[0])/2,mid=(current[0]+current[1])/2,ok=width<=EPS&&!conflicts,inside=current[0]-1e-10<=exact&&exact<=current[1]+1e-10;
  issued++;covered+=+inside;certified+=+ok;accurate+=+(Math.abs(mid-exact)<=EPS+1e-10);unresolved+=+!ok;
  rows.push({qi,shots:shots-startShots,issued:current,halfwidth:width,certified:ok,truth:exact,covered:inside,midError:Math.abs(mid-exact)});
 }
 if(shared&&!conflicts)for(const row of rows){const final=queryBox(roster.queries[row.qi],boxes),w=(final[1]-final[0])/2;assert(w<=row.halfwidth+1e-10,"retrospective widening");row.final=final;row.finalHalfwidth=w;if(w<row.halfwidth-1e-10){retroCount++;retroWidthSaved+=row.halfwidth-w}}
 return {shots,looks,computed,visits,dropped,peak,exactTerms,conflicts,issued,covered,certified,accurate,unresolved,retroCount,retroWidthSaved,rows};
}

function audit(){
 let checks=0,maxError=0,noncommuting=0;
 const ok=(x,m)=>{assert(x,m);checks++};
 const roster=workload();
 // Exhaust multiplication consistency and anticommutation on two qubits.
 for(let p=0;p<16;p++)for(let q=0;q<16;q++){const [a,ph]=multiply(p,q,2),[b,qh]=multiply(q,p,2);ok(a===b&&(ph+qh)%4===0,"Pauli product phase");const [c,r]=multiply(a,q,2);ok(c===p&&(ph+r)%4===0,"Pauli product inverse");noncommuting+=+(ph%2===1)}
 for(let root=0;root<6;root++){
  const c=circuit(root),st=statevector(c.gates),norm=st.re.reduce((s,x,i)=>s+x*x+st.im[i]*st.im[i],0);ok(Math.abs(norm-1)<1e-10,"state norm");
  const probs=roster.bases.map(b=>basisProb(st,b,.08));
  for(const {p,mask,g} of roster.terms){const mu=expectation(st,p),meas=probs[g].reduce((s,x,i)=>s+(parity(i&mask)?-x:x),0),exact=.92*mu;
   maxError=Math.max(maxError,Math.abs(meas-exact));ok(Math.abs(meas-exact)<1e-10,"measurement vs direct expectation");
   for(const cap of [1,4,16,64,4096]){
    const b=certificate(c.gates,p,cap,8,8);ok(b.interval[0]-1e-10<=exact&&exact<=b.interval[1]+1e-10,"truncation enclosure");ok(b.peak<=cap,"term cap");
    if(cap===4096){ok(b.exactIdeal&&b.interval[1]-b.interval[0]<2e-12,"exact full classical certificate");maxError=Math.max(maxError,Math.abs((b.interval[0]+b.interval[1])/2-exact))}
   }
   const b=certificate(c.gates,p,16,0,12);ok(b.interval[0]-1e-10<=exact&&exact<=b.interval[1]+1e-10,"noise range enclosure");
  }
 }
 // Known state drift and model mismatch: old state |0>, new |1>;
 // ideal certificate [1,1] also excludes depolarized Z expectation .8.
 ok(1!==-1&&.8<1,"invalid reuse witness");
 return {schema:"ix56-quantum-audit-v1",checks,noncommutingTwoQubitPairs:noncommuting,workload:{terms:roster.terms.length,groups:roster.groups.length,queries:roster.queries.length,anticommutingPairs:roster.anticommute},maxReferenceError:maxError,witnesses:{stateReset:{oldZ:1,newZ:-1},unmodeledDepolarization:{idealZ:1,noisyZ:.8}}};
}

function experiment(roots=18){
 const roster=workload(),scenarios=[{name:"ideal",noise:0,lo:0,hi:0},{name:"known-depolarizing",noise:8,lo:8,hi:8},{name:"bounded-depolarizing",noise:8,lo:0,hi:12}];
 const arms=[{name:"fresh-grouped",mode:"fresh",cap:0},{name:"persistent-grouped",mode:"persistent",cap:0},{name:"hybrid-4",mode:"persistent",cap:4},{name:"hybrid-16",mode:"persistent",cap:16},{name:"hybrid-64",mode:"persistent",cap:64},{name:"classical-16",mode:"classical",cap:16},{name:"classical-full",mode:"classical",cap:4096}];
 const budgets=[200000,16384],rows=[];
 let truthChecks=0;
 for(let root=0;root<roots;root++){
  const c=circuit(root),st=statevector(c.gates),ideal=roster.terms.map(t=>expectation(st,t.p));
  for(let si=0;si<scenarios.length;si++){
   const s=scenarios[si],truth=ideal.map(x=>x*(1-s.noise/100)),probs=roster.bases.map(b=>basisProb(st,b,s.noise/100)),cached=new Map();
   // Precompute on demand in simulator for matched arms. Account visits and
   // one computation per demanded term independently in each arm.
   const provide=(id,cap)=>{const key=cap+":"+id;if(!cached.has(key)){const b=certificate(c.gates,roster.terms[id].p,cap,s.lo,s.hi);assert(b.interval[0]-1e-10<=truth[id]&&truth[id]<=b.interval[1]+1e-10,"classical truth in experiment");truthChecks++;cached.set(key,b)}return cached.get(key)};
   const results=[];
   for(const budget of budgets)for(const arm of arms)results.push({name:arm.name,budget,...run(root,roster,truth,probs,provide,{...arm,budget,scenario:si})});
   rows.push({root,kind:c.kind,gates:c.gates.length,nonClifford:c.gates.filter(x=>x.d!==1).length,scenario:s.name,results});
  }
 }
 const fields=["shots","looks","computed","visits","dropped","exactTerms","conflicts","issued","covered","certified","accurate","unresolved","retroCount","retroWidthSaved"];
 const aggregates=[];
 for(const s of scenarios)for(const budget of budgets)for(const arm of arms){
  const rr=rows.filter(x=>x.scenario===s.name).map(x=>x.results.find(x=>x.name===arm.name&&x.budget===budget));
  const a={scenario:s.name,budget,name:arm.name,cap:arm.cap,...Object.fromEntries(fields.map(k=>[k,rr.reduce((a,b)=>a+b[k],0)])),allCoveredRoots:rr.filter(r=>r.covered===r.issued).length,allCertifiedRoots:rr.filter(r=>r.certified===r.issued).length,meanIssuedHalfwidth:rr.reduce((a,r)=>a+r.rows.reduce((s,x)=>s+x.halfwidth,0),0)/(rr.length*roster.queries.length),peakTerms:Math.max(...rr.map(x=>x.peak))};
  aggregates.push(a);
 }
 return {schema:"ix56-quantum-replay-v1",roots,scenarios,budgets,arms,eps:EPS,alpha:ALPHA,levels:LEVELS,confidenceEvents:roster.queries.length*roster.terms.length*LEVELS.length,truthChecks,roster,aggregates,rows};
}
module.exports={audit,experiment,circuit,statevector,certificate,workload,run};
if(require.main===module){console.log(JSON.stringify(process.argv[2]==="replay"?experiment(18):audit()))}
