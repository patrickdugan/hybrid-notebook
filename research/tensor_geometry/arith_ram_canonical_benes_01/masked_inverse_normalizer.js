"use strict";
// Reuse actual child controls for inverse scatter; use constant-hit
// masked shrinking elimination and exact dead deterministic gate pruning.
// Every free bit is a physical switch bit; the result is parsimonious.
function makeStudy(Builder,wordMake,dyadic,canonicalCost){
 const must=(x,s)=>{if(!x)throw Error(s);};
 const bits=(v,w)=>Array.from({length:w},(_,i)=>(v>>i)&1);
 const ports=(b,a)=>a.forEach(x=>b.port(x));
 function orAll(b,a){return a.length?a.slice(1).reduce((x,y)=>b.or(x,y),a[0]):b.con(0);}
 function andAll(b,a){return a.length?a.slice(1).reduce((x,y)=>b.and(x,y),a[0]):b.con(1);}
 function implies(b,a,c){b.emit("IMPLIES",[a,c]);}
 function lookup(b,idx,table){
   let a=table;for(const x of idx){const z=[];for(let i=0;i<a.length;i+=2)z.push(b.mux(x,a[i],a[i+1]));a=z;}return a[0];
 }
 function successor(b,T,U){
   const h=T.length,w=T[0].length,out=[];
   for(let p=0;p<h;p++){
     const m=T.map(t=>b.eqConst(t,p));
     out.push(Array.from({length:w},(_,j)=>orAll(b,U.map((u,i)=>b.and(m[i],u[j])))));
   }return out;
 }
 // Deterministic minimum pointer doubling; h is power of two. T and U
 // are permutations because the source tags follow actual switches.
 function jumpCheck(b,s,T,U){
   const h=T.length,w=T[0].length;let next=successor(b,T,U),mins=Array.from({length:h},(_,p)=>b.conWord(p,w));
   for(let t=0;t<w;t++){
     const newMin=[],newNext=[];
     for(let p=0;p<h;p++){
       const z=lookup(b,next[p],mins);newMin.push(b.mux(b.gt(mins[p],z),mins[p],z));
       if(t+1<w)newNext.push(lookup(b,next[p],next));
     }mins=newMin;next=newNext;
   }
   b.pin(s[0],0);
   for(let p=1;p<h;p++)implies(b,s[p],b.gt(b.conWord(p,w),mins[p]));
 }
 // Small-node invariant-subset checks. A subset is a union of cycles
 // iff membership agrees at each output pair. Its least input pair
 // must be straight. All subsets not containing zero are tested.
 // Sequential descending elimination of a permutation. Removing p
 // bypasses p on its cycle; when it is fixed, it is the minimum of
 // its original component. O(h^2 log h) gates including successor build.
 function eliminateCheck(b,s,T,U){
   const h=T.length,w=T[0].length,next=successor(b,T,U);
   for(let p=h-1;p>=1;p--){
     const v=next[p];b.nand(s[p],b.eqConst(v,p));
     for(let i=0;i<p;i++)next[i]=b.mux(b.eqConst(next[i],p),next[i],v);
   }
   b.pin(s[0],0);
 }
 // Reversing the actual top subnetwork scatters U[q] to T[q].
 function inverse(b,x,c,mode){
   if(c.base!==undefined)return b.swap(c.base,x[0],x[1],mode);
   const h=x.length/2,t=[],u=[];
   for(let q=0;q<h;q++){const [a,z]=b.swap(c.b[q],x[2*q],x[2*q+1],mode);t.push(a);u.push(z);}
   const A=inverse(b,t,c.top,mode),B=inverse(b,u,c.bot,mode),out=[];
   for(let p=0;p<h;p++)out.push(...b.swap(c.a[p],A[p],B[p],mode));return out;
 }
 // At each update hit means the old word equals the public constant p.
 // Therefore x XOR (hit AND (v XOR p)) equals mux(hit,x,v).
 // Values remaining after deleting p are < p, permitting bit truncation.
 function maskedCheck(b,s,next){
   for(let p=next.length-1;p>=1;p--){
     const v=next[p];b.nand(s[p],b.eqConst(v,p));
     const w=Math.ceil(Math.log2(p)),delta=v.slice(0,w).map((x,j)=>(p>>j&1)?b.not(x):x);
     if(w)for(let i=0;i<p;i++){const hit=b.eqConst(next[i],p);next[i]=next[i].slice(0,w).map((x,j)=>b.xor(x,b.and(hit,delta[j])));}
   }b.pin(s[0],0);
 }
 function inverseMuxCheck(b,s,next){
   for(let p=next.length-1;p>=1;p--){
     const v=next[p];b.nand(s[p],b.eqConst(v,p));
     for(let i=0;i<p;i++)next[i]=b.mux(b.eqConst(next[i],p),next[i],v);
   }b.pin(s[0],0);
 }
 function maskCheck(b,s,T,U){
   const h=T.length,w=T[0].length;must(h<=8,"mask cutoff");
   b.pin(s[0],0);
   const caches=new Map();
   function membership(a,mask){
     if(!caches.has(a))caches.set(a,new Map());const cache=caches.get(a);
     function rec(k,m){
       const key=k+":"+m;if(cache.has(key))return cache.get(key);
       const n=2**k,full=2**n-1;let z;
       if(m===0)z=b.con(0);else if(m===full)z=b.con(1);
       else {const half=2**(k-1),split=2**half,lo=m%split,hi=Math.floor(m/split);
         if(lo===hi)z=rec(k-1,lo);
         else if(lo===0&&hi===split-1)z=a[k-1];
         else if(lo===split-1&&hi===0)z=b.not(a[k-1]);
         else if(lo===0)z=b.and(a[k-1],rec(k-1,hi));
         else if(hi===0)z=b.anb(rec(k-1,lo),a[k-1]);
         else if(hi===split-1)z=b.or(a[k-1],rec(k-1,lo));
         else if(lo===split-1)z=b.or(b.not(a[k-1]),rec(k-1,hi));
         else if(hi===split-1-lo)z=b.xor(a[k-1],rec(k-1,lo));
         else z=b.mux(a[k-1],[rec(k-1,lo)],[rec(k-1,hi)])[0];}
       cache.set(key,z);return z;
     }return rec(w,mask);
   }
   for(let mask=2;mask<2**h;mask+=2){
     let p=1;while((mask>>p&1)===0)p++;
     const eq=T.slice(0,h-1).map((t,q)=>b.xnor(membership(t,mask),membership(U[q],mask)));
     b.nand(s[p],andAll(b,eq));
   }
 }
 // h=2: child permutations are one switch each. If equal there are
 // two singleton cycles, otherwise one two-cycle. No source tag needed.
 function check(b,s,A,B,h,method,T,U,mode){
   if(h===2){b.pin(s[0],0);implies(b,s[1],b.xor(A.base,B.base));return;}
   if(method==="mask"&&h<=8)maskCheck(b,s,T,U);
   else if(method==="inverse")maskedCheck(b,s,inverse(b,U,A.control,mode));
   else if(method==="inverse_mux")inverseMuxCheck(b,s,inverse(b,U,A.control,mode));
   else if(method==="masked")maskedCheck(b,s,successor(b,T,U));
   else if(method==="jump")jumpCheck(b,s,T,U);else eliminateCheck(b,s,T,U);
 }
 function inner(b,x,W,k,d,mode,method,root){
   const n=x.length,h=n/2;
   if(n===2){const s=b.free(),out=b.swap(s,x[0],x[1],mode);
     if(k>=3){out[0].push(s);out[1].push(b.not(s));}
     return {out,base:s,control:{base:s}};}
   const s=[],t=[],u=[],tagged=k>=3;
   for(let p=0;p<h;p++){
     const z=b.free();s.push(z);const [a,c]=b.swap(z,x[2*p],x[2*p+1],mode);
     if(!root&&tagged){a.push(z);c.push(b.not(z));}
     t.push(a);u.push(c);
   }
   const A=inner(b,t,W,k,d+1,mode,method,false),B=inner(b,u,W,k,d+1,mode,method,false);
   const T=A.out.map(a=>a.slice(W+d)),U=B.out.map(a=>a.slice(W+d));
   check(b,s,A,B,h,method,T,U,mode);
   const out=[],os=[];for(let q=0;q<h;q++){
     const a=root?A.out[q].slice(0,W):A.out[q],c=root?B.out[q].slice(0,W):B.out[q];
     const z=b.free();os.push(z);out.push(...b.swap(z,a,c,mode));
   }return {out,control:{a:s,b:os,top:A.control,bot:B.control}};
 }
 function direct(b,x,mode,method){return inner(b,x,x[0].length,Math.log2(x.length),0,mode,method,true).out;}
 // Same upper-node sequential Catalan circuit as the prior compiler.
 // Literal hybrid checks are below its balanced/sequential crossover.
 function increment(b,a,s){let c=s;const z=[];for(let i=0;i<a.length;i++){z.push(b.xor(a[i],c));if(i+1<a.length)c=b.and(a[i],c);}return z;}
 function walk(b,a,active,down){let c=active;const z=[];for(const x of a){z.push(b.xor(x,c));c=b.and(c,b.xor(x,down));}b.pin(c,0);return z;}
 function coefficient(b,w){
   const h=2**w,J=b.freeWord(w);let q=b.conWord(h-1,w),any=b.con(0),balance=b.conWord(0,w+1);
   for(let i=0;i<h;i++){const outside=b.gt(b.conWord(i,w),J),m=b.free();b.nand(outside,m);q=increment(b,q,m);any=b.or(any,m);
     if(i>0){const active=b.not(outside);for(let j=0;j<2;j++)balance=walk(b,balance,active,b.free());}}
   b.pin(any,1);balance.forEach(x=>b.pin(x,0));b.emit("SIGN_BIT",[q[0]]);return q;
 }
 function canonicalInput(b,s,r,d,p){
   const root=b.eqConst(r,p);b.pin(b.gt(r,b.conWord(p,r.length)),0);b.eq(root,b.eqConst(d,0));b.nand(root,s);
 }
 function canonicalOutput(b,r,d,u,e){
   for(let i=0;i<r.length;i++)b.eq(r[i],u[i]);
   b.pin(b.or(b.eqConst(e,0),b.wordEq(e,b.inc(d))),1);
 }
 function hybridRoute(b,x,cut,mode,method,upper){
   const n=x.length,W=x[0].length,h=n/2;
   if(n<=cut){
     const start=b.g.length,first=b.d.length,saveC=b.c;b.c=[];const y=direct(b,x,mode,method);
     const live=new Set(y.flat());for(let i=start;i<b.g.length;i++)if(!b.g[i].gen)b.g[i].a.forEach(x=>live.add(x));
     for(let i=b.g.length-1;i>=start;i--){const g=b.g[i],out=g.a[g.a.length-1];if(!g.gen||live.has(out)){g.a.forEach(x=>live.add(x));}else{g.a.forEach(x=>b.d[x]--);b.g[i]=null;}}
     // Remove unused signal IDs only from the dead suffix, preserving
     // preexisting IDs and all free sources. Rebuild degree counts later.
     const map=new Map();let next=first;
     for(let x=first;x<b.d.length;x++)if(live.has(x))map.set(x,next++);
     const ren=x=>x<first?x:map.get(x);
     b.g=b.g.filter(g=>g!==null);
     for(let i=start;i<b.g.length;i++)b.g[i].a=b.g[i].a.map(ren);
     b.frees=b.frees.map(ren);b.d.length=next;b.d.fill(0);
     for(const g of b.g)for(const x of g.a)b.d[x]++;
     for(const x of b.ports)b.d[x]++;
     // The direct subtree uses shared constant sources only through the
     // builder's con() cache. Remap or clear any deleted suffix constants.
     b.c=saveC;
     return y.map(a=>a.map(ren));
   }
   const w=Math.log2(h),q=upper==="dyadic"?coefficient(b,w):null,t=[],u=[];
   for(let p=0;p<h;p++){
     const s=b.free(),[a,c]=b.swap(s,x[2*p],x[2*p+1],mode),r=b.freeWord(w);
     if(upper==="dyadic"){b.pin(b.gt(r,q),0);a.push(...r);c.push(...r);}
     else {const d=b.freeWord(w);canonicalInput(b,s,r,d,p);a.push(...r,...d);c.push(...r,...d);}
     t.push(a);u.push(c);
   }
   const a=hybridRoute(b,t,cut,mode,method,upper),c=hybridRoute(b,u,cut,mode,method,upper),out=[];
   for(let i=0;i<h;i++){
     if(upper==="dyadic")for(let j=W;j<a[i].length;j++)b.eq(a[i][j],c[i][j]);
     else canonicalOutput(b,a[i].slice(W,W+w),a[i].slice(W+w),c[i].slice(W,W+w),c[i].slice(W+w));
     out.push(...b.swap(b.free(),a[i].slice(0,W),c[i].slice(0,W),mode));
   }return out;
 }
 function build(b,n,W,K,cut,mode,method,upper,strict){
   const x=Array.from({length:n},()=>b.openWord(W)),y=hybridRoute(b,x,cut,mode,method,upper);
   ports(b,y.flat());if(strict)for(let j=1;j<n;j++)b.pin(b.gt(y[j].slice(0,K),y[j-1].slice(0,K)),1);
   return b;
 }
 // Only deterministic generated signals with no path to any check,
 // sign, free source, or exposed port are removed. Every deleted gate
 // has exactly one extension for fixed live inputs.
 function prune(b){
   const live=new Set([...b.ports,...b.inputs,...b.frees]),keep=Array(b.g.length).fill(false);
   for(const g of b.g)if(!g.gen)g.a.forEach(x=>live.add(x));
   for(let i=b.g.length-1;i>=0;i--){
     const g=b.g[i],out=g.a[g.a.length-1];
     if(!g.gen||live.has(out)){keep[i]=true;g.a.forEach(x=>live.add(x));}
   }
   const c=new Builder(),map=new Map();
   for(let x=0;x<b.d.length;x++)if(live.has(x))map.set(x,c.sig());
   for(let i=0;i<b.g.length;i++)if(keep[i]){const g=b.g[i];c.emit(g.kind,g.a.map(x=>map.get(x)),g.gen);}
   b.ports.forEach(x=>c.port(map.get(x)));c.inputs=b.inputs.map(x=>map.get(x));c.frees=b.frees.map(x=>map.get(x));
   must(c.frees.length===b.frees.length,"free sources preserved");return c;
 }
 function literal(n,W,K,cut,mode,method,upper,strict=true){
   const b=build(new Builder(),n,W,K,cut,mode,method,upper,strict);return {b,graph:b.graph()};
 }
 class CountBuilder extends Builder{
   constructor(){super();this.raw=0;}
   emit(kind,a){this.raw++;a.forEach(x=>this.d[x]++);}
   count(){let z=this.raw;for(const d of this.d)if(d>2)z+=d-2;else if(d===1)z++;return z;}
 }
 const cache=new Map();
 function directCount(n,W,mode,method){
   const key=[n,mode,method].join();
   if(!cache.has(key)){const count=w=>prune(build(new Builder(),n,w,1,n,mode,method,"dyadic",false)).count();
     const a=count(1),b=count(2),c=count(5),slope=b-a;
     must(c===a+4*slope,"payload slope");cache.set(key,{a,slope});}
   const z=cache.get(key);return z.a+(W-1)*z.slope;
 }
 function upperModel(n,W,K,mode,upper){
   if(upper==="dyadic"){const x=dyadic.model(n,W,K,mode,"hybrid");return {routing:x.total-x.strict_order,strict:x.strict_order,B:x.normalization_exponent};}
   const b=new Builder();b.pin(b.gt(b.openWord(K),b.openWord(K)),1);
   return {routing:canonicalCost(n,W,true,mode).total,strict:(n-1)*(b.count()+2*K),B:0};
 }
 function model(n,W,K,cut,mode,method,upper){
   const m=Math.min(n,cut),k=Math.log2(n),l=Math.log2(m);let P=W;
   for(let j=k;j>l;j--)P+=(upper==="dyadic"?1:2)*(j-1);
   const a=upperModel(n,W,K,mode,upper),old=upperModel(m,P,K,mode,upper),direct=directCount(m,P,mode,method);
   return {total:a.routing+a.strict+n/m*(direct-old.routing),normalization_exponent:a.B-n/m*old.B,subtree:m,subtree_payload:P,subtree_direct_gates:direct,subtree_old_gates:old.routing,
     tag_bit_switches_per_subtree:m>=8?3*m*(l-2)*(l-1)/4:0};
 }
 function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
 function switches(c){return c.s!==undefined?[c.s]:[...c.a,...switches(c.top),...switches(c.bot),...c.b];}
 function alt(p,c){
   const h=p.length/2,a=c.a.slice(),b=Array(h),P=[],Q=[],root=c.labels[0][0];
   for(let i=0;i<h;i++){if(c.labels[i][0]===root)a[i]^=1;const j=p[2*i+a[i]],k=p[2*i+1-a[i]];P.push(j>>1);Q.push(k>>1);b[j>>1]=j&1;}
   return {a,b,top:wordMake(P),bot:wordMake(Q)};
 }
 // Independent word-level enumeration; all 2^20 switch configurations
 // at n=8, with exact canonical predicates from graph components.
 function routes(n){
   if(n===2)return [{p:[0,1],ok:true},{p:[1,0],ok:true}];
   const h=n/2,child=routes(h),z=[];
   for(const A of child)for(const B of child){
     const P=A.p,Q=B.p,inv=Array(h),seen=Array(h).fill(false);Q.forEach((x,i)=>inv[x]=i);
     let mask=0;for(let i=0;i<h;i++)if(!seen[i]){mask|=1<<i;let j=i;do{seen[j]=true;j=inv[P[j]];}while(!seen[j]);}
     for(let u=0;u<2**h;u++)for(let v=0;v<2**h;v++){
       const p=Array(n);for(let i=0;i<h;i++){const s=u>>i&1,t=P[i],q=Q[i];p[2*i+s]=2*t+(v>>t&1);p[2*i+1-s]=2*q+1-(v>>q&1);}
       z.push({p,ok:A.ok&&B.ok&&(u&mask)===0});
     }
   }return z;
 }
 function wordAudit(){
   const n=8,h=4,child=routes(h),M=new Map();let total=0,accepted=0;
   for(const A of child)for(const B of child){
     const P=A.p,Q=B.p,inv=Array(h),seen=Array(h).fill(false);Q.forEach((x,i)=>inv[x]=i);
     let mask=0;for(let i=0;i<h;i++)if(!seen[i]){mask|=1<<i;let j=i;do{seen[j]=true;j=inv[P[j]];}while(!seen[j]);}
     for(let u=0;u<2**h;u++)for(let v=0;v<2**h;v++){
       const p=Array(n);for(let i=0;i<h;i++){const s=u>>i&1,t=P[i],q=Q[i];p[2*i+s]=2*t+(v>>t&1);p[2*i+1-s]=2*q+1-(v>>q&1);}
       total++;if(A.ok&&B.ok&&(u&mask)===0){const key=p.join();M.set(key,(M.get(key)||0)+1);accepted++;}
     }
   }
   must(M.size===40320&&accepted===40320&&[...M.values()].every(x=>x===1),"word audit");
   return {n,all_configurations:total,accepted,distinct_permutations:M.size};
 }
 function coeffWitness(h,j){
   const w=Math.log2(h),z=bits(j-1,w);
   for(let i=0;i<h;i++){z.push(i<j?1:0);if(i>0)z.push(0,i<j?1:0);}
   return z;
 }
 function preflight(ledger,prior,shared){
   let literalChecks=0;const literalExamples=[];
   for(const mode of ["mux","xor"])for(const method of ["mask","eliminate","masked","inverse_mux","inverse"])for(const n of [2,4,8,16,32])for(const W of [Math.log2(n),Math.log2(n)+5]){
     const K=Math.log2(n);
     for(const upper of ["dyadic","canonical"])for(const cut of [4,8,16,32].filter(x=>x<=Math.max(4,n))){
       const a=literal(n,W,K,cut,mode,method,upper),z=model(n,W,K,cut,mode,method,upper);
       must(a.graph.g.length===z.total,"literal "+JSON.stringify({mode,method,n,W,cut,upper,actual:a.graph.g.length,model:z.total}));literalChecks++;
       if(n===cut&&W===K&&upper==="canonical")literalExamples.push({mode,method,n,W,gates:z.total,free_bits:a.b.frees.length,physical_wires:a.graph.wmap.length});
     }
   }
   const exact4={};for(const mode of ["mux","xor"]){
     const a=literal(4,2,2,4,mode,"mask","canonical");let assigns=0,net=0,tied=0;
     for(const p of perms(4)){const input=p.flatMap(x=>bits(x,2));let z=0;for(let m=0;m<2**a.b.frees.length;m++){z+=a.b.evaluate(input,m,a.graph);assigns++;}must(z===1,"n4 unique");net+=z;}
     for(let m=0;m<2**a.b.frees.length;m++)tied+=a.b.evaluate([0,0,0,0,1,0,1,1],m,a.graph);
     must(tied===0,"tied");exact4[mode]={assignments:assigns,net,tied,free_bits:a.b.frees.length};
   }
   const physical8={};for(const mode of ["mux","xor"])for(const method of ["mask","eliminate","masked","inverse_mux","inverse"]){
     const a=literal(8,3,3,8,mode,method,"canonical");let honest=0,alts=0,mut=0;
     for(const p of perms(8)){const c=wordMake(p),input=p.flatMap(x=>bits(x,3)),v=switches(c);
       must(v.length===a.b.frees.length&&a.b.evaluate(input,v,a.graph)===1,"honest8");
       must(a.b.evaluate(input,switches(alt(p,c)),a.graph)===0,"alternate valid routing");
       honest++;alts++;
       const vv=v.slice();vv[honest%vv.length]^=1;must(a.b.evaluate(input,vv,a.graph)===0,"switch mutation");mut++;
       if(honest===512)break;
     }physical8[mode+":"+method]={honest,alternative_colorings_rejected:alts,mutated_switches_rejected:mut};
   }
   // Dyadic upper node with parsimonious children: physical sign controls
   // at q=1 and q=2. Both use the same all-zero component color.
   const a=literal(8,3,3,4,"xor","mask","dyadic");let hybridControls=0;
   for(const p of perms(8)){
     const c=wordMake(p),input=p.flatMap(x=>bits(x,3));
     for(const j of [1,2]){const v=coeffWitness(4,j);for(const s of c.a)v.push(s,0,0);v.push(...switches(c.top),...switches(c.bot),...c.b);
       must(v.length===a.b.frees.length&&a.b.evaluate(input,v,a.graph)===(j===1?1:-1),"hybrid signed control");hybridControls++;}
     if(hybridControls===512)break;
   }
   const rows=ledger.matched_g7_model.map((x,i)=>{
     const {n,W,K}=x,o={n,W,K,dyadic:prior.matched_g7[i].xor.hybrid.composite,canonical:x.xor.canonical_composite,bitonic:x.xor.bitonic_composite,previous_shared_dyadic:shared.matched_g7[i].dyadic_best.composite,previous_shared_canonical:shared.matched_g7[i].canonical_best.composite};
     for(const upper of ["dyadic","canonical"]){
       const arms=[];for(const cut of [4,8,16,32,64].filter(v=>v<=n))for(const method of ["mask","eliminate","masked","inverse_mux","inverse"]){
         const z=model(n,W,K,cut,"xor",method,upper);arms.push({cut,method,...z,composite:z.total+x.parent_common_model});
       }o[upper+"_arms"]=arms;o[upper+"_best"]=arms.reduce((a,b)=>a.composite<=b.composite?a:b);
     }return o;
   });
   return {status:"MASKED_INVERSE_PARSIMONIOUS_PASS",literal_composition_checks:literalChecks,literal_examples:literalExamples,exact4,physical8,hybrid_signed_controls:hybridControls,all_switch_settings:wordAudit(),matched_g7:rows,
     scope:"Exact inverse-scatter and masked shrinking elimination; deterministic dead gate pruning on direct subtrees. O(n^2 log n) direct checking remains; inverse replay adds local switched-bit work. Literal hybrid graphs <=32, larger G7 models composed. No full RAM or Lean claim."};
 }
 function rawLiteral(n,W,K,mode,method){
   const b=new Builder(),x=Array.from({length:n},()=>b.openWord(W)),y=direct(b,x,mode,method);
   ports(b,y.flat());for(let i=1;i<n;i++)b.pin(b.gt(y[i].slice(0,K),y[i-1].slice(0,K)),1);
   return {b,graph:b.graph()};
 }
 return {preflight,model,directCount,literal,rawLiteral,switches,alt};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeStudy};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder,routeCost}=require("./trivalent_preflight.js"),{make}=require("./preflight.js"),D=require("./dyadic_cycle_interpolation.js").makeStudy(Builder);
 const read=n=>JSON.parse(fs.readFileSync(__dirname+"/"+n,"utf8"));
 console.log(JSON.stringify(makeStudy(Builder,make,D,routeCost).preflight(read("TRIVALENT_RECEIPT.json"),read("DYADIC_CYCLE_RECEIPT.json"),read("INCREMENTAL_TAG_RECEIPT.json")),null,2));
}
