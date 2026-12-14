"use strict";
// Telescoping exact signed cycle normalization.
// One root-index word, no separate selected-cycle bit, no dyadic scaling.
// Direct PHASE2/PHASE3 tensors accumulate restricted permutation signs.
function makeStudy(Builder,wordMake){
 const must=(x,s)=>{if(!x)throw Error(s);};
 const bits=(v,w)=>Array.from({length:w},(_,i)=>Math.floor(v/2**i)%2);
 const ports=(b,x)=>x.forEach(v=>b.port(v));
 const open=(b,w)=>b.openWord(w);
 const cache=new Map();
 function memo(k,f){if(!cache.has(k))cache.set(k,f());return cache.get(k);}
 function phaseStep(b,s,x,y,t,u,masks,prev,pos,h,input){
   const next=[];
   for(let j=0;j<masks.length;j++){
     const i=masks[j],top=input?t[i]:x[i],bot=input?u[i]:y[i];
     b.emit("PHASE3",[s,x[i],y[i]]);
     if(pos>0)b.emit("PHASE2",[prev[j],top]);
     if(pos+1<h)next.push(pos===0?bot:b.xor(prev[j],bot));
   }
   return next;
 }
 function bound(b,s,r,p,arm,z){
   if(arm==="old"){
     b.pin(b.gt(r,b.conWord(p,r.length)),0);const root=b.eqConst(r,p);
     b.nand(root,s);b.nand(root,z);return;
   }
   if(arm==="generic"){
     b.pin(b.gt(r,b.conWord(p,r.length)),0);
     b.emit("IMPLIES",[b.eqConst(r,p),b.xnor(s,r[0])]);return;
   }
   // r<p OR (r=p AND s=(p mod 2)); scan lower to higher bits.
   let ok=p%2?s:b.not(s);
   for(let i=0;i<r.length;i++)ok=(p>>i&1)?b.op("OR_NOT_B",ok,r[i]):b.anb(ok,r[i]);
   b.pin(ok,1);
 }
 function inPair(b,x,y,masks,prev,w,p,h,mode,arm){
   const s=b.free(),[t,u]=b.swap(s,x,y,mode),r=b.freeWord(w),z=arm==="old"?b.free():r[0];
   bound(b,s,r,p,arm,z);b.emit("SIGN_BIT",[z]);
   const next=phaseStep(b,s,x,y,t,u,masks,prev,p,h,true);
   const label=arm==="old"?[...r,z]:r;t.push(...label);u.push(...label);
   return {t,u,next};
 }
 function outPair(b,t0,u0,masks,prev,W,p,h,mode){
   for(let j=W;j<t0.length;j++)b.eq(t0[j],u0[j]);
   const t=t0.slice(0,W),u=u0.slice(0,W),s=b.free(),[x,y]=b.swap(s,t,u,mode);
   return {x,y,next:phaseStep(b,s,t,u,x,y,masks,prev,p,h,false)};
 }
 function basePair(b,x,y,masks,mode){
   const s=b.free(),out=b.swap(s,x,y,mode);
   for(const i of masks)b.emit("PHASE3",[s,x[i],y[i]]);
   return {out,base:s,control:{base:s}};
 }
 function inverse(b,x,c,mode){
   if(c.base!==undefined)return b.swap(c.base,x[0],x[1],mode);
   const h=x.length/2,t=[],u=[];
   for(let q=0;q<h;q++){const [a,z]=b.swap(c.b[q],x[2*q],x[2*q+1],mode);t.push(a);u.push(z);}
   const A=inverse(b,t,c.top,mode),B=inverse(b,u,c.bot,mode),out=[];
   for(let p=0;p<h;p++)out.push(...b.swap(c.a[p],A[p],B[p],mode));return out;
 }
 function maskedCheck(b,s,next){
   for(let p=next.length-1;p>=1;p--){
     const v=next[p];b.nand(s[p],b.eqConst(v,p));
     const w=Math.ceil(Math.log2(p)),delta=v.slice(0,w).map((x,j)=>(p>>j&1)?b.not(x):x);
     if(w)for(let i=0;i<p;i++){const hit=b.eqConst(next[i],p);next[i]=next[i].slice(0,w).map((x,j)=>b.xor(x,b.and(hit,delta[j])));}
   }b.pin(s[0],0);
 }
 function directInner(b,x,W,k,depth,masks,mode){
   const n=x.length,h=n/2,tag=k>=3,root=depth===0;
   if(n===2){const z=basePair(b,x[0],x[1],masks,mode);
     if(tag){z.out[0].push(z.base);z.out[1].push(b.not(z.base));}return z;}
   const s=[],t=[],u=[];let prev=[];
   for(let p=0;p<h;p++){
     const z=b.free(),[a,c]=b.swap(z,x[2*p],x[2*p+1],mode);s.push(z);
     prev=phaseStep(b,z,x[2*p],x[2*p+1],a,c,masks,prev,p,h,true);
     if(!root&&tag){a.push(z);c.push(b.not(z));}t.push(a);u.push(c);
   }
   const A=directInner(b,t,W,k,depth+1,masks,mode),B=directInner(b,u,W,k,depth+1,masks,mode);
   if(h===2){b.pin(s[0],0);b.emit("IMPLIES",[s[1],b.xor(A.base,B.base)]);}
   else maskedCheck(b,s,inverse(b,B.out.map(a=>a.slice(W+depth)),A.control,mode));
   const out=[],os=[];prev=[];
   for(let q=0;q<h;q++){
     const a=root?A.out[q].slice(0,W):A.out[q],c=root?B.out[q].slice(0,W):B.out[q],z=b.free(),[v,w]=b.swap(z,a,c,mode);os.push(z);
     prev=phaseStep(b,z,a,c,v,w,masks,prev,q,h,false);out.push(v,w);
   }return {out,control:{a:s,b:os,top:A.control,bot:B.control}};
 }
 function prune(b,y){
   const live=new Set([...b.inputs,...b.frees,...y.flat()]),keep=Array(b.g.length).fill(false);
   for(const g of b.g)if(!g.gen)g.a.forEach(x=>live.add(x));
   for(let i=b.g.length-1;i>=0;i--){const g=b.g[i],out=g.a[g.a.length-1];if(!g.gen||live.has(out)){keep[i]=true;g.a.forEach(x=>live.add(x));}}
   const c=new Builder(),map=new Map();for(let x=0;x<b.d.length;x++)if(live.has(x))map.set(x,c.sig());
   for(let i=0;i<b.g.length;i++)if(keep[i]){const g=b.g[i];c.emit(g.kind,g.a.map(x=>map.get(x)),g.gen);}
   c.inputs=b.inputs.map(x=>map.get(x));c.inputs.forEach(x=>c.port(x));
   c.frees=b.frees.map(x=>map.get(x));const out=y.map(a=>a.map(x=>map.get(x)));ports(c,out.flat());
   must(c.frees.length===b.frees.length,"prune frees");return {b:c,out};
 }
 function module(n,W,masks,mode){
   const b=new Builder(),x=Array.from({length:n},()=>open(b,W)),y=directInner(b,x,W,Math.log2(n),0,masks,mode).out;
   return prune(b,y);
 }
 function inline(b,x,masks,mode){
   const a=module(x.length,x[0].length,masks,mode),c=a.b,mp=new Map();
   const flat=x.flat();c.inputs.forEach((v,i)=>mp.set(v,flat[i]));
   for(let i=0;i<c.d.length;i++)if(!mp.has(i))mp.set(i,b.sig());
   for(const g of c.g)b.emit(g.kind,g.a.map(x=>mp.get(x)),g.gen);
   b.frees.push(...c.frees.map(x=>mp.get(x)));
   return a.out.map(a=>a.map(x=>mp.get(x)));
 }
 function route(b,x,masks,cut,mode,arm){
   const n=x.length,W=x[0].length,h=n/2;
   if(n<=cut)return inline(b,x,masks,mode);
   const w=Math.log2(h),t=[],u=[];let prev=[];
   for(let p=0;p<h;p++){const z=inPair(b,x[2*p],x[2*p+1],masks,prev,w,p,h,mode,arm);prev=z.next;t.push(z.t);u.push(z.u);}
   const childMasks=[...masks,W+(arm==="old"?w:0)],A=route(b,t,childMasks,cut,mode,arm),B=route(b,u,childMasks,cut,mode,arm),out=[];prev=[];
   for(let p=0;p<h;p++){const z=outPair(b,A[p],B[p],masks,prev,W,p,h,mode);prev=z.next;out.push(z.x,z.y);}
   return out;
 }
 function literal(n,W,K,cut,mode,arm){
   const b=new Builder(),x=Array.from({length:n},()=>open(b,W)),y=route(b,x,[],cut,mode,arm);
   ports(b,y.flat());for(let i=1;i<n;i++)b.pin(b.gt(y[i].slice(0,K),y[i-1].slice(0,K)),1);
   return {b,graph:b.graph()};
 }
 function gadgetIn(W,A,w,p,h,mode,arm,position){
   const b=new Builder(),masks=Array.from({length:A},(_,i)=>i),x=open(b,W),y=open(b,W);
   const prev=position==="first"?[]:open(b,A),pos=position==="first"?0:position==="last"?h-1:1;
   // p controls bound, pos controls prefix flow.
   const s=b.free(),[t,u]=b.swap(s,x,y,mode),r=b.freeWord(w),z=arm==="old"?b.free():r[0];
   bound(b,s,r,p,arm,z);b.emit("SIGN_BIT",[z]);
   const next=phaseStep(b,s,x,y,t,u,masks,prev,pos,h,true);
   const label=arm==="old"?[...r,z]:r;t.push(...label);u.push(...label);
   ports(b,t);ports(b,u);ports(b,next);return b.count();
 }
 function gadgetOut(W,A,w,h,mode,arm,position){
   const b=new Builder(),masks=Array.from({length:A},(_,i)=>i),P=W+w+(arm==="old"?1:0),t=open(b,P),u=open(b,P);
   const prev=position==="first"?[]:open(b,A),p=position==="first"?0:position==="last"?h-1:1;
   const z=outPair(b,t,u,masks,prev,W,p,h,mode);
   ports(b,z.x);ports(b,z.y);ports(b,z.next);return b.count();
 }
 function choose(n,k){let z=1;for(let i=1;i<=k;i++)z=z*(n-i+1)/i;return Math.round(z);}
 function inSum(W,A,w,h,mode,arm){
   let v=gadgetIn(W,A,w,0,h,mode,arm,"first")+gadgetIn(W,A,w,h-1,h,mode,arm,"last");
   for(let lo=0;lo<2;lo++)for(let j=0;j<w;j++){
     const rep=lo+2*(2**j-1),n=choose(w-1,j)-(lo===0&&j===0?1:0)-(lo===1&&j===w-1?1:0);
     if(n)v+=n*gadgetIn(W,A,w,rep,h,mode,arm,"middle");
   }return v;
 }
 function nodeCost(W,A,w,h,mode,arm){
   return inSum(W,A,w,h,mode,arm)+gadgetOut(W,A,w,h,mode,arm,"first")+gadgetOut(W,A,w,h,mode,arm,"last")+(h>2?(h-2)*gadgetOut(W,A,w,h,mode,arm,"middle"):0);
 }
 function directCost(n,W,A,mode){
   const key="direct:"+n+":"+mode;
   const z=memo(key,()=>{
     const cost=(W,A)=>module(n,W,Array.from({length:A},(_,i)=>i),mode).b.count();
     const a=cost(1,0),b=cost(2,0),c=cost(5,0),d=cost(1,1),e=cost(5,1),f=cost(5,2),slope=b-a,phase=d-a;
     must(c===a+4*slope&&e===c+phase&&f===c+2*phase,"direct affine");
     return {a,slope,phase};
   });return z.a+(W-1)*z.slope+A*z.phase;
 }
 function orderCost(n,K){const b=new Builder();b.pin(b.gt(open(b,K),open(b,K)),1);return (n-1)*(b.count()+2*K);}
 function count(n,W,K,cut,mode,arm){
   let m=n,P=W,A=0,total=0,meta=0,labels=0,levels=[];
   while(m>cut){const h=m/2,w=Math.log2(h),q=w+(arm==="old"?1:0),nodes=n/m;
     const g=nodes*nodeCost(P,A,w,h,mode,arm);total+=g;
     meta+=n/2*(2*Math.log2(m)-3)*q;labels+=n/2*q;
     levels.push({m,nodes,packet_bits:P,ancestor_masks:A,label_bits:q,gates:g});
     P+=q;A++;m/=2;
   }
   const g=n/m*directCost(m,P,A,mode);total+=g;levels.push({m,nodes:n/m,packet_bits:P,ancestor_masks:A,direct:g});
   const order=orderCost(n,K);return {total:total+order,routing:total,order,metadata_bit_switches_upper:meta,free_label_bits:labels,levels};
 }
 return {phaseStep,inPair,outPair,inline,nodeCost,directCost,orderCost};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeStudy};
