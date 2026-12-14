"use strict";
// Isolated certificate planes. A shared switch bit has a separate port
// for each consuming lane; no local copy tree spans multiple planes.
// All switch sources precede all independent label sources.
function makeStudy(B,TABLE,make,M,core,glue,A){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const bits=(x,w)=>Array.from({length:w},(_,i)=>Math.floor(x/2**i)%2);
 const ports=(b,a)=>a.forEach(x=>b.port(x));
 const swCount=n=>n*(2*Math.log2(n)-1)/2;
 const memo=new Map();
 function cached(k,f){if(!memo.has(k))memo.set(k,f());return memo.get(k);}
 function tree(n,path="",next={i:0}){
   if(n===2)return {n,path,base:next.i++};
   const h=n/2,a=Array.from({length:h},()=>next.i++),top=tree(h,path+"0",next),bot=tree(h,path+"1",next),b=Array.from({length:h},()=>next.i++);
   return {n,path,a,top,bot,b};
 }
 function controls(t){return t.base!==undefined?[t.base]:[...t.a,...controls(t.top),...controls(t.bot),...t.b];}
 function pinP(b,s,r,d,p){
   let ok=b.con(1);
   for(let i=0;i<r.length;i++)ok=(p>>i&1)?b.op("OR_NOT_B",ok,r[i]):b.anb(ok,r[i]);
   b.pin(ok,1);const root=b.eqConst(r,p);b.eq(root,b.eqConst(d,0));b.nand(root,s);
 }
 function endP(b,a,d,w){
   const r=a.slice(0,w),q=a.slice(w),u=d.slice(0,w),e=d.slice(w);
   for(let i=0;i<w;i++)b.eq(r[i],u[i]);
   b.pin(b.or(b.eqConst(e,0),b.wordEq(e,b.inc(q))),1);
 }
 function initLabel(b,s,w,p,arm){
   const r=b.freeWord(w);
   if(arm==="P"){const d=b.freeWord(w);pinP(b,s,r,d,p);return [...r,...d];}
   core.bound(b,s,r,p,"tel",r[0]);b.emit("SIGN_BIT",[r[0]]);return r;
 }
 function endLabel(b,a,d,w,arm){
   if(arm==="P")endP(b,a,d,w);else a.forEach((x,i)=>b.eq(x,d[i]));
 }
 // Control-only direct checker. Construct the prior canonical direct
 // checker on a dummy word, supplying each switch as an open input.
 // Pruning removes all dummy data motion but keeps every predicate.
 function directModule(n,mode){
   const b=new B(),a=b.openWord(swCount(n));let i=0;
   b.free=()=>{must(i<a.length,"direct control count");return a[i++];};
   const dummy=Array.from({length:n},()=>[b.con(0)]);
   core.directInner(b,dummy,1,Math.log2(n),0,[],mode);
   must(i===a.length&&b.frees.length===0,"direct controls only");
   return core.prune(b,[]).b;
 }
 function build(n,W,K,cut,schedule,mode,tagWidth=null){
   const k=Math.log2(n),j=Math.log2(cut);must(Number.isInteger(k)&&Number.isInteger(j)&&schedule.length===k-j,"schema");
   const T=tree(n),S=swCount(n),modules=Array(S).fill(null),pending=Array.from({length:S},()=>[]),links=[],external=[],used=new Set();
   function ext(){const z={external:external.length};external.push(null);return z;}
   const ctrl=id=>({ctrl:id});
   function consume(t,dst){
     if(t.external!==undefined){must(external[t.external]===null,"external reused");external[t.external]=dst;}
     else if(t.ctrl!==undefined)pending[t.ctrl].push(dst);
     else {const key=t.id+":"+t.port;must(!used.has(key),"interface reused");used.add(key);links.push([t,dst]);}
   }
   function block(inputs,fn,meta,existing=null){
     const b=existing||new B(),a=existing?b.inputs:inputs.map(()=>b.open()),out=fn?fn(b,a):[],flat=out.flat(),id=modules.length;
     must(a.length===inputs.length,"block input width");ports(b,flat);
     modules.push({id,b,g:b.graph(),meta,ni:a.length,no:flat.length});
     inputs.forEach((t,i)=>consume(t,{id,port:i}));
     let z=0;return out.map(a=>a.map(()=>({id,port:inputs.length+z++})));
   }
   // One independent lane per plane. Its swap receives a single
   // control port; all label bits are generated from that local value.
   function lane(t,x,plane,phase){
     const W=x[0].length;
     if(t.base!==undefined)return block([ctrl(t.base),...x.flat()],(b,a)=>{
       const s=a[0],p=a.slice(1,W+1),q=a.slice(W+1);
       if(phase)b.emit("PHASE3",[s,p[0],q[0]]);
       return b.swap(s,p,q,mode);
     },{kind:"lane",plane,where:t.path,size:2});
     const h=t.n/2,u=[],v=[];let prev=[];
     for(let i=0;i<h;i++){
       const z=block([ctrl(t.a[i]),...x[2*i],...x[2*i+1],...prev],(b,a)=>{
         const s=a[0],p=a.slice(1,1+W),q=a.slice(1+W,1+2*W),[l,r]=b.swap(s,p,q,mode);
         return [l,r,core.phaseStep(b,s,p,q,l,r,phase?[0]:[],a.slice(1+2*W),i,h,true)];
       },{kind:"lane",plane,where:t.path,size:t.n,side:"in",pair:i});
       u.push(z[0]);v.push(z[1]);prev=z[2];
     }
     must(prev.length===0,"prefix input");
     const U=lane(t.top,u,plane,phase),V=lane(t.bot,v,plane,phase),out=[];prev=[];
     for(let i=0;i<h;i++){
       const z=block([ctrl(t.b[i]),...U[i],...V[i],...prev],(b,a)=>{
         const s=a[0],p=a.slice(1,1+W),q=a.slice(1+W,1+2*W),[l,r]=b.swap(s,p,q,mode);
         return [l,r,core.phaseStep(b,s,p,q,l,r,phase?[0]:[],a.slice(1+2*W),i,h,false)];
       },{kind:"lane",plane,where:t.path,size:t.n,side:"out",pair:i});
       out.push(z[0],z[1]);prev=z[2];
     }
     must(prev.length===0,"prefix output");return out;
   }
   const target=tagWidth===null?[]:Array.from({length:n*tagWidth},()=>ext());
   const x=Array.from({length:n},()=>Array.from({length:W},()=>ext())),y=lane(T,x,null,false);
   block([...y.flat(),...target],(b,a)=>{
     const q=Array.from({length:n},(_,i)=>a.slice(i*W,(i+1)*W));
     if(tagWidth===null){for(let i=1;i<n;i++)b.pin(b.gt(q[i].slice(0,K),q[i-1].slice(0,K)),1);}
     else for(let i=0;i<n;i++){q[i].slice(0,K).forEach((v,j)=>b.pin(v,bits(i,K)[j]));q[i].slice(K).forEach((v,j)=>b.eq(v,a[n*W+i*tagWidth+j]));}
     return [];
   },{kind:"terminal"});
   function planes(t,s){
     if(!s.length){
       if(t.n>2)block(controls(t).map(ctrl),null,{kind:"direct",where:t.path,size:t.n},directModule(t.n,mode));
       return;
     }
     const arm=s[0],h=t.n/2,w=Math.log2(h),u=[],v=[];
     for(let p=0;p<h;p++){
       const z=block([ctrl(t.a[p])],(b,a)=>{const r=initLabel(b,a[0],w,p,arm);return [r,r.slice()];},
         {kind:"label",plane:t.path,arm,p,size:t.n});
       u.push(z[0]);v.push(z[1]);
     }
     const U=lane(t.top,u,t.path,arm==="S"),V=lane(t.bot,v,t.path,arm==="S");
     for(let q=0;q<h;q++)block([...U[q],...V[q]],(b,a)=>{const P=U[q].length;endLabel(b,a.slice(0,P),a.slice(P),w,arm);return [];},
       {kind:"check",plane:t.path,arm,q,size:t.n});
     planes(t.top,s.slice(1));planes(t.bot,s.slice(1));
   }
   planes(T,schedule);
   for(let i=0;i<S;i++){
     const b=new B(),s=b.free(),a=pending[i];must(a.length>=1,"control used");
     ports(b,a.map(()=>s));
     modules[i]={id:i,b,g:b.graph(),meta:{kind:"master",ctrl:i},ni:0,no:a.length};
     a.forEach((d,j)=>links.push([{id:i,port:j},d]));
   }
   must(external.every(x=>x!==null)&&links.length===modules.reduce((z,x)=>z+x.no,0),"all interfaces consumed");
   const z=glue(modules,links,external,n,W,cut,schedule);z.tree=T;z.K=K;z.tagWidth=tagWidth;return z;
 }
 // Every physical wire belongs to one receiving/local module. Master
 // cuts may change control values at many ports, but all such values
 // depend only on original switches and downstream cut bits.
 function damage(z,cuts){
   const ids=[...new Set(cuts.filter(x=>!z.controlInterfaceSet.has(x)).map(x=>z.owners[x]))],d=new Map(),g=Math.log2(z.n);
   let benign=0;
   for(const id of ids){
     const a=z.modules[id].meta;
     if(a.plane===null||a.plane===undefined){benign++;continue;}
     // A label source owns the input predicate and both copies at
     // that vertex. Deleting its two incident cycle edges covers
     // BOTH potentially corrupted outgoing packets; do not double count.
     const k=a.kind==="label"?2:a.kind==="lane"?2:a.kind==="check"?1:0;
     if(k)d.set(a.plane,(d.get(a.plane)||0)+k);
   }
   let extra=0;const rows=[];
   for(const [plane,v] of d){const l=g-plane.length,w=l-1,h=2**w,arm=z.schedule[plane.length],e=Math.min(h,v),b=(arm==="P"?2:1)*w*e;
     extra+=b;rows.push({plane,l,arm,removed:e,bits:b});}
   const S=swCount(z.n),raw=z.b.frees.length+cuts.length,uniform=S+cuts.length+M.massBound(z.n,z.cut,z.schedule)+4*(g-1)*cuts.length,
     structured=S+cuts.length+M.massBound(z.n,z.cut,z.schedule)+extra;
   must(structured<=uniform,"uniform damage");
   return {dirty_modules:ids.length,benign,coherent_control_port_cuts:cuts.filter(x=>z.controlInterfaceSet.has(x)).length,damage_bits:extra,rows,raw,structured,uniform,best:Math.min(raw,structured)};
 }
 // Convert prior interleaved witness to master-first/plane-preorder.
 function reencode(n,cut,s,v){
   let i=0;const sw=[],labels=new Map();
   function read(n,path,s){
     if(!s.length){sw.push(...v.slice(i,i+swCount(n)));i+=swCount(n);return;}
     const h=n/2,w=Math.log2(h),q=(s[0]==="P"?2:1)*w,lab=[];
     for(let p=0;p<h;p++){sw.push(v[i++]);lab.push(...v.slice(i,i+q));i+=q;}labels.set(path,lab);
     read(h,path+"0",s.slice(1));read(h,path+"1",s.slice(1));sw.push(...v.slice(i,i+h));i+=h;
   }
   read(n,"",s);must(i===v.length&&sw.length===swCount(n),"witness conversion");return [...sw,...[...labels.values()].flat()];
 }
 function gateCost(fn){const b=new B();fn(b);return b.count();}
 function laneSwap(W,h,pos,phase,mode,input){
   const b=new B(),s=b.open(),x=b.openWord(W),y=b.openWord(W),prev=phase&&pos>0?[b.open()]:[],[a,c]=b.swap(s,x,y,mode);
   const next=core.phaseStep(b,s,x,y,a,c,phase?[0]:[],prev,pos,h,input);
   ports(b,a);ports(b,c);ports(b,next);return b.count();
 }
 function laneCost(n,W,phase,mode){
   return cached(["lane",n,W,phase,mode].join(),()=>{
     const base=gateCost(b=>{const s=b.open(),x=b.openWord(W),y=b.openWord(W);if(phase)b.emit("PHASE3",[s,x[0],y[0]]);ports(b,b.swap(s,x,y,mode).flat());});
     if(n===2)return base;
     let z=n/2*base;
     for(let m=n;m>2;m/=2){const h=m/2;
       for(const f of [true,false])z+=n/m*(laneSwap(W,h,0,phase,mode,f)+laneSwap(W,h,h-1,phase,mode,f)+(h-2)*laneSwap(W,h,1,phase,mode,f));}
     return z;
   });
 }
 function choose(n,k){let v=1;for(let i=1;i<=k;i++)v=v*(n-i+1)/i;return Math.round(v);}
 function initCost(w,arm,p){const b=new B(),s=b.open(),r=initLabel(b,s,w,p,arm);ports(b,r);ports(b,r);return b.count();}
 function nodeCost(l,arm,mode){
   return cached(["node",l,arm,mode].join(),()=>{
     const w=l-1,h=2**w,q=(arm==="P"?2:1)*w;let init=0;
     for(let lo=0;lo<2;lo++)for(let j=0;j<w;j++)init+=choose(w-1,j)*initCost(w,arm,lo+2*(2**j-1));
     const end=h*gateCost(b=>endLabel(b,b.openWord(q),b.openWord(q),w,arm));
     return {gates:init+end+2*laneCost(h,q,arm==="S",mode),uses:h+2*swCount(h),free:h*q};
   });
 }
 function model(n,W,K,cut,schedule,mode="xor",tagWidth=null){
   const g=Math.log2(n),j=Math.log2(cut),S=swCount(n);let gates=laneCost(n,W,false,mode),uses=S,free=S,levels=[];
   for(let l=g;l>j;l--){const a=nodeCost(l,schedule[g-l],mode),nodes=n/2**l;gates+=nodes*a.gates;uses+=nodes*a.uses;free+=nodes*a.free;levels.push({l,arm:schedule[g-l],gates:nodes*a.gates,control_ports:nodes*a.uses});}
   const direct=cut===2?0:n/cut*cached(["direct",cut,mode].join(),()=>directModule(cut,mode).count());
   if(cut>2)uses+=n/cut*swCount(cut);
   // ONE source with t exposed copies uses exactly t physical factors.
   const source=uses,terminal=tagWidth===null?cached(["terminal",n,W,K].join(),()=>gateCost(b=>{const a=Array.from({length:n},()=>b.openWord(W));for(let i=1;i<n;i++)b.pin(b.gt(a[i].slice(0,K),a[i-1].slice(0,K)),1);})):n*W;
   return {total:gates+source+direct+terminal,routing:gates,master:source,direct,terminal,free,levels,cut,schedule};
 }
 function evalClosed(z,input,w){return B.prototype.evaluate.call(z.b,input,w,z.g);}
 function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
 let seed=0x24d6bc79;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>8;}
 function perm(n){const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=rng()%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
 function preflight(ledger,old){
   let graphChecks=0,positive=0,negative=0,exactTerms=0,exhaustive4=0,cutCases=0;const graphs=[],fibers=[],cuts=[],classChecks=[];
   for(const arm of ["P","S"])for(let w=1;w<=6;w++){
     const h=2**w;let a=0,b=0;for(let p=0;p<h;p++)a+=initCost(w,arm,p);
     for(let lo=0;lo<2;lo++)for(let j=0;j<w;j++)b+=choose(w-1,j)*initCost(w,arm,lo+2*(2**j-1));
     must(a===b,"class cost");classChecks.push({arm,w,cost:a});
   }
   for(const mode of ["xor","mux"])for(const n of [2,4,8,16,32])for(const cut of [2,4,8,16].filter(x=>x<=n)){
     const k=Math.log2(n),l=k-Math.log2(cut),schedules=[...new Set(["P".repeat(l),"S".repeat(l),Array.from({length:l},(_,i)=>i%2?"S":"P").join("")])];
     for(const s of schedules){
       const W=k+2,z=build(n,W,k,cut,s,mode),v=model(n,W,k,cut,s,mode);
       must(z.g.g.length===v.total&&z.b.frees.length===v.free,"physical ledger "+JSON.stringify({n,W,cut,s,mode,actual:z.g.g.length,v}));
       graphChecks++;
       for(let t=0;t<3;t++){
         const p=perm(n),x=p.map(v=>v+2**k*(rng()%4)),w=M.witness(p,make(p),s),v=reencode(n,cut,s,w.v);
         must(v.length===z.b.frees.length&&evalClosed(z,x.flatMap(a=>bits(a,W)),v)===1,"canonical route");positive++;
         const y=x.slice();y[1]=y[0];must(evalClosed(z,y.flatMap(a=>bits(a,W)),v)===0,"duplicate");negative++;
       }
       graphs.push({n,W,cut,s,mode,gates:v.total,master:v.master,direct:v.direct,free:v.free,modules:z.modules.length,wires:z.g.wmap.length});
     }
   }
   for(const s of ["P","S"]){
     const z=build(4,2,2,2,s,"xor");
     for(const p of perms(4)){
       let net=0,raw=0;const input=p.flatMap(x=>bits(x,2));for(let i=0;i<2**z.b.frees.length;i++){const v=evalClosed(z,input,i);net+=v;raw+=Math.abs(v);exhaustive4++;}
       must(net===1&&BigInt(raw)<=M.mass(4,2,s),"exhaustive 4");
     }
     const ext=new Set(z.g.ports),iw=Array.from({length:z.g.wmap.length},(_,i)=>i).filter(x=>!ext.has(x));
     // Exhaust every single physical cut at identity; this includes
     // every master-copy branch, local label/phase edge and port.
     for(const c of iw){
       const u=damage(z,[c]),v=A.orientedSum(z.b,z.g,z.oriented,[0,1,2,3].flatMap(x=>bits(x,2)),[c]);
       must(v.absolute<=2**u.best,"single cut");
       cuts.push({n:4,s,c,owner:z.modules[z.owners[c]].meta.kind,absolute:v.absolute,...u});cutCases++;
     }
   }
   for(const s of ["PP","PS","SP","SS"]){
     const z=build(8,4,3,2,s,"xor");let terms=0,negative=0,max=0;
     for(let t=0;t<48;t++){
       const p=t===0?Array.from({length:8},(_,i)=>i):perm(8),x=p.map(a=>a+8*(rng()&1)).flatMap(a=>bits(a,4));let sum=0,abs=0;
       for(const q of M.support(p,s)){const v=evalClosed(z,x,reencode(8,2,s,q.v));must(v===q.w,"mixed support");sum+=v;abs+=Math.abs(v);terms++;if(v<0)negative++;}
       must(sum===1&&BigInt(abs)<=M.mass(8,2,s),"fiber");if(!t)must(BigInt(abs)===M.mass(8,2,s),"identity");max=Math.max(max,abs);
     }exactTerms+=terms;fibers.push({s,cases:48,terms,negative,max});
   }
   // An eight-wire P graph has too many sources for full cut enumeration.
   // Use actual fixed-switch/cut propagation on selected complete source
   // vectors? The exact full cut tests above are sufficient for the
   // independent physical evaluator; structural larger cases below.
   const tagGraphs=[];
   for(const g of [2,3,4,5,6])for(const s of [...new Set(["P".repeat(g-1),"S".repeat(g-1),Array.from({length:g-1},(_,i)=>i%2?"P":"S").join("")])]){
     const n=2**g,w=g+2,z=build(n,g+w,g,2,s,"xor",w),v=model(n,g+w,g,2,s,"xor",w);
     must(z.g.g.length===v.total&&z.b.frees.length===v.free,"Tag ledger");graphChecks++;
     const t=perm(n),x=Array.from({length:n},()=>rng()%2**w),y=t.map(i=>x[i]),v0=reencode(n,2,s,M.witness(t,make(t),s).v),input=M.tagInput(g,w,x,t,y);
     must(evalClosed(z,input,v0)===1,"Tag accepted");positive++;
     y[0]^=1;must(evalClosed(z,M.tagInput(g,w,x,t,y),v0)===0,"Tag payload");negative++;
     const hits=Array(z.g.wmap.length).fill(0);for(let i=0;i<hits.length;i++){if(z.g.ports.includes(i))continue;hits[i]=damage(z,[i]).damage_bits;}
     tagGraphs.push({g,w,s,gates:v.total,free:v.free,master:v.master,modules:z.modules.length,max_single_cut_damage_bits:hits.reduce((a,b)=>Math.max(a,b),0),uniform:4*(g-1)});
   }
   const rows=[];
   for(const r of old.tag_models){
     const {g,n,w,R}=r,W=g+w,candidates=[r.all_P,r.all_signed,...r.by_mass.map(x=>x.best)];
     const arms=candidates.map(x=>{const z=model(n,W,g,x.cut,x.schedule,"xor",w);
       return {cut:x.cut,schedule:x.schedule,old:x.gates,isolated:z.total,free:z.free,master:z.master,direct:z.direct,raw_mass_upper_bits:x.raw_mass_upper_bits,uniform_damage_per_cut:4*(g-1)};});
     rows.push({g,n,w,R,bitonic:r.bitonic,odd_even:r.odd_even,arms});
   }
   return {status:"ISOLATED_PLANE_PASS",graphChecks,positive,negative,exhaustive4,cutCases,classChecks,graphs,fibers,exactTerms,tagGraphs,cuts,rows,
     scope:"Independent per-node certificate planes and master-only control fanout. Arbitrary cuts in specified physical topology. Exhaustive single cuts n=4, larger graphs structural and fixed-support tests. Large counts are composed gate models; no geometric placement claim."};
 }
 return {preflight,build,model,damage,reencode,directModule,evalClosed};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeStudy};
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder:B,TABLE:T}=require("./phase_builder.js"),{make}=require("./preflight.js"),N=require("./telescoping_normalizer.js").makeStudy(B,make),core0=require("./mixed_level_core.js").makeStudy(B,make),route=require("./ram_sort_fragment.js").makeStudy(B,make).routeInto,F=require("./full_signed_ram.js").makeStudy(B,T,make,route,N),G=require("./grouped_sorter.js").makeStudy(B,T,make,N,route,F),M=require("./mixed_level_tag.js").makeStudy(B,T,make,core0,G,N),A=require("./cut_precision_audit.js").makeAudit(B,T,route,F),core=require("./isolated_plane_core.js").makeStudy(B,make),glue=require("./isolated_plane_glue.js").makeGlue(A),read=n=>JSON.parse(fs.readFileSync(__dirname+"/"+n,"utf8"));
 console.log(JSON.stringify(makeStudy(B,T,make,M,core,glue,A).preflight(read("TRIVALENT_RECEIPT.json"),read("MIXED_LEVEL_RECEIPT.json")),null,2));
}
