"use strict";
// Supertrace cycle labels plus a charged global population numerator.
// All color weights are compiled into a deterministic lookup on histogram
// counts, followed by an integer multiplicity and sign tensor.
function makeStudy(Builder,wordMake,hook,dyadic){
 const must=(x,s)=>{if(!x)throw Error(s);},abs=x=>x<0n?-x:x;
 const bits=(v,w)=>Array.from({length:w},(_,i)=>Number((BigInt(v)>>BigInt(i))&1n));
 const fresh=b=>{const x=b.sig();b.emit("CONST0",[x],true);return x;};
 const discard=(b,x)=>b.emit("ONE",[x]),ports=(b,a)=>a.forEach(x=>b.port(x));
 function andAll(b,a){return a.length?a.slice(1).reduce((x,y)=>b.and(x,y),a[0]):b.con(1);}
 function orAll(b,a){return a.length?a.slice(1).reduce((x,y)=>b.or(x,y),a[0]):b.con(0);}
 function add(b,a,c){
   let t=b.con(0);const z=[];
   for(let i=0;i<a.length;i++){const x=b.xor(a[i],c[i]);z.push(b.xor(x,t));if(i+1<a.length)t=b.or(b.and(a[i],c[i]),b.and(x,t));}
   return z;
 }
 function popcount(b,flags){
   let a=flags.map(x=>[x]);while(a.length>1){const z=[];for(let i=0;i<a.length;i+=2)z.push(add(b,[...a[i],b.con(0)],[...a[i+1],b.con(0)]));a=z;}return a[0];
 }
 function population(b,labels,tab){
   const d=tab.d,h=tab.h,w=Math.log2(d),W=tab.max_weight_bits;
   must(labels.length===h&&labels.every(x=>x.length===w),"population shape");
   const count=Array.from({length:d},(_,i)=>popcount(b,labels.map(r=>b.eqConst(r,i))));
   const cache=new Map();
   const eq=(i,v)=>{const key=i+":"+v;if(!cache.has(key))cache.set(key,b.eqConst(count[i],v));return cache.get(key);};
   const flags=tab.table.map(r=>andAll(b,r.hist.map((v,i)=>eq(i,v))));
   const vals=tab.table.map(r=>BigInt(r.weight));
   const magnitude=Array.from({length:W},(_,i)=>orAll(b,flags.filter((_,j)=>((abs(vals[j])>>BigInt(i))&1n)!==0n)));
   const neg=orAll(b,flags.filter((_,j)=>vals[j]<0n));
   const u=b.freeWord(W);
   b.pin(b.gt(magnitude,u),1);b.emit("SIGN_BIT",[neg]);
 }
 const open=(b,n)=>b.openWord(n);
 const states=(b,A,input,external)=>({prefix:Array.from({length:A},()=>external?b.open():fresh(b)),acc:Array.from({length:A},()=>external?b.open():fresh(b)),sel:input?(external?b.open():fresh(b)):null});
 const statePorts=(b,x,input)=>{ports(b,x.prefix);ports(b,x.acc);if(input)b.port(x.sel);};
 function advance(b,st,s,x,y,t,u,masks,input,z){
   const prefix=[],acc=[];
   for(let j=0;j<masks.length;j++){
     const i=masks[j],cross=b.and(s,b.and(x[i],y[i]));
     const top=input?t[i]:x[i],bot=input?u[i]:y[i];
     acc.push(b.xor(b.xor(st.acc[j],cross),b.and(st.prefix[j],top)));
     prefix.push(b.xor(st.prefix[j],bot));
   }
   return {prefix,acc,sel:input?b.xor(st.sel,z):null};
 }
 function inPair(b,x,y,st,masks,w,mode){
   const s=b.free(),[t,u]=b.swap(s,x,y,mode),r=b.freeWord(w);
   const next=advance(b,st,s,x,y,t,u,masks,true,r[w-1]);
   t.push(...r);u.push(...r);return {t,u,next,r};
 }
 function outPair(b,t0,u0,st,masks,W,mode){
   for(let j=W;j<t0.length;j++)b.eq(t0[j],u0[j]);
   const t=t0.slice(0,W),u=u0.slice(0,W),s=b.free(),[x,y]=b.swap(s,t,u,mode);
   return {x,y,next:advance(b,st,s,t,u,x,y,masks,false,null)};
 }
 function basePair(b,x,y,masks,mode){
   const s=b.free(),out=b.swap(s,x,y,mode);
   return {out,parity:masks.map(i=>b.and(s,b.and(x[i],y[i])))};
 }
 function hookRoute(b,x,masks,mode,tables){
   const n=x.length,W=x[0].length,A=masks.length;if(n===2)return basePair(b,x[0],x[1],masks,mode);
   const h=n/2,tab=tables.get(h);must(tab,"missing table "+h);
   const w=Math.log2(tab.d),t=[],u=[],labels=[];
   let si=states(b,A,true,false);
   for(let p=0;p<h;p++){const z=inPair(b,x[2*p],x[2*p+1],si,masks,w,mode);t.push(z.t);u.push(z.u);labels.push(z.r);si=z.next;}
   population(b,labels,tab);
   const childMasks=[...masks,W+w-1],a=hookRoute(b,t,childMasks,mode,tables),c=hookRoute(b,u,childMasks,mode,tables);
   let so=states(b,A,false,false);const out=[];
   for(let q=0;q<h;q++){const z=outPair(b,a.out[q],c.out[q],so,masks,W,mode);out.push(z.x,z.y);so=z.next;}
   si.prefix.forEach(s=>discard(b,s));so.prefix.forEach(s=>discard(b,s));
   const parity=masks.map((_,j)=>b.xor(b.xor(si.acc[j],so.acc[j]),b.xor(a.parity[j],c.parity[j])));
   b.emit("SIGN_BIT",[b.xor(si.sel,b.xor(a.parity[A],c.parity[A]))]);
   return {out,parity};
 }
 // A literal sequential Catalan coefficient node (same fixed scheme as
 // dyadic_cycle_interpolation.js), used only for small hybrid cross-checks.
 function increment(b,a,s){let c=s;const z=[];for(let i=0;i<a.length;i++){z.push(b.xor(a[i],c));if(i+1<a.length)c=b.and(a[i],c);}return z;}
 function walk(b,a,active,down){let c=active;const z=[];for(const x of a){z.push(b.xor(x,c));c=b.and(c,b.xor(x,down));}b.pin(c,0);return z;}
 function coefficient(b,w){
   const h=2**w,J=b.freeWord(w);let q=b.conWord(h-1,w),any=b.con(0),balance=b.conWord(0,w+1);
   for(let i=0;i<h;i++){const outside=b.gt(b.conWord(i,w),J),m=b.free();b.nand(outside,m);q=increment(b,q,m);any=b.or(any,m);
     if(i>0){const active=b.not(outside);for(let j=0;j<2;j++)balance=walk(b,balance,active,b.free());}}
   b.pin(any,1);balance.forEach(x=>b.pin(x,0));b.emit("SIGN_BIT",[q[0]]);return q;
 }
 function hybridRoute(b,x,cutoff,mode,tables){
   const n=x.length,h=n/2,W=x[0].length;
   if(n===2)return b.swap(b.free(),x[0],x[1],mode);
   if(h<=cutoff)return hookRoute(b,x,[],mode,tables).out;
   const w=Math.log2(h),q=coefficient(b,w),t=[],u=[];
   for(let i=0;i<h;i++){const [a,c]=b.swap(b.free(),x[2*i],x[2*i+1],mode),r=b.freeWord(w);b.pin(b.gt(r,q),0);t.push([...a,...r]);u.push([...c,...r]);}
   const a=hybridRoute(b,t,cutoff,mode,tables),c=hybridRoute(b,u,cutoff,mode,tables),out=[];
   for(let i=0;i<h;i++){for(let j=W;j<a[i].length;j++)b.eq(a[i][j],c[i][j]);out.push(...b.swap(b.free(),a[i].slice(0,W),c[i].slice(0,W),mode));}
   return out;
 }
 function literal(n,W,K,cutoff,mode,tables){
   const b=new Builder(),x=Array.from({length:n},()=>open(b,W)),out=hybridRoute(b,x,cutoff,mode,tables);
   ports(b,out.flat());for(let j=1;j<n;j++)b.pin(b.gt(out[j].slice(0,K),out[j-1].slice(0,K)),1);
   return {b,graph:b.graph()};
 }
 function gadgetIn(W,masks,w,mode){
   const b=new Builder(),x=open(b,W),y=open(b,W),s=states(b,masks.length,true,true),z=inPair(b,x,y,s,masks,w,mode);
   ports(b,z.t);ports(b,z.u);ports(b,z.r);statePorts(b,z.next,true);return b.count();
 }
 function gadgetOut(W,masks,w,mode){
   const b=new Builder(),t=open(b,W+w),u=open(b,W+w),s=states(b,masks.length,false,true),z=outPair(b,t,u,s,masks,W,mode);
   ports(b,z.x);ports(b,z.y);statePorts(b,z.next,false);return b.count();
 }
 function gadgetBase(W,masks,mode){
   const b=new Builder(),x=open(b,W),y=open(b,W),z=basePair(b,x,y,masks,mode);ports(b,z.out.flat());ports(b,z.parity);return b.count();
 }
 function cmp(K){const b=new Builder();b.pin(b.gt(open(b,K),open(b,K)),1);return b.count();}
 const popCache=new Map();
 function popCost(tab){
   if(!popCache.has(tab.h)){const b=new Builder(),labels=Array.from({length:tab.h},()=>open(b,Math.log2(tab.d)));population(b,labels,tab);
     const g=b.graph();must(g.g.length===b.count(),"population literal");popCache.set(tab.h,{gates:b.count(),free_bits:b.frees.length});}
   return popCache.get(tab.h);
 }
 function pureCount(n,W,K,mode,tables,includePop){
   let m=n,P=W,masks=[],routing=0,coeff=0,meta=0,labels=0,levels=[];
   while(m>2){const h=m/2,w=hook.minimalBits(h).w,A=masks.length,nodes=n/m;
     const glue=4*A+1+2*A+3*A+3;
     const g=nodes*(h*(gadgetIn(P,masks,w,mode)+gadgetOut(P,masks,w,mode))+glue);
     const pc=includePop?nodes*popCost(tables.get(h)).gates:0;
     routing+=g;coeff+=pc;meta+=n/2*(2*Math.log2(m)-3)*w;labels+=n/2*w;
     levels.push({m,nodes,w,ancestor_masks:A,packet_bits:P,routing:g,population:pc});masks.push(P+w-1);P+=w;m/=2;
   }
   const g=n/2*gadgetBase(P,masks,mode);routing+=g;levels.push({m:2,nodes:n/2,packet_bits:P,routing:g,population:0});
   const order=(n-1)*(cmp(K)+2*K);return {routing,population:coeff,order,total:routing+coeff+order,metadata_bit_switches:meta,free_label_bits:labels,levels};
 }
 function hybridCount(n,W,K,mode,tables,cutoff){
   const m=Math.min(n,2*cutoff),k=Math.log2(n),l=Math.log2(m);let P=W;
   for(let j=k;j>l;j--)P+=j-1;
   const parent=dyadic.model(n,W,K,mode,"hybrid").total;
   const oldSub=dyadic.model(m,P,K,mode,"hybrid").total,newSub=pureCount(m,P,K,mode,tables,true).total;
   return parent+(n/m)*(newSub-oldSub);
 }
 function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
 function tableMap(tab){return new Map(tab.table.map(x=>[x.hist.join(),BigInt(x.weight)]));}
 function nodeAudit(tab){
   const map=tableMap(tab),rows=[];let tested=0,maxNumerator=0n,maxType=null;
   for(const p of hook.parts(tab.h)){
     let mass=0n,signed=0n,count=0;
     if(tab.h<=8){
       const h=Array(tab.d).fill(0);
       function rec(i,s){if(i===p.length){const w=map.get(h.join())||0n;mass+=abs(w);signed+=s*w;count++;return;}
         for(let j=0;j<tab.d;j++){h[j]+=p[i];rec(i+1,j<tab.a?s:-s);h[j]-=p[i];}}
       rec(0,1n);must(signed===1n<<BigInt(tab.denominator_exponent-p.length),"label expansion");
     }else{
       for(const r of tab.table){const w=BigInt(r.weight);mass+=abs(w)*hook.powerCoef(p,r.hist,tab.d);signed+=w*hook.powerCoef(p,r.hist,tab.a);}
       must(signed===1n<<BigInt(tab.denominator_exponent-p.length),"large label expansion");
     }
     tested+=count;
     const numerator=mass<<BigInt(p.length);if(numerator>maxNumerator){maxNumerator=numerator;maxType=p;}
     rows.push({type:p,per_coloring_signed:String(signed),per_coloring_absolute:String(mass),source_assignments:count});
   }
   return {h:tab.h,cycle_types:rows.length,explicit_label_assignments:tested,max_orientation_weighted_raw_mass:String(maxNumerator),max_type:maxType,denominator_exponent:tab.denominator_exponent,rows};
 }
 function children(p,c){const h=p.length/2,t=[],u=[];for(let i=0;i<h;i++){t.push(p[2*i+c.a[i]]>>1);u.push(p[2*i+1-c.a[i]]>>1);}return [t,u];}
 function witness(p,c,tables,seed,allZero){
   if(p.length===2)return {v:[c.s],weight:1};
   const h=p.length/2,tab=tables.get(h),w=Math.log2(tab.d),v=[],hist=Array(tab.d).fill(0),rootColor=new Map();let sign=1;
   for(let i=0;i<h;i++){const root=c.labels[i][0];if(!rootColor.has(root)){const z=allZero?0:seed()%tab.d;rootColor.set(root,z);if(z>=tab.a)sign=-sign;}
     const z=rootColor.get(root);hist[z]++;v.push(c.a[i],...bits(z,w));}
   const weight=tableMap(tab).get(hist.join())||0n;v.push(...bits(0,tab.max_weight_bits));
   const [t,u]=children(p,c),a=witness(t,c.top,tables,seed,allZero),b=witness(u,c.bot,tables,seed,allZero);
   return {v:[...v,...a.v,...b.v,...c.b],weight:weight===0n?0:sign*(weight<0n?-1:1)*a.weight*b.weight};
 }
 function partitionCounts(max){
   const a=[1n];for(let n=1;n<=max;n++){let z=0n;for(let k=1;;k++){const i=k*(3*k-1)/2,j=k*(3*k+1)/2;if(i>n)break;const s=k%2?1n:-1n;z+=s*a[n-i];if(j<=n)z+=s*a[n-j];}a.push(z);}return a;
 }
 function preflight(hrec,drec,ledger){
   const tables=new Map(hrec.tables.map(x=>[x.h,x])),populations=hrec.tables.map(x=>({h:x.h,d:x.d,rows:x.nonzero,...popCost(x)}));
   const nodeAudits=hrec.tables.map(nodeAudit);
   let literalChecks=0;const literalExamples=[];
   for(const mode of ["mux","xor"])for(const n of [2,4,8,16,32])for(const W of [Math.log2(n),Math.log2(n)+5]){
     const K=Math.log2(n);
     for(const cutoff of [2,4,8,16].filter(x=>x<=Math.max(2,n/2))){
       const a=literal(n,W,K,cutoff,mode,tables),z=hybridCount(n,W,K,mode,tables,cutoff);
       must(a.graph.g.length===z,"hybrid literal "+JSON.stringify({mode,n,W,cutoff,actual:a.graph.g.length,z}));literalChecks++;
       if(cutoff===n/2&&W===K)literalExamples.push({mode,n,W,gates:z,wires:a.graph.wmap.length,free:a.b.frees.length});
     }
   }
   const exact4={};
   for(const mode of ["mux","xor"]){const a=literal(4,2,2,2,mode,tables);let count=0,net=0,pos=0,neg=0;
     for(const p of perms(4)){let z=0;for(let m=0;m<2**a.b.frees.length;m++){const y=a.b.evaluate(p.flatMap(x=>bits(x,2)),m,a.graph);z+=y;count++;if(y===1)pos++;if(y===-1)neg++;}
       must(z===8,"four-wire scaled hook");net+=z;}
     let tied=0;for(let m=0;m<2**a.b.frees.length;m++)tied+=Math.abs(a.b.evaluate([0,0,0,0,1,0,1,1],m,a.graph));must(tied===0,"tied");
     exact4[mode]={assignments:count,positive:pos,negative:neg,raw_total:net,normalization:8,tied_nonzero:tied};
   }
   let honest=0,random=0,negative=0,zero=0,state=0x20261214;
   const rng=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state>>>12;};
   const a=literal(8,3,3,4,"xor",tables);
   for(const p of perms(8)){
     const c=wordMake(p),input=p.flatMap(x=>bits(x,3)),w=witness(p,c,tables,rng,true);
     must(w.v.length===a.b.frees.length&&w.weight===1&&a.b.evaluate(input,w.v,a.graph)===1,"honest hook");honest++;
     for(let j=0;j<4;j++){const z=witness(p,c,tables,rng,false);must(z.v.length===a.b.frees.length&&a.b.evaluate(input,z.v,a.graph)===z.weight,"weighted hook");random++;if(z.weight<0)negative++;if(z.weight===0)zero++;}
     if(honest===256)break;
   }
   const partition=partitionCounts(8192),rows=ledger.matched_g7_model.map((x,i)=>{
     const {n,W,K}=x,old=drec.matched_g7[i],z={n,W,K,dyadic:old.xor.hybrid.composite,bitonic:x.xor.bitonic_composite};
     const optimistic=pureCount(n,W,K,"xor",tables,false);
     z.unrestricted_hook_routing_only={...optimistic,composite_without_population:optimistic.total+x.parent_common_model,budget_vs_dyadic:old.xor.hybrid.composite-optimistic.total-x.parent_common_model,top_table_candidate_rows:String(partition[n/2])};
     z.hybrids=[2,4,8,16].filter(h=>h<=n/2).map(h=>({max_hook_pairs:h,composite:hybridCount(n,W,K,"xor",tables,h)+x.parent_common_model}));
     return z;
   });
   return {status:"HOOK_POPULATION_CIRCUIT_PASS",populations,nodeAudits,literal_composition_checks:literalChecks,literal_examples:literalExamples,exact4,n8:{honest,random,negative,zero},matched_g7:rows,
     scope:"Full trivalent hook tables through h=16; literal hybrid graphs through n=32; larger models calibrated composition, unrestricted routing-only estimates omit global population gadget. No asymptotic or runtime speedup claimed."};
 }
 return {preflight,pureCount,hybridCount};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeStudy};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder}=require("./trivalent_preflight.js"),{make}=require("./preflight.js"),hook=require("./hook_population.js"),dyadic=require("./dyadic_cycle_interpolation.js").makeStudy(Builder);
 const read=n=>JSON.parse(fs.readFileSync(__dirname+"/"+n,"utf8"));
 console.log(JSON.stringify(makeStudy(Builder,make,hook,dyadic).preflight(read("HOOK_POPULATION_RECEIPT.json"),read("DYADIC_CYCLE_RECEIPT.json"),read("TRIVALENT_RECEIPT.json")),null,2));
}
