"use strict";
// Independently normalized short-sort tiles, deterministic odd-even merge,
// and exact tagged-call interfaces. A tile is an explicit disjoint macro.
function makeStudy(Builder,TABLE,make,normalizer,routeInto,RAM){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const bits=(x,w)=>Array.from({length:w},(_,i)=>Math.floor(x/2**i)%2);
 const val=a=>a.reduce((s,x,i)=>s+x*2**i,0);
 const ports=(b,x)=>x.forEach(v=>b.port(v));
 const power=n=>n>=1&&Number.isInteger(Math.log2(n));
 const cache=new Map();
 function memo(k,f){if(!cache.has(k))cache.set(k,f());return cache.get(k);}
 function comparisons(n){const k=Math.log2(n);return n*k*(k-1)/4+n-1;}
 function bitonicComparisons(n){const k=Math.log2(n);return n*k*(k+1)/4;}
 function phaseSchedule(n,m,net){
   const a=[];
   if(net==="bitonic"){
     must(m===1,"bitonic tiles not implemented");
     for(let k=2;k<=n;k*=2)for(let j=k/2;j>=1;j/=2)for(let i=0;i<n;i++){const q=i^j;if(q>i)a.push([i,q,(i&k)===0]);}
   }else{
     function merge(lo,n,r){const t=2*r;
       if(t<n){merge(lo,n,t);merge(lo+r,n,t);for(let i=lo+r;i+r<lo+n;i+=t)a.push([i,i+r,true]);}
       else a.push([lo,lo+r,true]);}
     function sort(lo,n){if(n<=m)return;sort(lo,n/2);sort(lo+n/2,n/2);merge(lo,n,1);}
     sort(0,n);
   }
   must(a.length===(net==="bitonic"?bitonicComparisons(n):comparisons(n)-n/m*comparisons(m)),"fixed merge schedule");
   return a;
 }
 function strict(b,a,K){for(let i=1;i<a.length;i++)b.pin(b.gt(a[i].slice(0,K),a[i-1].slice(0,K)),1);}
 function tile(b,x,K,cut,mode){
   const save=b.c;b.c=[];const y=routeInto(b,x,Math.min(cut,x.length),mode);strict(b,y,K);b.c=save;
   return y;
 }
 function sorter(b,x,K,m,cut,mode,net,strictFinal){
   const n=x.length;must(power(n)&&power(m)&&m<=n,"tile sizes");
   const a=[];
   for(let i=0;i<n;i+=m)a.push(...(m===1?x.slice(i,i+1):tile(b,x.slice(i,i+m),K,cut,mode)));
   for(const [i,j,asc] of phaseSchedule(n,m,net)){
     const p=a[i],q=a[j],s=asc?b.gt(p.slice(0,K),q.slice(0,K)):b.gt(q.slice(0,K),p.slice(0,K));
     [a[i],a[j]]=b.swap(s,p,q,mode);
   }
   if(strictFinal&&m!==n)strict(b,a,K); // m=n already has strict order
   return a;
 }
 function literal(n,W,K,m,cut,mode,net="odd_even"){
   const b=new Builder(),x=Array.from({length:n},()=>b.openWord(W)),y=sorter(b,x,K,m,cut,mode,net,true);
   ports(b,y.flat());return {b,graph:b.graph(),y};
 }
 function casCost(W,K,mode){return memo(["cas",W,K,mode].join(),()=>{
   const b=new Builder(),a=b.openWord(W),c=b.openWord(W),s=b.gt(a.slice(0,K),c.slice(0,K));ports(b,b.swap(s,a,c,mode).flat());return b.count();
 });}
 function orderCost(n,K){if(n<2)return 0;const b=new Builder();b.pin(b.gt(b.openWord(K),b.openWord(K)),1);return (n-1)*(b.count()+2*K);}
 function freeTile(m,cut){
   if(m===1)return 0;const k=Math.log2(m),j=Math.min(k,Math.log2(cut));
   return m*(2*k-1)/2+m*(k*(k-1)-j*(j-1))/4;
 }
 function model(n,W,K,m,cut,mode,net="odd_even",strictFinal=true){
   const tileGates=m===1?0:normalizer.count(m,W,K,Math.min(m,cut),mode,"tel").total;
   const C=net==="bitonic"?bitonicComparisons(n):comparisons(n)-n/m*comparisons(m);
   const f=freeTile(m,cut),merge=C*casCost(W,K,mode),order=strictFinal&&m!==n?orderCost(n,K):0;
   return {total:n/m*tileGates+merge+order,tiles:n/m,tile:m,cut:Math.min(m,cut),tile_gates:tileGates,merge_comparators:C,merge_gates:merge,final_order_gates:order,
     sources_per_tile:f,total_routing_sources:n/m*f,boundary_bits_per_tile:2*m*W};
 }
 // Exact Tag(g,w) tensor: all its data and tags are fixed open inputs.
 // An inactive call must have identity tags and zero data. We enforce
 // the active relation even when inactive, which that convention implies.
 function tag(g,w,m,cut,mode,net,flagged){
   const n=2**g,b=new Builder(),flag=flagged?b.open():null,
     x=Array.from({length:n},()=>b.openWord(w)),
     rec=Array.from({length:n},()=>b.openWord(g+w));
   const y=sorter(b,rec,g,m,cut,mode,net,false);
   for(let i=0;i<n;i++){
     y[i].slice(0,g).forEach((v,j)=>b.pin(v,bits(i,g)[j]));
     y[i].slice(g).forEach((v,j)=>b.eq(v,x[i][j]));
   }
   if(flagged){
     const off=b.not(flag);
     for(let i=0;i<n;i++){
       for(const q of [...x[i],...rec[i].slice(g)])b.nand(off,q);
       for(let j=0;j<g;j++)b.emit("IMPLIES",[off,bits(i,g)[j]?rec[i][j]:b.not(rec[i][j])]);
     }
   }
   return {b,graph:b.graph()};
 }
 function tagModel(g,w,m,cut,mode,net){
   const n=2**g,z=model(n,g+w,g,m,cut,mode,net,false);
   return {...z,total:z.total+n*(g+w),tag_check_gates:n*(g+w)};
 }
 function tagInput(g,w,x,t,y,flag=null){
   return [...(flag===null?[]:[flag]),...x.flatMap(a=>bits(a,w)),...t.flatMap((a,i)=>[...bits(a,g),...bits(y[i],w)])];
 }
 function tagExpected(x,t,y,flag){
   return (new Set(t).size===t.length&&t.every((a,i)=>y[i]===x[a])&&
     (flag!==0||x.every(x=>x===0)&&y.every(x=>x===0)&&t.every((x,i)=>x===i)))?1:0;
 }
 function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
 function wordSort(x,K){return x.slice().sort((a,b)=>(a%2**K)-(b%2**K));}
 function distinct(x,K){return new Set(x.map(a=>a%2**K)).size===x.length;}
 function permToSort(x,K){const ix=Array.from({length:x.length},(_,i)=>i).sort((i,j)=>(x[i]%2**K)-(x[j]%2**K));const p=[];ix.forEach((x,i)=>p[x]=i);return p;}
 function canonicalSource(x,K,m,cut){
   const v=[];for(let i=0;i<x.length;i+=m){if(m===1)continue;const p=permToSort(x.slice(i,i+m),K),c=make(p);
     v.push(...normalizer.witness(p,c,Math.min(m,cut),"tel",()=>[0,0]).v);}
   return v;
 }
 function mergeWord(x,m,K){
   const a=x.slice();for(const [i,j,asc] of phaseSchedule(a.length,m,"odd_even")){
     const u=a[i]%2**K,v=a[j]%2**K;if(asc?u>v:u<v)[a[i],a[j]]=[a[j],a[i]];
   }return a;
 }
 let state=0x3a19b572;
 function rng(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state>>>8;}
 function shuffle(n){const x=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=rng()%(i+1);[x[i],x[j]]=[x[j],x[i]];}return x;}
 function preflight(ledger,tel){
   let counts=0,tagCounts=0,physical=0,rejections=0;
   const lit=[];
   for(const mode of ["xor","mux"])for(const n of [4,8,16,32])for(const W of [Math.log2(n),Math.log2(n)+3]){
     const K=Math.log2(n);
     for(const m of [1,2,4,8,16,32].filter(x=>x<=n)){
       const a=literal(n,W,K,m,2,mode),z=model(n,W,K,m,2,mode);
       must(a.graph.g.length===z.total&&a.b.frees.length===z.total_routing_sources,"tile count "+JSON.stringify({n,W,m,mode,actual:a.graph.g.length,z}));
       counts++;
       for(let t=0;t<3;t++){
         const p=shuffle(n).map(v=>v+(W>K?(rng()%(2**(W-K)))*2**K:0)),v=canonicalSource(p,K,m,2);
         must(a.b.evaluate(p.flatMap(v=>bits(v,W)),v,a.graph)===1,"literal sorted tile");physical++;
         const tie=p.slice();tie[1]=tie[0];
         // Even with duplicate keys the canonical stable destination
         // permutation exists as a routing; the strict pins reject it.
         must(a.b.evaluate(tie.flatMap(v=>bits(v,W)),canonicalSource(tie,K,m,2),a.graph)===0,"tie rejected");rejections++;
       }
       if(W===K&&mode==="xor")lit.push({n,W,m,gates:z.total,free:z.total_routing_sources});
     }
   }
   const fullFiber=[];
   for(const mode of ["xor","mux"]){
     const a=literal(8,4,3,4,2,mode);let tested=0,terms=0,max=0;
     for(let t=0;t<48;t++){
       const x=shuffle(8).map(v=>v+8*(rng()&1)),p=permToSort(x.slice(0,4),3),q=permToSort(x.slice(4),3),
         P=[...RAM.support(p,2)],Q=[...RAM.support(q,2)];let z=0;
       for(const l of P)for(const r of Q){const v=a.b.evaluate(x.flatMap(y=>bits(y,4)),[...l.v,...r.v],a.graph);must(v===l.w*r.w,"physical tile product");z+=v;terms++;}
       must(z===1,"complete tiled fiber");max=Math.max(max,P.length*Q.length);tested++;
     }fullFiber.push({mode,permutations:tested,complete_support_assignments:terms,max_support_per_input:max});
   }
   // All 4^4 tag arrays, with payload chosen to match the requested tags.
   // Evaluate the entire free source domain for the signed arm, both
   // active and inactive, and compare with a deterministic bitonic graph.
   const g=2,w=1,n=4,x=[0,1,0,1],a=tag(g,w,4,2,"xor","odd_even",true),b=tag(g,w,1,2,"xor","bitonic",true);
   let tagCases=0,tagAssignments=0,accepted=0,invalid=0,wrong=0,inactive=0;
   function compare(x,t,y,f){
     const input=tagInput(g,w,x,t,y,f),want=tagExpected(x,t,y,f);let z=0;
     for(let m=0;m<2**a.b.frees.length;m++){z+=a.b.evaluate(input,m,a.graph);tagAssignments++;}
     must(z===want&&b.b.evaluate(input,[],b.graph)===want,"full Tag contraction");tagCases++;if(z)accepted++;else invalid++;
   }
   for(let i=0;i<4**4;i++){
     const t=Array.from({length:4},(_,j)=>Math.floor(i/4**j)%4),y=t.map(v=>x[v]);
     compare(x,t,y,1);compare(x,t,y,0);
   }
   for(const t of perms(4)){const y=t.map(v=>x[v]);y[0]^=1;compare(x,t,y,1);wrong++;compare([0,0,0,0],t,[0,0,0,0],0);inactive++;}
   const tagRows=[];
   for(const G of [2,3,4,5,6]){
     const n=2**G,D=G+2;
     for(const net of ["bitonic","odd_even"])for(const m of (net==="bitonic"?[1]:[1,4,8,16,32,64].filter(v=>v<=n))){
       const a=tag(G,D,m,2,"xor",net,false),z=tagModel(G,D,m,2,"xor",net);
       must(a.graph.g.length===z.total&&a.b.frees.length===z.total_routing_sources,"tag count "+JSON.stringify({G,m,net,actual:a.graph.g.length,z}));tagCounts++;
       for(let t=0;t<3;t++){
         const x=Array.from({length:n},()=>rng()%(2**D)),p=shuffle(n),y=p.map(i=>x[i]),input=tagInput(G,D,x,p,y),r=p.map((v,i)=>v+2**G*y[i]);
         must(a.b.evaluate(input,canonicalSource(r,G,m,2),a.graph)===1,"tag positive");physical++;
         const yy=y.slice();yy[0]^=1;must(a.b.evaluate(tagInput(G,D,x,p,yy),canonicalSource(p.map((v,i)=>v+2**G*yy[i]),G,m,2),a.graph)===0,"tag bad payload");rejections++;
         const dup=p.slice();dup[1]=dup[0];must(a.b.evaluate(tagInput(G,D,x,dup,y),canonicalSource(dup.map((v,i)=>v+2**G*y[i]),G,m,2),a.graph)===0,"tag duplicate");rejections++;
       }
       tagRows.push({g:G,w:D,tile:m,network:net,gates:z.total,free:z.total_routing_sources});
     }
   }
   const rows=ledger.matched_g7_model.map((x,i)=>{
     const {n,W,K}=x,common=x.parent_common_model,base=model(n,W,K,1,2,"xor"),last=tel.matched_g7[i],arms=[];
     for(let m=2;m<=n;m*=2){
       let best=null;
       for(const cut of [2,4,8,16,32,64].filter(c=>c<=m)){const z=model(n,W,K,m,cut,"xor");
         if(!best||z.total<best.total)best=z;}
       const z=best;arms.push({...z,composite:z.total+common,
         raw_source_bits:z.total_routing_sources,
         // Conservatively count only cuts that actually touch interiors.
         dirty_bounds:[0,1,8,64,256,n].map(C=>({internal_cuts:C,max_dirty_tiles:Math.min(z.tiles,C),extra_source_bound:Math.min(z.tiles,C)*z.sources_per_tile}))});
     }
     return {n,W,K,bitonic:x.xor.bitonic_composite,odd_even:base.total+common,previous_signed:last.best.composite,arms};
   });
   return {status:"GROUPED_SORT_AND_TAG_PASS",literal_count_checks:counts,tag_count_checks:tagCounts,physical_positive_controls:physical,physical_rejection_controls:rejections,literal_examples:lit,full_tile_fibers:fullFiber,
     tag_exact:{cases:tagCases,source_assignments:tagAssignments,accepted,rejected:invalid,wrong_payload_controls:wrong,inactive_zero_cases:inactive,signed_gates:a.graph.g.length,bitonic_gates:b.graph.g.length},
     tag_literal:tagRows,matched_g7:rows,scope:"Exact unscaled tile tensors, deterministic merge, strict distinct keys. Tag including inactive branch tested exactly at g=2. Large matched G7 counts are composed models; independent tiles do not imply that the manuscript's substitution motifs respect tile boundaries."};
 }
 return {preflight,literal,tag,tagModel,model,freeTile,phaseSchedule,mergeWord,wordSort,distinct,canonicalSource};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeStudy};
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder:B,TABLE:T}=require("./phase_builder.js"),{make}=require("./preflight.js"),N=require("./telescoping_normalizer.js").makeStudy(B,make),route=require("./ram_sort_fragment.js").makeStudy(B,make).routeInto,F=require("./full_signed_ram.js").makeStudy(B,T,make,route,N),read=n=>JSON.parse(fs.readFileSync(__dirname+"/"+n,"utf8"));
 console.log(JSON.stringify(makeStudy(B,T,make,N,route,F).preflight(read("TRIVALENT_RECEIPT.json"),read("TELESCOPING_RECEIPT.json")),null,2));
}
