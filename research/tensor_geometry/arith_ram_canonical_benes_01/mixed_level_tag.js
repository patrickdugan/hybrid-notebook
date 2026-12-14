"use strict";
// P levels have unique root/rank certificates; S levels use signed
// telescoping labels; D subtrees use deterministic connectivity checks.
// Levels and cutoffs are fixed before any tag/data values are read.
function makeStudy(B,TABLE,make,core,G,N){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const bits=(x,w)=>Array.from({length:w},(_,i)=>Math.floor(x/2**i)%2);
 const ports=(b,a)=>a.forEach(x=>b.port(x));
 const cache=new Map();
 const memo=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k);};
 function schema(n,cut,s){
   const k=Math.log2(n),j=Math.log2(cut);
   must(Number.isInteger(k)&&Number.isInteger(j)&&j>=1&&j<=k&&s.length===k-j&&/^[PS]*$/.test(s),"schedule");
   return {k,j};
 }
 function pinCanonicalIn(b,s,r,d,p){
   // A public-constant comparison uses the same specialized recurrence
   // as the telescoping comparator, initialized to true for <=.
   let ok=b.con(1);
   for(let i=0;i<r.length;i++)ok=(p>>i&1)?b.op("OR_NOT_B",ok,r[i]):b.anb(ok,r[i]);
   b.pin(ok,1);
   const root=b.eqConst(r,p);b.eq(root,b.eqConst(d,0));b.nand(root,s);
 }
 function pinCanonicalOut(b,r,d,u,e){
   for(let i=0;i<r.length;i++)b.eq(r[i],u[i]);
   b.pin(b.or(b.eqConst(e,0),b.wordEq(e,b.inc(d))),1);
 }
 function pinOldIn(b,s,r,d,p){
   const root=b.eqConst(r,p);b.pin(b.gt(r,b.conWord(p,r.length)),0);b.eq(root,b.eqConst(d,0));b.nand(root,s);
 }
 function canonicalIn(b,x,y,masks,prev,w,p,h,mode,old=false){
   const s=b.free(),[t,u]=b.swap(s,x,y,mode),r=b.freeWord(w),d=b.freeWord(w);
   (old?pinOldIn:pinCanonicalIn)(b,s,r,d,p);
   const next=core.phaseStep(b,s,x,y,t,u,masks,prev,p,h,true);
   t.push(...r,...d);u.push(...r,...d);return {t,u,next};
 }
 function canonicalOut(b,t0,u0,masks,prev,W,p,h,mode){
   const w=Math.log2(h);
   pinCanonicalOut(b,t0.slice(W,W+w),t0.slice(W+w),u0.slice(W,W+w),u0.slice(W+w));
   const t=t0.slice(0,W),u=u0.slice(0,W),s=b.free(),[x,y]=b.swap(s,t,u,mode);
   return {x,y,next:core.phaseStep(b,s,t,u,x,y,masks,prev,p,h,false)};
 }
 function route(b,x,masks,cut,schedule,mode,old=false){
   if(!schedule.length)return core.inline(b,x,masks,mode);
   const n=x.length,h=n/2,W=x[0].length,w=Math.log2(h),arm=schedule[0],t=[],u=[];let prev=[];
   for(let p=0;p<h;p++){
     const z=arm==="P"?canonicalIn(b,x[2*p],x[2*p+1],masks,prev,w,p,h,mode,old):core.inPair(b,x[2*p],x[2*p+1],masks,prev,w,p,h,mode,"tel");
     prev=z.next;t.push(z.t);u.push(z.u);
   }
   const m=arm==="P"?masks:[...masks,W],A=route(b,t,m,cut,schedule.slice(1),mode,old),D=route(b,u,m,cut,schedule.slice(1),mode,old),out=[];prev=[];
   for(let p=0;p<h;p++){
     const z=arm==="P"?canonicalOut(b,A[p],D[p],masks,prev,W,p,h,mode):core.outPair(b,A[p],D[p],masks,prev,W,p,h,mode);
     prev=z.next;out.push(z.x,z.y);
   }return out;
 }
 function strict(b,y,K){for(let i=1;i<y.length;i++)b.pin(b.gt(y[i].slice(0,K),y[i-1].slice(0,K)),1);}
 function literal(n,W,K,cut,schedule,mode,old=false){
   schema(n,cut,schedule);const b=new B(),x=Array.from({length:n},()=>b.openWord(W)),y=route(b,x,[],cut,schedule,mode,old);
   ports(b,y.flat());strict(b,y,K);return {b,graph:b.graph()};
 }
 function tag(g,w,cut,schedule,mode,flagged=false,old=false){
   const n=2**g;schema(n,cut,schedule);const b=new B(),flag=flagged?b.open():null;
   const x=Array.from({length:n},()=>b.openWord(w)),records=Array.from({length:n},()=>b.openWord(g+w));
   const y=route(b,records,[],cut,schedule,mode,old);
   for(let i=0;i<n;i++){y[i].slice(0,g).forEach((x,j)=>b.pin(x,bits(i,g)[j]));y[i].slice(g).forEach((v,j)=>b.eq(v,x[i][j]));}
   if(flagged){const off=b.not(flag);for(let i=0;i<n;i++){
     for(const v of [...x[i],...records[i].slice(g)])b.nand(off,v);
     for(let j=0;j<g;j++)b.emit("IMPLIES",[off,bits(i,g)[j]?records[i][j]:b.not(records[i][j])]);
   }}
   return {b,graph:b.graph()};
 }
 function choose(n,k){let z=1;for(let i=1;i<=k;i++)z=z*(n-i+1)/i;return Math.round(z);}
 function inCost(W,A,w,p,h,mode,pos,old){
   const b=new B(),masks=Array.from({length:A},(_,i)=>i),x=b.openWord(W),y=b.openWord(W),prev=pos===0?[]:b.openWord(A);
   // p and position differ in class summation; compute phases with pos.
   const s=b.free(),[t,u]=b.swap(s,x,y,mode),r=b.freeWord(w),d=b.freeWord(w);
   (old?pinOldIn:pinCanonicalIn)(b,s,r,d,p);const z=core.phaseStep(b,s,x,y,t,u,masks,prev,pos,h,true);
   t.push(...r,...d);u.push(...r,...d);ports(b,t);ports(b,u);ports(b,z);return b.count();
 }
 function outCost(W,A,w,h,mode,pos){
   const b=new B(),masks=Array.from({length:A},(_,i)=>i),prev=pos===0?[]:b.openWord(A);
   const t=b.openWord(W+2*w),u=b.openWord(W+2*w),z=canonicalOut(b,t,u,masks,prev,W,pos,h,mode);
   ports(b,z.x);ports(b,z.y);ports(b,z.next);return b.count();
 }
 function canonicalNode(W,A,w,h,mode,old){
   let z=inCost(W,A,w,0,h,mode,0,old)+inCost(W,A,w,h-1,h,mode,h-1,old);
   for(let lo=0;lo<2;lo++)for(let j=0;j<w;j++){
     const rep=lo+2*(2**j-1),c=choose(w-1,j)-(lo===0&&j===0?1:0)-(lo===1&&j===w-1?1:0);
     if(c)z+=c*inCost(W,A,w,rep,h,mode,1,old);
   }
   return z+outCost(W,A,w,h,mode,0)+outCost(W,A,w,h,mode,h-1)+(h-2)*outCost(W,A,w,h,mode,1);
 }
 function local(W,A,l,arm,mode,old=false){
   const w=l-1,h=2**w,key=[l,arm,mode,old].join();
   const q=memo(key,()=>{
     const f=(W,A)=>arm==="P"?canonicalNode(W,A,w,h,mode,old):core.nodeCost(W,A,w,h,mode,"tel");
     const a=f(1,0),b=f(2,0),c=f(1,1),p=b-a,s=c-a;
     must(f(5,0)===a+4*p&&f(5,2)===a+4*p+2*s,"node affine");
     return {a,p,s};
   });return q.a+(W-1)*q.p+A*q.s;
 }
 function routingCount(n,W,cut,schedule,mode="xor",old=false){
   const {k,j}=schema(n,cut,schedule);let P=W,A=0,gates=0,labels=0,meta=0,levels=[];
   for(let l=k;l>j;l--){
     const arm=schedule[k-l],w=l-1,q=arm==="P"?2*w:w,nodes=n/2**l;
     const g=nodes*local(P,A,l,arm,mode,old);
     gates+=g;labels+=n/2*q;meta+=n/2*(2*l-3)*q;
     levels.push({l,arm,packet_bits:P,ancestor_masks:A,gates:g,label_bits:q});
     P+=q;if(arm==="S")A++;
   }
   const direct=n/cut*core.directCost(cut,P,A,mode);gates+=direct;
   return {routing:gates,free_bits:n*(2*k-1)/2+labels,label_bits:labels,metadata:meta,direct,levels};
 }
 function model(n,W,K,cut,schedule,mode="xor",kind="tag",old=false){
   const z=routingCount(n,W,cut,schedule,mode,old),end=kind==="tag"?n*W:core.orderCost(n,K);
   return {...z,cut,schedule,total:z.routing+end,end_gates:end};
 }
 const massCache=new Map();
 function nodeMass(l){return memo("mass:"+l,()=>{let x=1n;for(let i=0;i<2**(l-1);i++)x*=BigInt(2*i+1);return x;});}
 function log2(x){const s=x.toString(2),k=Math.min(53,s.length);return s.length-k+Math.log2(parseInt(s.slice(0,k),2));}
 function upperLog(x){const s=x.toString(2).length;return x===1n<<BigInt(s-1)?s-1:s;}
 function mass(n,cut,schedule){
   const key=[n,cut,schedule].join();if(massCache.has(key))return massCache.get(key);
   const {k,j}=schema(n,cut,schedule);let v=1n;
   for(let l=k;l>j;l--)if(schedule[k-l]==="S")v*=nodeMass(l)**BigInt(n/2**l);
   massCache.set(key,v);return v;
 }
 // Sum of the per-level integer ceiling of the exact log2 node mass.
 // This bound is conservative, and can be compared without enormous
 // BigInt products for every candidate. Winners are checked exactly.
 function massBound(n,cut,schedule){
   const {k,j}=schema(n,cut,schedule);let z=0;
   for(let l=k;l>j;l--)if(schedule[k-l]==="S")z+=n/2**l*upperLog(nodeMass(l));
   return z;
 }
 function* schedules(k){for(let m=0;m<2**k;m++)yield Array.from({length:k},(_,i)=>(m>>i&1)?"S":"P").join("");}
 function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
 function switches(c){return c.s!==undefined?[c.s]:[...c.a,...switches(c.top),...switches(c.bot),...c.b];}
 function parts(p,sw){
   const h=p.length/2,P=[],Q=[],b=Array(h);
   for(let i=0;i<h;i++){const t=p[2*i+sw[i]],u=p[2*i+1-sw[i]];P.push(t>>1);Q.push(u>>1);b[t>>1]=t&1;}
   return {P,Q,b};
 }
 function witness(p,c,schedule,choice=()=>0){
   if(!schedule.length)return {v:switches(c),weight:1};
   const arm=schedule[0],h=p.length/2,w=Math.log2(h),{P,Q,b}=parts(p,c.a),v=[];let weight=1;
   const labels=new Map();
   for(let i=0;i<h;i++){
     const [m,d]=c.labels[i],s=c.a[i];v.push(s);
     if(arm==="P"){v.push(...bits(m,w),...bits(d,w));if(m===i&&s)weight=0;}
     else {
       if(!labels.has(m)){const r=choice(m,h);labels.set(m,r);if(r%2)weight=-weight;}
       const r=labels.get(m);v.push(...bits(r,w));if(r>i||(r===i&&s!==r%2))weight=0;
     }
   }
   const a=witness(P,c.top,schedule.slice(1),choice),q=witness(Q,c.bot,schedule.slice(1),choice);
   return {v:[...v,...a.v,...q.v,...b],weight:weight*a.weight*q.weight};
 }
 // Enumerate every support-compatible source assignment for a fixed
 // distinct-key permutation. At P only the canonical orientation and
 // its unique rank/root vector can survive; at S all valid orientations
 // and local labels are enumerated. D is the unique direct witness.
 function* support(p,schedule){
   if(!schedule.length){yield {v:switches(make(p)),w:1};return;}
   const h=p.length/2,w=Math.log2(h),arm=schedule[0],c=make(p);
   const masks=arm==="P"?[c.a]:Array.from({length:2**h},(_,i)=>bits(i,h));
   for(const sw of masks){
     const {P,Q,b}=parts(p,sw);
     if(new Set(P).size!==h||new Set(Q).size!==h)continue;
     const roots=Array(h).fill(-1),inv=Array(h),mins=[];Q.forEach((v,i)=>inv[v]=i);
     for(let i=0;i<h;i++)if(roots[i]===-1){mins.push(i);let q=i;do{roots[q]=i;q=inv[P[q]];}while(q!==i);}
     function* labels(k,chosen,z){
       if(k===mins.length){const v=[];for(let i=0;i<h;i++){v.push(sw[i]);if(arm==="P")v.push(...bits(c.labels[i][0],w),...bits(c.labels[i][1],w));else v.push(...bits(chosen.get(roots[i]),w));}yield {v,w:z};return;}
       const m=mins[k];if(arm==="P"){yield*labels(k+1,chosen,z);return;}
       for(let r=0;r<=m;r++)if(r<m||sw[m]===m%2){chosen.set(m,r);yield*labels(k+1,chosen,r%2?-z:z);}
     }
     for(const z of labels(0,new Map(),1))for(const a of support(P,schedule.slice(1)))for(const q of support(Q,schedule.slice(1)))yield {v:[...z.v,...a.v,...q.v,...b],w:z.w*a.w*q.w};
   }
 }
 function tagInput(g,w,x,t,y,flag=null){return [...(flag===null?[]:[flag]),...x.flatMap(a=>bits(a,w)),...t.flatMap((a,i)=>[...bits(a,g),...bits(y[i],w)])];}
 function tagExpected(x,t,y,flag){return new Set(t).size===t.length&&t.every((v,i)=>x[v]===y[i])&&(flag!==0||x.every(v=>v===0)&&y.every(v=>v===0)&&t.every((v,i)=>v===i))?1:0;}
 let seed=0x417c0a2b;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>7;}
 function perm(n){const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=rng()%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
 function describe(z,n){
   const exact=mass(n,z.cut,z.schedule),bound=massBound(n,z.cut,z.schedule);
   must(exact<=1n<<BigInt(bound)&&exact<=1n<<BigInt(z.free_bits),"mass bound");
   return {cut:z.cut,schedule:z.schedule,gates:z.total,free:z.free_bits,metadata:z.metadata,raw_mass_log2:log2(exact),raw_mass_upper_bits:bound};
 }
 function optimize(n,W,K,kind,caps){
   const k=Math.log2(n),out={candidates:0,all_signed:null,all_P:null,by_mass:caps.map(cap=>({cap,best:null})),by_free:caps.map(cap=>({cap,best:null}))};
   for(const cut of [2,4,8,16,32,64].filter(x=>x<=n)){
     const j=Math.log2(cut);
     for(const schedule of schedules(k-j)){
       const z=model(n,W,K,cut,schedule,"xor",kind),mb=massBound(n,cut,schedule);out.candidates++;
       if(!schedule.includes("P")&&(!out.all_signed||z.total<out.all_signed.total))out.all_signed=z;
       if(!schedule.includes("S")&&(!out.all_P||z.total<out.all_P.total))out.all_P=z;
       for(const x of out.by_mass)if(mb<=x.cap&&(!x.best||z.total<x.best.total))x.best=z;
       for(const x of out.by_free)if(z.free_bits<=x.cap&&(!x.best||z.total<x.best.total))x.best=z;
     }
   }
   return {candidates:out.candidates,all_signed:describe(out.all_signed,n),all_P:describe(out.all_P,n),by_mass:out.by_mass.map(x=>({cap:x.cap,best:describe(x.best,n)})),by_free:out.by_free.map(x=>({cap:x.cap,best:x.best?describe(x.best,n):null}))};
 }
 function preflight(ledger,prior,budget){
   let literalChecks=0,tagChecks=0,classChecks=0,physical=0,negatives=0;const small=[];
   for(const mode of ["xor","mux"])for(const w of [1,2,3,4,5,6])for(const old of [false,true]){
     const h=2**w,W=5,A=2;let z=0;
     for(let p=0;p<h;p++)z+=inCost(W,A,w,p,h,mode,p,old)+outCost(W,A,w,h,mode,p);
     must(z===canonicalNode(W,A,w,h,mode,old),"class grouping");classChecks++;
   }
   for(const mode of ["xor","mux"])for(const n of [4,8,16,32])for(const W of [Math.log2(n),Math.log2(n)+3]){
     const K=Math.log2(n),k=Math.log2(n);
     for(const cut of [2,4,8,16].filter(x=>x<=n))for(const s of schedules(k-Math.log2(cut))){
       const a=literal(n,W,K,cut,s,mode),z=model(n,W,K,cut,s,mode,"sort");
       must(a.graph.g.length===z.total&&a.b.frees.length===z.free_bits,"literal "+JSON.stringify({n,W,cut,s,mode,actual:a.graph.g.length,z}));literalChecks++;
       const p=perm(n),x=p.map(v=>v+2**K*(rng()%2**(W-K))),v=witness(p,make(p),s);
       must(v.v.length===a.b.frees.length&&v.weight===1&&a.b.evaluate(x.flatMap(v=>bits(v,W)),v.v,a.graph)===1,"canonical physical");physical++;
       const tie=x.slice();tie[1]=tie[0];must(a.b.evaluate(tie.flatMap(v=>bits(v,W)),v.v,a.graph)===0,"tie rejection");negatives++;
       if(W===K&&n<=8)small.push({n,cut,s,mode,gates:z.total,free:z.free_bits});
     }
   }
   const exact4=[];
   for(const mode of ["xor","mux"])for(const s of ["P","S"]){
     const a=literal(4,2,2,2,s,mode);let total=0,positive=0,negative=0,assignments=0,max=0;
     for(const p of perms(4)){let z=0,mass=0;const x=p.flatMap(v=>bits(v,2));for(let m=0;m<2**a.b.frees.length;m++){const q=a.b.evaluate(x,m,a.graph);z+=q;mass+=Math.abs(q);if(q>0)positive++;if(q<0)negative++;assignments++;}must(z===1,"n4 exact");total+=z;max=Math.max(max,mass);}
     must(BigInt(max)===mass(4,2,s),"n4 max");exact4.push({mode,s,assignments,total,positive,negative,max});
   }
   const fibers=[];
   for(const s of ["PP","PS","SP","SS"]){
     const a=literal(8,4,3,2,s,"xor");let terms=0,positive=0,negative=0,max=0,identity=null;
     for(let t=0;t<96;t++){
       const p=t===0?Array.from({length:8},(_,i)=>i):perm(8),x=p.map(v=>v+8*(rng()&1)).flatMap(v=>bits(v,4));
       let z=0,abs=0;
       for(const q of support(p,s)){const v=a.b.evaluate(x,q.v,a.graph);must(v===q.w,"complete fiber physical term");z+=v;abs+=Math.abs(v);terms++;if(v>0)positive++;else negative++;}
       must(z===1&&BigInt(abs)<=mass(8,2,s),"full support exact");
       if(t===0){must(BigInt(abs)===mass(8,2,s),"identity max");identity=abs;}max=Math.max(max,abs);
     }
     fibers.push({s,cases:96,terms,positive,negative,identity,max});
   }
   const tags=[];
   for(const s of ["P","S"]){
     const a=tag(2,1,2,s,"xor",true),x=[0,1,1,0];let cases=0,assignments=0,pos=0,neg=0,max=0;
     for(let j=0;j<256;j++){
       const t=Array.from({length:4},(_,i)=>Math.floor(j/4**i)%4);
       for(const flag of [0,1]){
         const y=t.map(v=>x[v]),input=tagInput(2,1,x,t,y,flag);let z=0,abs=0;
         for(let m=0;m<2**a.b.frees.length;m++){const q=a.b.evaluate(input,m,a.graph);z+=q;abs+=Math.abs(q);if(q>0)pos++;if(q<0)neg++;assignments++;}
         must(z===tagExpected(x,t,y,flag),"Tag exact");max=Math.max(max,abs);cases++;
       }
     }
     // Inactive all-zero data, including every valid tag permutation,
     // plus corrupt active payloads. Check full support for valid tags;
     // repeated-tag cases already exhaust all raw sources above.
     for(const t of perms(4))for(const flag of [0,1]){
       const a0=flag?x:[0,0,0,0],y=t.map(v=>a0[v]);if(flag)y[0]^=1;
       const input=tagInput(2,1,a0,t,y,flag);let z=0;
       for(const q of support(t,s)){z+=a.b.evaluate(input,q.v,a.graph);assignments++;}
       must(z===tagExpected(a0,t,y,flag),"Tag inactive/wrong");cases++;
     }
     tags.push({s,cases,assignments,pos,neg,max,gates:a.graph.g.length,free:a.b.frees.length});
   }
   for(const g of [2,3,4,5,6])for(const s of ["P".repeat(g-1),"S".repeat(g-1),Array.from({length:g-1},(_,i)=>i%2?"S":"P").join("")]){
     const w=g+2,a=tag(g,w,2,s,"xor"),z=model(2**g,g+w,g,2,s);
     must(a.graph.g.length===z.total&&a.b.frees.length===z.free_bits,"tag model");tagChecks++;
     const t=perm(2**g),x=Array.from({length:2**g},()=>rng()%2**w),y=t.map(v=>x[v]),v=witness(t,make(t),s);
     must(a.b.evaluate(tagInput(g,w,x,t,y),v.v,a.graph)===1,"Tag physical");physical++;
   }
   const rows=[];
   for(const p of ledger.matched_g7_model){
     const {n,W,K}=p,common=p.parent_common_model,prev=prior.matched_g7.find(x=>x.n===n),
       z=optimize(n,W,K,"sort",[0,n,4*n,16*n,32*n,64*n]);
     must(z.all_signed.gates+common===prev.best.composite,"pinned all-S matched");
     const add=x=>({...x,composite:x.gates+common});
     rows.push({n,W,K,common,bitonic:p.xor.bitonic_composite,candidates:z.candidates,all_P:add(z.all_P),all_signed:add(z.all_signed),
       by_mass:z.by_mass.map(x=>({cap:x.cap,best:add(x.best)})),by_free:z.by_free.map(x=>({cap:x.cap,best:x.best?add(x.best):null}))});
   }
   const tagRows=[];
   for(const p of budget.tagBudget){
     const {g,n,w,R}=p,z=optimize(n,g+w,g,"tag",[0,R,2*R,4*R]);
     tagRows.push({g,n,w,R,bitonic:p.bitonic,odd_even:p.odd_even,prior_tiled_cap_R:p.cap_R,prior_full_signed:p.full,candidates:z.candidates,...z});
   }
   return {status:"MIXED_LEVEL_TAG_PASS",literal_checks:literalChecks,tag_count_checks:tagChecks,class_checks:classChecks,positive_controls:physical,tie_controls:negatives,small,exact4,fibers,tags,matched_g7:rows,tag_models:tagRows,
     scope:"Fixed P/S level schedules and direct subtrees. Exact integer fibers, raw mass at fixed accepted boundary, all boundaries free charged separately. Large counts are composed models. No guarantee for arbitrary internal cuts or manuscript geometric placement."};
 }
 return {preflight,model,mass,massBound,literal,tag,support,witness,tagInput,optimize,canonicalIn,canonicalOut,route};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeStudy};
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder:B,TABLE:T}=require("./phase_builder.js"),{make}=require("./preflight.js"),N=require("./telescoping_normalizer.js").makeStudy(B,make),core=require("./mixed_level_core.js").makeStudy(B,make),
 route=require("./ram_sort_fragment.js").makeStudy(B,make).routeInto,F=require("./full_signed_ram.js").makeStudy(B,T,make,route,N),G=require("./grouped_sorter.js").makeStudy(B,T,make,N,route,F),read=n=>JSON.parse(fs.readFileSync(__dirname+"/"+n,"utf8"));
 console.log(JSON.stringify(makeStudy(B,T,make,core,G,N).preflight(read("TRIVALENT_RECEIPT.json"),read("TELESCOPING_RECEIPT.json"),read("MOTIF_BUDGET_RECEIPT.json")),null,2));
}
