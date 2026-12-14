"use strict";
// Permutation-conditioned bound for the literal isolated-plane Tag graph.
// Uses source-master values as the ideal controls; port cuts are charged.
function makeAudit(B,T,make,M,I,A,IA){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const bits=(x,w)=>Array.from({length:w},(_,i)=>Math.floor(x/2**i)%2);
 const swCount=n=>n*(2*Math.log2(n)-1)/2;
 const pow=(x,k)=>BigInt(x)**BigInt(k);
 const min=(a,b)=>a<b?a:b;
 function chooseSum(h,k){let b=1n,r=1n;for(let j=1;j<=Math.min(h,k);j++){b=b*BigInt(h-j+1)/BigInt(j);r+=b;}return r;}
 function odd(h){let z=1n;for(let i=0;i<h;i++)z*=BigInt(2*i+1);return z;}
 // Coefficients of product (2m+1+2X), truncated in degree.
 function signedPoly(h,k){
  k=Math.min(h,k);const a=Array(k+1).fill(0n);a[0]=1n;
  for(let m=0;m<h;m++)for(let j=Math.min(k,m+1);j>=0;j--)a[j]=a[j]*BigInt(2*m+1)+(j?2n*a[j-1]:0n);
  return a.reduce((a,b)=>a+b,0n);
 }
 function plane(h,arm,L,Q,V){
  // L label-source modules, Q end-checks, V lane swaps, all distinct.
  const d=Math.min(h,2*L+Q+2*V),a=Math.min(h,L+Q),b=Math.min(h,2*V);
  const fixed=pow(2,a);
  const relaxed=arm==="P"?pow(h,2*d)*fixed*chooseSum(h,b):pow(h,d)*fixed*signedPoly(h,b);
  const cap=pow(2,h)*pow(h,(arm==="P"?2:1)*h);
  return {d,a,b,bound:min(relaxed,cap),relaxed,cap};
 }
 // Routing candidates whose input tags agree with output positions outside
 // a set of at most b record positions. This universal bound includes
 // repeated/missing tags. A valid tag vector gets the tighter count.
 function permBound(n,b,valid){
  b=Math.min(n,b);let sum=1n,p=1n;
  for(let j=1;j<=b;j++){p*=BigInt(n-j+1)*(valid?1n:2n);sum+=p;}
  return min(sum,Array.from({length:n},(_,i)=>BigInt(i+1)).reduce((a,b)=>a*b,1n));
 }
 function classify(z,cuts){
  must(z.tagWidth!==null,"Tag only");
  const ext=new Set(z.g.ports),dirty=new Set(),masters=new Set();let terminal=0;
  const bySignal=new Map();
  for(const k of z.controlInterfaces){
   const sig=z.g.wmap[k],id=z.owners[k];
   if(!bySignal.has(sig))bySignal.set(sig,new Set());
   bySignal.get(sig).add(id);
  }
  for(const k of cuts){
   must(Number.isInteger(k)&&k>=0&&k<z.g.wmap.length&&!ext.has(k),"invalid cut");
   const id=z.owners[k],m=z.modules[id].meta;
   if(m.kind==="master"){
    const sig=z.b.frees[m.ctrl];must(z.g.wmap[k]===sig&&bySignal.has(sig),"master wire");
    masters.add(id);for(const q of bySignal.get(sig))dirty.add(q);
   }else if(m.kind==="terminal")terminal++;
   else dirty.add(id);
  }
  must(new Set(cuts).size===cuts.length,"duplicate cuts");
  const map=new Map();let payload=0,direct=0;
  for(const id of dirty){
   const m=z.modules[id].meta;
   if(m.kind==="direct"){direct++;continue;}
   if(m.plane===null&&m.kind==="lane"){payload++;continue;}
   must(typeof m.plane==="string","unexpected dirty module");
   if(!map.has(m.plane))map.set(m.plane,{L:0,Q:0,V:0});
   const a=map.get(m.plane);
   if(m.kind==="label")a.L++;else if(m.kind==="check")a.Q++;else if(m.kind==="lane")a.V++;else throw Error("unknown plane kind");
  }
  // The Tag terminal is a disjoint collection of unary pins and binary
  // equalities, each record incidence used once; no shared generator.
  const m=z.modules.find(x=>x.meta.kind==="terminal");
  must(m.b.g.every(x=>!x.gen&&(x.kind==="EQ2"||x.kind==="CONST0"||x.kind==="CONST1"))&&m.g.g.length===m.b.g.length&&m.b.d.every(x=>x===2),"terminal premise");
  return {map,masters:masters.size,payload,direct,terminal,b:Math.min(z.n,2*payload+terminal)};
 }
 function bound(z,cuts,t){
  const n=z.n,g=Math.log2(n),v=classify(z,cuts),valid=new Set(t).size===n;
  const missing=n-new Set(t).size;
  if(missing>v.b)return {bound:0n,route:0n,planeProduct:0n,...v};
  let product=1n;
  function visit(path,l){
   if(l===Math.log2(z.cut))return;
   const h=2**(l-1),arm=z.schedule[path.length],a=v.map.get(path)||{L:0,Q:0,V:0};
   product*=plane(h,arm,a.L,a.Q,a.V).bound;
   visit(path+"0",l-1);visit(path+"1",l-1);
  }
  visit("",g);
  const route=permBound(n,v.b,valid),directBits=v.direct*(z.cut/2)*(Math.log2(z.cut)-1);
  const result=pow(2,cuts.length+directBits)*route*product;
  return {bound:min(result,pow(2,z.b.frees.length+cuts.length)),route,planeProduct:product,directBits,...v};
 }
 // Independently enumerate all switch vectors for a specified input->output
 // permutation. Pair-graph cycles are independent of the coloring.
 function* routes(p){
  const n=p.length;if(n===2){yield [p[0]];return;}
  const h=n/2,inv=Array(n);p.forEach((v,i)=>inv[v]=i);
  const adj=Array.from({length:h},()=>[]);
  for(let q=0;q<h;q++){const i=inv[2*q]>>1,j=inv[2*q+1]>>1;adj[i].push(j);adj[j].push(i);}
  const comp=Array(h).fill(-1);let nc=0;
  for(let i=0;i<h;i++)if(comp[i]<0){const q=[i];comp[i]=nc;for(let k=0;k<q.length;k++)for(const j of adj[q[k]])if(comp[j]<0){comp[j]=nc;q.push(j);}nc++;}
  const base=make(p).a;
  for(let m=0;m<2**nc;m++){
   const a=base.map((x,i)=>x^((m>>comp[i])&1));
   const b=Array.from({length:h},(_,q)=>Number((inv[2*q]&1)!==a[inv[2*q]>>1]));
   const P=a.map((x,i)=>p[2*i+x]>>1),Q=a.map((x,i)=>p[2*i+1-x]>>1);
   for(const u of routes(P))for(const v of routes(Q))yield [...a,...u,...v,...b];
  }
 }
 function* perms(n){
  const a=Array.from({length:n},(_,i)=>i);
  function* rec(k){if(k===n){yield a.slice();return;}for(let i=k;i<n;i++){[a[i],a[k]]=[a[k],a[i]];yield*rec(k+1);[a[i],a[k]]=[a[k],a[i]];}}
  yield*rec(0);
 }
 // Independent ideal permutation from source master order.
 function ideal(n,m,items=Array.from({length:n},(_,i)=>i),o={i:0}){
  if(n===2){const a=m[o.i++];return a?[items[1],items[0]]:items.slice();}
  const h=n/2,a=m.slice(o.i,o.i+h);o.i+=h;
  const x=ideal(h,m,a.map((s,i)=>items[2*i+s]),o),y=ideal(h,m,a.map((s,i)=>items[2*i+1-s]),o);
  const b=m.slice(o.i,o.i+h);o.i+=h;
  const out=Array(n);for(let i=0;i<h;i++){out[2*i+b[i]]=x[i];out[2*i+1-b[i]]=y[i];}return out;
 }
 function physicalSum(z,input,cuts){
  // Complete source + cut-bit enumeration using the oriented evaluator.
  const grp=IA.groups(z);let raw=0,signed=0,assignments=0;
  for(let c=0;c<2**cuts.length;c++){
   const ev=IA.evaluator(z,input,cuts,bits(c,cuts.length),grp);
   for(let m=0;m<2**z.b.frees.length;m++){const w=ev.fixed(bits(m,z.b.frees.length));raw+=Math.abs(w);signed+=w;assignments++;}
  }
  return {raw,signed,assignments};
 }
 function preflight(){
  let routePerms=0,routeVectors=0,routeMax=0;
  // Exhaust all 64 four-wire switch settings vs the independently
  // generated routes. Also compare selected eight-wire routing fibers with the complete
  // 20-bit master domain, without label enumeration.
  const truth=new Map();
  for(let m=0;m<64;m++){const b=bits(m,6),out=ideal(4,b),p=Array(4);out.forEach((v,i)=>p[v]=i);const k=p.join(",");if(!truth.has(k))truth.set(k,new Set());truth.get(k).add(b.join("")); }
  for(const p of perms(4)){
   const r=[...routes(p)],set=new Set(r.map(a=>a.join("")));
   must(set.size===r.length&&set.size===truth.get(p.join(",")).size&&[...set].every(x=>truth.get(p.join(",")).has(x)),"route enumeration");
   routePerms++;routeVectors+=r.length;routeMax=Math.max(routeMax,r.length);
  }
  let n8Routes=0;for(const p of [[0,1,2,3,4,5,6,7],[2,5,4,7,6,1,0,3],[7,6,5,4,3,2,1,0]]){
   const r=[...routes(p)],seen=new Set();for(const m of r){const out=ideal(8,m);must(out.every((v,i)=>p[v]===i)&&m.length===20,"eight wire ideal");seen.add(m.join(""));}
   must(seen.size===r.length&&r.length<=256,"eight wire route ceiling");n8Routes+=r.length;
  }
  // Independently enumerate all eight-wire master vectors. The two
  // child routes are 6-bit permutations, precomputed by ideal().
  const targetPerms=[[0,1,2,3,4,5,6,7],[2,5,4,7,6,1,0,3],[7,6,5,4,3,2,1,0]];
  const targetKeys=targetPerms.map(p=>p.reduce((s,v,i)=>s+(i<<(3*v)),0));
  const expectedCounts=targetPerms.map(p=>[...routes(p)].length),counts=[0,0,0];
  const child=Array.from({length:64},(_,i)=>ideal(4,bits(i,6)));
  for(let m=0;m<2**20;m++){
   const a=m&15,P=child[(m>>4)&63],Q=child[(m>>10)&63],b=m>>16;
   let key=0;for(let q=0;q<4;q++){
    const u=P[q],v=Q[q],x=2*u+((a>>u)&1),y=2*v+1-((a>>v)&1),s=(b>>q)&1;
    key|=x<<(3*(2*q+s));key|=y<<(3*(2*q+1-s));
   }
   for(let j=0;j<3;j++)if(key===targetKeys[j])counts[j]++;
  }
  must(counts.every((x,i)=>x===expectedCounts[i]),"complete eight-wire master coverage");
  // Validate malformed-tag candidate bound for all 4^4 vectors,
  // every b=0..4 and all 24 ideal permutations.
  let malformedChecks=0;
  const p4=[...perms(4)];
  for(let q=0;q<256;q++){
   const t=Array.from({length:4},(_,i)=>(q>>(2*i))&3),valid=new Set(t).size===4;
   const hist=Array(5).fill(0);
   for(const p of p4){let bad=0;for(let i=0;i<4;i++)bad+=Number(t[i]!==p[i]);hist[bad]++;}
   let sum=0;for(let b=0;b<=4;b++){sum+=hist[b];must(BigInt(sum)<=permBound(4,b,valid),"candidate permutation count");if(4-new Set(t).size>b)must(sum===0,"missing tag rejection");malformedChecks++;}
  }
  // All single cuts on actual Tag graphs, with nontrivial valid tags;
  // targeted malformed inputs, two-cut, and direct-checker controls.
  let physicalCases=0,assignments=0,zero=0,tighter=0;const categories={},rows=[];
  function check(z,t,cuts,name){
   const x=Array.from({length:z.n},(_,i)=>i&1),y=t.map(i=>x[i]),input=M.tagInput(Math.log2(z.n),1,x,t,y);
   const a=physicalSum(z,input,cuts),q=bound(z,cuts,t),old=I.damage(z,cuts).best;
   must(BigInt(a.raw)<=q.bound,"physical cut bound "+name+" "+cuts+" "+a.raw+" "+q.bound);
   must(BigInt(a.raw)<=pow(2,old),"old bound");
   physicalCases++;assignments+=a.assignments;zero+=Number(a.raw===0);tighter+=Number(q.bound<pow(2,old));
   const key=name+":"+cuts.map(k=>{const m=z.modules[z.owners[k]].meta;return z.controlInterfaceSet.has(k)?"port-"+m.kind:m.kind+(m.kind==="lane"?(m.plane===null?"-payload":"-plane"):"");}).sort().join("+");
   categories[key]=(categories[key]||0)+1;
   return {raw:a.raw,ledger:String(q.bound),oldBits:old,masters:q.masters,b:q.b};
  }
  for(const arm of ["P","S"]){
   const z=I.build(4,3,2,2,arm,"xor",1),t=[2,0,3,1],ext=new Set(z.g.ports),by=new Map();
   check(z,t,[],arm);
   for(let k=0;k<z.g.wmap.length;k++)if(!ext.has(k)){
    check(z,t,[k],arm);
    const m=z.modules[z.owners[k]].meta,key=(z.controlInterfaceSet.has(k)?"port-":"")+m.kind+":"+(m.plane===null?"payload":"plane");
    if(!by.has(key))by.set(key,k);
   }
   const ks=[...by.values()];
   for(const k of ks){check(z,[0,0,2,3],[k],arm+"-duplicate");check(z,[0,0,0,0],[k],arm+"-all-same");}
   for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++)check(z,t,[ks[i],ks[j]],arm+"-pair");
   rows.push({arm,internal:z.g.wmap.length-z.g.ports.length,representativeTypes:ks.length});
  }
  const direct=I.build(4,3,2,4,"","xor",1),seen=new Set();
  for(let k=0;k<direct.g.wmap.length;k++){
   if(direct.g.ports.includes(k))continue;
   const m=direct.modules[direct.owners[k]].meta;
   if(m.kind!=="direct")continue;
   const key=String(direct.controlInterfaceSet.has(k));if(seen.has(key))continue;seen.add(key);
   check(direct,[3,1,0,2],[k],"direct");
  }
  // Complete eight-wire certificate-only mass over every routing
  // master vector of a fixed demanded permutation. No other master
  // vectors can pass the intact payload Tag tests. SS avoids the 2^16
  // per-plane P-root enumeration at this scale.
  const eight=[];
  for(const schedule of ["SS","SP"]){
   const z=I.build(8,4,3,2,schedule,"xor",1),grp=IA.groups(z),t=[2,5,4,7,6,1,0,3],x=bits(85,8),input=M.tagInput(3,1,x,t,t.map(i=>x[i])),r=[...routes(t)];
   const ks=[];for(const type of ["label","lane","check"]){
    const k=z.owners.findIndex((id,k)=>!z.g.ports.includes(k)&&!z.controlInterfaceSet.has(k)&&z.modules[id].meta.plane===""&&z.modules[id].meta.kind===type);
    must(k>=0,"root cut type");ks.push(k);
   }
   for(const cuts of [[],...ks.map(k=>[k]),ks.slice(0,2)]){
    let raw=0n,net=0n,conditionalCases=0;
    for(let c=0;c<2**cuts.length;c++){
     const ev=IA.evaluator(z,input,cuts,bits(c,cuts.length),grp);
     for(const m of r){const v=ev.conditional(m);raw+=BigInt(v.absolute);net+=BigInt(v.signed);conditionalCases++;}
    }
    const q=bound(z,cuts,t);must(raw<=q.bound,"eight wire summed routes");
    if(!cuts.length)must(net===1n,"eight wire intact");
    eight.push({schedule,cuts,routes:r.length,conditionalCases,raw:String(raw),signed:String(net),bound:String(q.bound)});
   }
  }
  // Exact integer budget comparison (no floating point rounding).
  const n=16384,g=14,w=16,R=n*w,h=n/2,S=swCount(n);
  function capacity(base,exponent,budget){
   let lo=0,hi=budget+1;const cap=pow(2,budget);
   while(lo+1<hi){const m=(lo+hi)>>1;if(pow(base,exponent*m)<=cap)lo=m;else hi=m;}return lo;
  }
  const old=Math.floor((R-S)/(4*(g-1)));
  // Only private certificate faults; no master/payload/direct/terminal.
  const general=capacity(BigInt(h)*BigInt(h)*BigInt(h+1),2,R);
  const assertionOnly=capacity(2n*pow(h,4),1,R);
  must(general>old&&assertionOnly>general,"capacity improvement");
  return {status:"ROUTED_FIBER_BOUND_PASS",routePerms,routeVectors,routeMax,n8Routes,eightMasterDomain:2**20,eightMasterCounts:counts,malformedChecks,physicalCases,assignments,zero,tighter,categories,rows,eight,
   budget:{n,g,w,R,S,old,general,assertionOnly,scope:"All-P fixed boundary, private certificate cuts only, cap C+R; old arbitrary-cut sufficient capacity. New general uses h^(4C)(h+1)^(2C); assertion-only uses (2h^4)^C."}};
 }
 return {plane,permBound,classify,bound,routes,preflight};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeAudit};
if(typeof require!=="undefined"&&require.main===module){
 const {Builder:B,TABLE:T}=require("./phase_builder.js"),{make}=require("./preflight.js"),N=require("./telescoping_normalizer.js").makeStudy(B,make),C0=require("./mixed_level_core.js").makeStudy(B,make),route=require("./ram_sort_fragment.js").makeStudy(B,make).routeInto,F=require("./full_signed_ram.js").makeStudy(B,T,make,route,N),G=require("./grouped_sorter.js").makeStudy(B,T,make,N,route,F),M=require("./mixed_level_tag.js").makeStudy(B,T,make,C0,G,N),A=require("./cut_precision_audit.js").makeAudit(B,T,route,F),C=require("./isolated_plane_core.js").makeStudy(B,make),J=require("./isolated_plane_glue.js").makeGlue(A),I=require("./isolated_plane.js").makeStudy(B,T,make,M,C,J,A),IA=require("./isolated_plane_audit.js").makeAudit(B,T,make,M,I,A);
 console.log(JSON.stringify(makeAudit(B,T,make,M,I,A,IA).preflight(),null,2));
}
