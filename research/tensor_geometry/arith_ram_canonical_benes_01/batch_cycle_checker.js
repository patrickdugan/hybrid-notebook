"use strict";
// Cycle-order certificates and deterministic reversible batched doubling.
// Full source-wire tags are built from actual switch controls.
function makeStudy(Builder,wordMake,dyadic){
 const must=(v,m)=>{if(!v)throw Error(m);};
 const bits=(v,w)=>Array.from({length:w},(_,i)=>Math.floor(v/2**i)%2);
 const ports=(b,a)=>a.forEach(x=>b.port(x));
 const imply=(b,a,c)=>b.emit("IMPLIES",[a,c]);
 const discard=(b,a)=>a.forEach(x=>b.emit("ONE",[x]));
 const fresh=(b,v)=>{const x=b.sig();b.emit("CONST"+v,[x],true);return x;};
 const constant=(b,v,w)=>bits(v,w).map(x=>fresh(b,x));
 const cache=new Map();
 function memo(key,f){if(!cache.has(key))cache.set(key,f());return cache.get(key);}
 class CountBuilder extends Builder{
   constructor(){super();this.raw=0;}
   emit(kind,a){this.raw++;a.forEach(x=>this.d[x]++);}
   count(){let z=this.raw;for(const x of this.d)if(x>2)z+=x-2;else if(x===1)z++;return z;}
 }
 function schedule(h,net){
   const a=[];
   if(net==="bitonic"){
     for(let k=2;k<=h;k*=2)for(let j=k/2;j>=1;j/=2)for(let i=0;i<h;i++){const l=i^j;if(l>i)a.push([i,l,(i&k)===0]);}
   }else{
     function merge(lo,n,r){const t=2*r;if(t<n){merge(lo,n,t);merge(lo+r,n,t);for(let i=lo+r;i+r<lo+n;i+=t)a.push([i,i+r,true]);}else a.push([lo,lo+r,true]);}
     function sort(lo,n){if(n>1){sort(lo,n/2);sort(lo+n/2,n/2);merge(lo,n,1);}}sort(0,h);
   }
   const w=Math.log2(h),expected=net==="bitonic"?h*w*(w+1)/4:h*w*(w-1)/4+h-1;
   must(a.length===expected,"sort schedule");return a;
 }
 function sort(b,rows,k,mode,net,keep=false){
   const a=rows.map(x=>x.slice()),controls=[];
   for(const [i,j,asc] of schedule(a.length,net)){
     const x=a[i],y=a[j],s=asc?b.gt(x.slice(0,k),y.slice(0,k)):b.gt(y.slice(0,k),x.slice(0,k));
     [a[i],a[j]]=b.swap(s,x,y,mode);if(keep)controls.push([i,j,s]);
   }return {a,controls};
 }
 function undo(b,rows,controls,mode){
   const a=rows.map(x=>x.slice());
   for(let t=controls.length-1;t>=0;t--){const [i,j,s]=controls[t];[a[i],a[j]]=b.swap(s,a[i],a[j],mode);}return a;
 }
 // The certificate is the rank of each edge in the unique cycle listing:
 // cycles sorted by minimum, each traversed forward from its minimum.
 function scan(b,rows,w){
   let root=null,end=null;
   for(let i=0;i<rows.length;i++){
     const row=rows[i],key=row.slice(0,w),T=row.slice(w,2*w),U=row.slice(2*w,3*w),s=row[3*w];
     key.forEach((x,j)=>b.pin(x,(i>>j)&1));
     if(i===0){T.forEach(x=>b.pin(x,0));b.pin(s,0);root=T;}
     else{
       imply(b,end,b.gt(T,root));b.nand(end,s);
       root=b.mux(end,root,T);b.pin(b.gt(root,T),0);
     }
     end=b.wordEq(U,root);
     if(i+1<rows.length)imply(b,b.not(end),b.wordEq(U,rows[i+1].slice(w,2*w)));
     else b.pin(end,1);
   }
 }
 function listCheck(b,T,U,S,mode,net){
   const w=T[0].length,rows=T.map((t,i)=>[...b.freeWord(w),...t,...U[i],S[i]]);
   scan(b,sort(b,rows,w,mode,net).a,w);
 }
 function minWord(b,a,c){return b.mux(b.gt(a,c),a,c);}
 // One forward sort by successor, then reverse its known controls.
 function jumpRound(b,next,min,mode,net,last){
   const h=next.length,w=next[0].length,{a,controls}=sort(b,next.map((v,i)=>[...v,...min[i]]),w,mode,net,true),out=[];
   for(let q=0;q<h;q++){
     discard(b,a[q].slice(0,w));const v=minWord(b,a[q].slice(w),min[q]);out.push(last?v:[...next[q],...v]);
   }
   const z=undo(b,out,controls,mode);
   return last?{min:z}:{next:z.map(x=>x.slice(0,w)),min:z.map(x=>x.slice(w))};
 }
 function jumpCheck(b,T,U,S,mode,net){
   const h=T.length,w=T[0].length;
   const a=sort(b,T.map((t,i)=>[...t,...U[i],S[i]]),w,mode,net).a;
   a.forEach(x=>discard(b,x.slice(0,w)));
   let next=a.map(x=>x.slice(w,2*w)),min=Array.from({length:h},(_,i)=>constant(b,i,w));
   const s=a.map(x=>x[2*w]);
   for(let i=0;i<w;i++){const z=jumpRound(b,next,min,mode,net,i===w-1);next=z.next;min=z.min;}
   for(let i=0;i<h;i++)b.nand(s[i],b.eqConst(min[i],i));
 }
 function smallCheck(b,s,t,u){b.pin(s[0],0);imply(b,s[1],b.xor(t,u));}
 function check(b,T,U,S,mode,method){const [arm,net]=method.split(":");if(arm==="list")listCheck(b,T,U,S,mode,net);else jumpCheck(b,T,U,S,mode,net);}
 // Append one source-index bit after each input-side switch, including
 // the base. At depth d the top tag bit d is that pair's first switch.
 function route(b,x,W,k,depth,mode,method,root){
   const n=x.length,h=n/2,tag=k>=3;
   if(n===2){const s=b.free(),out=b.swap(s,x[0],x[1],mode);
     if(tag){out[0].push(s);out[1].push(b.not(s));}return {out,base:s};}
   const s=[],t=[],u=[];
   for(let p=0;p<h;p++){
     const z=b.free();s.push(z);const [a,c]=b.swap(z,x[2*p],x[2*p+1],mode);
     if(tag){a.push(z);c.push(b.not(z));}t.push(a);u.push(c);
   }
   const A=route(b,t,W,k,depth+1,mode,method,false),B=route(b,u,W,k,depth+1,mode,method,false);
   if(h===2)smallCheck(b,s,A.base,B.base);
   else check(b,A.out.map(x=>x.slice(W+depth+1)),B.out.map(x=>x.slice(W+depth+1)),A.out.map(x=>x[W+depth]),mode,method);
   const out=[];
   for(let q=0;q<h;q++){
     const a=A.out[q],c=B.out[q];
     if(root&&tag)discard(b,[c[W]]);
     out.push(...b.swap(b.free(),root?a.slice(0,W):a,root?c.slice(0,W):c,mode));
   }return {out};
 }
 function direct(b,x,mode,method){return route(b,x,x[0].length,Math.log2(x.length),0,mode,method,true).out;}
 // Exact local gadget counts including all COPY3 fanout.
 function casCost(w,W,mode,keep){return memo(["cas",w,W,mode,keep].join(),()=>{
   const b=new Builder(),x=b.openWord(W),y=b.openWord(W),s=b.gt(x.slice(0,w),y.slice(0,w));
   ports(b,b.swap(s,x,y,mode).flat());if(keep)b.port(s);return b.count();});}
 function swapCost(W,mode){return memo(["swap",W,mode].join(),()=>{const b=new Builder(),s=b.open();ports(b,b.swap(s,b.openWord(W),b.openWord(W),mode).flat());return b.count();});}
 function minCost(w){return memo("min"+w,()=>{const b=new Builder();ports(b,minWord(b,b.openWord(w),b.openWord(w)));return b.count();});}
 function scanCost(h){return memo("scan"+h,()=>{const w=Math.log2(h),b=new CountBuilder();scan(b,Array.from({length:h},()=>b.openWord(3*w+1)),w);return b.count();});}
 function finishCost(h){return memo("finish"+h,()=>{const w=Math.log2(h),b=new CountBuilder();
   for(let i=0;i<h;i++)b.nand(b.open(),b.eqConst(b.openWord(w),i));return b.count();});}
 function checkerCount(h,mode,method){
   const [arm,net]=method.split(":"),w=Math.log2(h),C=net==="bitonic"?h*w*(w+1)/4:h*w*(w-1)/4+h-1;
   if(arm==="list")return C*casCost(w,3*w+1,mode,false)+h*w+scanCost(h);
   let g=C*casCost(w,2*w+1,mode,false)+2*h*w+finishCost(h);
   for(let t=0;t<w;t++){
     const last=t===w-1;
     g+=C*(casCost(w,2*w,mode,true)+swapCost(last?w:2*w,mode))+h*minCost(w);
     g+=h*w*(last?2:3);
   }return g;
 }
 function firstCost(W,append,tap,mode){return memo(["first",W,append,tap,mode].join(),()=>{
   const b=new Builder(),s=b.free(),a=b.swap(s,b.openWord(W),b.openWord(W),mode);
   if(append){a[0].push(s);a[1].push(b.not(s));}ports(b,a.flat());if(tap)b.port(s);return b.count();});}
 function outputCost(W,k,depth,mode,root,tag,tap){return memo(["output",W,k,depth,mode,root,tag,tap].join(),()=>{
   const b=new Builder(),len=W+(tag?k:0),a=b.openWord(len),c=b.openWord(len);
   if(tap){ports(b,a.slice(W+depth));ports(b,c.slice(W+depth+1));}
   if(root&&tag)discard(b,[c[W]]);
   ports(b,b.swap(b.free(),root?a.slice(0,W):a,root?c.slice(0,W):c,mode).flat());return b.count();});}
 function smallCost(){return memo("small",()=>{const b=new Builder();smallCheck(b,b.openWord(2),b.open(),b.open());return b.count();});}
 function directCount(n,W,mode,method){
   const k=Math.log2(n),tag=k>=3;if(n===2){const z=firstCost(W,false,false,mode);return {total:z,routing:z,checks:0,metadata:0,levels:[{m:2,first:z}]};}
   let g=0,checks=0,rows=[];
   for(let depth=0;depth<k;depth++){
     const m=n/2**depth,h=m/2,base=m===2,tagIn=tag?depth:0;
     const f=n/2*firstCost(W+tagIn,tag,m<=4,mode);g+=f;
     if(base){rows.push({m,first:f});break;}
     const o=n/2*outputCost(W,k,depth,mode,depth===0,tag,h>=4);
     const c=n/m*(h===2?smallCost():checkerCount(h,mode,method));g+=o;checks+=c;
     rows.push({m,first:f,output:o,checks:c});
   }
   return {total:g+checks,routing:g,checks,metadata:n>=8?n*k*(3*k-5)/4:0,levels:rows};
 }
 function orderCheck(b,y,K){for(let i=1;i<y.length;i++)b.pin(b.gt(y[i].slice(0,K),y[i-1].slice(0,K)),1);}
 function literal(n,W,K,mode,method,strict=true){
   const b=new Builder(),x=Array.from({length:n},()=>b.openWord(W)),y=direct(b,x,mode,method);ports(b,y.flat());if(strict)orderCheck(b,y,K);return {b,graph:b.graph()};
 }
 function orderCount(n,K){const b=new Builder();b.pin(b.gt(b.openWord(K),b.openWord(K)),1);return (n-1)*(b.count()+2*K);}
 function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
 function orderedRanks(T,U){
   const h=T.length,next=Array(h),at=Array(h),seen=Array(h).fill(false),rank=Array(h);T.forEach((p,q)=>{next[p]=U[q];at[p]=q;});
   let n=0;for(let i=0;i<h;i++)if(!seen[i]){let p=i;do{seen[p]=true;rank[at[p]]=n++;p=next[p];}while(p!==i);}return rank;
 }
 function witness(p,c,method){
   if(p.length===2)return [c.s];
   const h=p.length/2,P=[],Q=[],T=Array(h),U=Array(h);
   for(let i=0;i<h;i++){P[i]=p[2*i+c.a[i]]>>1;Q[i]=p[2*i+1-c.a[i]]>>1;T[P[i]]=i;U[Q[i]]=i;}
   const a=[...c.a,...witness(P,c.top,method),...witness(Q,c.bot,method)];
   if(h>=4&&method.startsWith("list"))for(const r of orderedRanks(T,U))a.push(...bits(r,Math.log2(h)));
   return [...a,...c.b];
 }
 function alt(p,c){
   const h=p.length/2,a=c.a.slice(),b=Array(h),P=[],Q=[],root=c.labels[0][0];
   for(let i=0;i<h;i++){if(c.labels[i][0]===root)a[i]^=1;const j=p[2*i+a[i]],k=p[2*i+1-a[i]];P.push(j>>1);Q.push(k>>1);b[j>>1]=j&1;}return {a,b,top:wordMake(P),bot:wordMake(Q)};
 }
 function checkerLiteral(h,mode,method){
   const b=new Builder(),w=Math.log2(h),T=[],U=[],S=[];
   for(let i=0;i<h;i++){T.push(b.openWord(w));U.push(b.openWord(w));S.push(b.open());}
   check(b,T,U,S,mode,method);return {b,graph:b.graph()};
 }
 function localInput(T,U,s){const w=Math.log2(T.length);return T.flatMap((x,i)=>[...bits(x,w),...bits(U[i],w),s[x]]);}
 function minima(T,U){const next=Array(T.length),out=Array(T.length);T.forEach((p,i)=>next[p]=U[i]);for(let p=0;p<T.length;p++){let x=p,m=p;do{x=next[x];m=Math.min(m,x);}while(x!==p);out[p]=m;}return out;}
 function preflight(ledger,prior,old){
   const methods=["list:bitonic","list:odd_even","jump:bitonic","jump:odd_even"];
   let localChecks=0,wholeChecks=0;const examples=[];
   for(const mode of ["xor","mux"])for(const method of methods){
     for(const h of [4,8,16,32]){const a=checkerLiteral(h,mode,method),z=checkerCount(h,mode,method);must(a.b.count()===z,"local count "+JSON.stringify({h,mode,method,actual:a.b.count(),z}));localChecks++;}
     for(const n of [2,4,8,16,32])for(const W of [Math.log2(n),Math.log2(n)+5]){
       const K=Math.log2(n),a=literal(n,W,K,mode,method),z=directCount(n,W,mode,method).total+orderCount(n,K);
       must(a.graph.g.length===z,"whole count "+JSON.stringify({n,W,mode,method,actual:a.graph.g.length,z}));wholeChecks++;
       if(W===K)examples.push({n,W,mode,method,gates:z,free_bits:a.b.frees.length,wires:a.graph.wmap.length});
     }
   }
   const local={},ps=[...perms(4)];
   for(const method of methods){
     const a=checkerLiteral(4,"xor",method),isList=method.startsWith("list");
     let candidates=0,controls=0,accepted=0,negative=0;
     for(const T of ps)for(const U of ps){
       const m=minima(T,U),rank=orderedRanks(T,U),v=rank.flatMap(x=>bits(x,2));
       if(isList){let z=0;
         for(const p of ps){const r=p.flatMap(x=>bits(x,2)),y=a.b.evaluate(localInput(T,U,[0,0,0,0]),r,a.graph);z+=y;candidates++;}
         must(z===1,"local rank uniqueness");
       }
       for(let s=0;s<16;s++){
         const sv=bits(s,4),input=localInput(T,U,sv),ok=sv.every((x,i)=>x===0||m[i]!==i),z=a.b.evaluate(input,isList?v:[],a.graph);
         must(z===(ok?1:0),"local canonical predicate");controls++;if(z)accepted++;else negative++;
       }
       if(isList){for(let i=0;i<v.length;i++){const z=v.slice();z[i]^=1;must(a.b.evaluate(localInput(T,U,[0,0,0,0]),z,a.graph)===0,"rank bit mutation");controls++;negative++;}}
     }local[method]={rank_permutation_candidates:candidates,controls,accepted,negative};
   }
   const n8={};for(const mode of ["xor","mux"])for(const method of methods){
     const a=literal(8,3,3,mode,method);let honest=0,badColor=0,badRank=0;
     for(const p of perms(8)){const c=wordMake(p),x=p.flatMap(t=>bits(t,3)),v=witness(p,c,method);
       must(v.length===a.b.frees.length&&a.b.evaluate(x,v,a.graph)===1,"n8 honest");honest++;
       const w=witness(p,alt(p,c),method);must(a.b.evaluate(x,w,a.graph)===0,"n8 alternate");badColor++;
       if(method.startsWith("list")){const z=v.slice();z[z.length-4-1]^=1;must(a.b.evaluate(x,z,a.graph)===0,"n8 rank");badRank++;}
       if(honest===256)break;
     }n8[mode+":"+method]={honest,badColor,badRank};
   }
   const scaling=[];for(const h of [4,8,16,32,64,128,256,512,1024,2048,4096,8192]){
     const z={h,w:Math.log2(h)};for(const m of methods)z[m]=checkerCount(h,"xor",m);scaling.push(z);
   }
   const rows=ledger.matched_g7_model.map((x,i)=>{
     const {n,W,K}=x,base=prior.matched_g7[i].xor.hybrid.composite,p=old.matched_g7[i],common=x.parent_common_model,
       result={n,W,K,previous_dyadic:p.dyadic_best.composite,previous_canonical:p.canonical_best.composite,bitonic:x.xor.bitonic_composite,full:{},hybrids:[]};
     for(const method of methods){
       const z=directCount(n,W,"xor",method);result.full[method]={...z,composite:z.total+orderCount(n,K)+common};
       for(const cut of [8,16,32,64,128,256,512].filter(v=>v<=n)){
         const l=Math.log2(cut),k=Math.log2(n);let P=W;for(let j=k;j>l;j--)P+=j-1;
         const a=dyadic.model(cut,P,K,"xor","hybrid"),z=directCount(cut,P,"xor",method);
         result.hybrids.push({cut,method,composite:base+n/cut*(z.total-(a.total-a.strict_order)),normalization_exponent:prior.matched_g7[i].xor.hybrid.normalization_exponent-n/cut*a.normalization_exponent});
       }
     }
     result.best_new_hybrid=result.hybrids.reduce((a,b)=>a.composite<=b.composite?a:b);return result;
   });
   return {status:"BATCH_CYCLE_CHECK_PASS",local_count_checks:localChecks,whole_count_checks:wholeChecks,examples,local_exact:local,physical8:n8,local_scaling:scaling,matched_g7:rows,scope:"List checker uses uniquely determined rank witnesses, deterministic sort, and scan. Jump checker uses no added free witnesses. Local size counts from exact gadget composition validated on literal graphs; larger whole-RAM counts are modeled. No claim of quadratic-log total gates."};
 }
 return {preflight,directCount,checkerCount};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeStudy};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder}=require("./trivalent_preflight.js"),{make}=require("./preflight.js"),D=require("./dyadic_cycle_interpolation.js").makeStudy(Builder);
 const read=n=>JSON.parse(fs.readFileSync(__dirname+"/"+n,"utf8"));
 console.log(JSON.stringify(makeStudy(Builder,make,D).preflight(read("TRIVALENT_RECEIPT.json"),read("DYADIC_CYCLE_RECEIPT.json"),read("INCREMENTAL_TAG_RECEIPT.json")),null,2));
}
