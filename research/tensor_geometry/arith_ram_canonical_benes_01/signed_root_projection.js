"use strict";
// Rank-free signed cycle projection. Uses the existing trivalent Builder.
// Every physical tensor has entries in {-1,0,+1}; negative terms cancel
// invalid root guesses. The exact signed sum is 1, not witness uniqueness.
function makeStudy(Builder,wordMake){
 const must=(v,m)=>{if(!v)throw Error(m);};
 const bits=(v,w)=>Array.from({length:w},(_,i)=>Math.floor(v/2**i)%2);
 const fresh=b=>{const s=b.sig();b.emit("CONST0",[s],true);return s;};
 const discard=(b,x)=>b.emit("ONE",[x]);
 const ports=(b,x)=>x.forEach(v=>b.port(v));
 const open=(b,n)=>b.openWord(n);
 const states=(b,A,input,external)=>({prefix:Array.from({length:A},()=>external?b.open():fresh(b)),acc:Array.from({length:A},()=>external?b.open():fresh(b)),sel:input?(external?b.open():fresh(b)):null});
 const statePorts=(b,x,input)=>{ports(b,x.prefix);ports(b,x.acc);if(input)b.port(x.sel);};
 function rankFreeCheck(b,s,r,z,p){
   const w=r.length;
   if(p>=2**w)return;
   if(w===0){b.pin(s,0);b.pin(z,0);return;}
   b.pin(b.gt(r,b.conWord(p,w)),0);
   const root=b.eqConst(r,p);b.nand(root,s);b.nand(root,z);
 }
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
 function inPair(b,x,y,st,masks,w,p,mode){
   const s=b.free(),[t,u]=b.swap(s,x,y,mode),r=b.freeWord(w),z=b.free();
   rankFreeCheck(b,s,r,z,p);
   const next=advance(b,st,s,x,y,t,u,masks,true,z);
   t.push(...r,z);u.push(...r,z);return {t,u,next};
 }
 function outPair(b,t0,u0,st,masks,W,mode){
   for(let j=W;j<t0.length;j++)b.eq(t0[j],u0[j]); // root and selected mask equal
   const t=t0.slice(0,W),u=u0.slice(0,W),s=b.free(),[x,y]=b.swap(s,t,u,mode);
   return {x,y,next:advance(b,st,s,t,u,x,y,masks,false,null)};
 }
 function basePair(b,x,y,masks,mode){
   const s=b.free(),out=b.swap(s,x,y,mode);
   return {out,parity:masks.map(i=>b.and(s,b.and(x[i],y[i])))};
 }
 function route(b,x,masks,cap,mode){
   const n=x.length,W=x[0].length,A=masks.length;
   if(n===2)return basePair(b,x[0],x[1],masks,mode);
   const h=n/2,w=Math.min(Math.log2(h),cap),t=[],u=[];
   let si=states(b,A,true,false);
   for(let p=0;p<h;p++){const z=inPair(b,x[2*p],x[2*p+1],si,masks,w,p,mode);t.push(z.t);u.push(z.u);si=z.next;}
   const childMasks=[...masks,W+w],a=route(b,t,childMasks,cap,mode),c=route(b,u,childMasks,cap,mode);
   let so=states(b,A,false,false);const out=[];
   for(let q=0;q<h;q++){const z=outPair(b,a.out[q],c.out[q],so,masks,W,mode);out.push(z.x,z.y);so=z.next;}
   si.prefix.forEach(s=>discard(b,s));so.prefix.forEach(s=>discard(b,s));
   const parity=masks.map((_,j)=>b.xor(b.xor(si.acc[j],so.acc[j]),b.xor(a.parity[j],c.parity[j])));
   b.emit("SIGN_BIT",[b.xor(si.sel,b.xor(a.parity[A],c.parity[A]))]);
   return {out,parity};
 }
 function strict(b,out,K){for(let j=1;j<out.length;j++)b.pin(b.gt(out[j].slice(0,K),out[j-1].slice(0,K)),1);}
 function literal(n,W,K,cap,mode){
   const b=new Builder(),x=Array.from({length:n},()=>open(b,W)),y=route(b,x,[],cap,mode).out;
   ports(b,y.flat());strict(b,y,K);return {b,graph:b.graph()};
 }
 function gadgetIn(W,masks,w,p,mode){
   const b=new Builder(),x=open(b,W),y=open(b,W),s=states(b,masks.length,true,true);
   const z=inPair(b,x,y,s,masks,w,p,mode);ports(b,z.t);ports(b,z.u);statePorts(b,z.next,true);return b.count();
 }
 function gadgetOut(W,masks,w,mode){
   const b=new Builder(),t=open(b,W+w+1),u=open(b,W+w+1),s=states(b,masks.length,false,true);
   const z=outPair(b,t,u,s,masks,W,mode);ports(b,z.x);ports(b,z.y);statePorts(b,z.next,false);return b.count();
 }
 function gadgetBase(W,masks,mode){
   const b=new Builder(),x=open(b,W),y=open(b,W),z=basePair(b,x,y,masks,mode);ports(b,z.out.flat());ports(b,z.parity);return b.count();
 }
 function cmp(K){const b=new Builder();b.pin(b.gt(open(b,K),open(b,K)),1);return b.count();}
 const choose=(n,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(n-i+1)/i;return Math.round(r);};
 function pairSum(h,W,masks,w,mode){
   const B=2**w;
   if(w===0)return gadgetIn(W,masks,w,0,mode)+(h-1)*gadgetIn(W,masks,w,1,mode);
   let z=0;
   for(let lo=0;lo<2;lo++)for(let j=0;j<w;j++){
     const p=lo+2*(2**j-1);z+=choose(w-1,j)*gadgetIn(W,masks,w,p,mode);
   }
   if(h>B)z+=(h-B)*gadgetIn(W,masks,w,B,mode);
   return z;
 }
 function count(n,W,K,cap,mode){
   let m=n,P=W,masks=[],total=0,meta=0,labels=0,levels=[];
   while(m>2){const h=m/2,w=Math.min(Math.log2(h),cap),A=masks.length,nodes=n/m;
     // Input and output parity seeds, discarded prefixes, XOR combination,
     // and the local SIGN_BIT contraction.
     const glue=4*A+1+2*A+3*A+3;
     const local=pairSum(h,P,masks,w,mode)+h*gadgetOut(P,masks,w,mode)+glue;
     const g=nodes*local;total+=g;levels.push({m,nodes,w,ancestor_masks:A,packet_bits:P,gates:g});
     meta+=n/2*(2*Math.log2(m)-3)*(w+1);labels+=n/2*(w+1);
     masks.push(P+w);P+=w+1;m/=2;
   }
   const g=n/2*gadgetBase(P,masks,mode);total+=g;levels.push({m:2,nodes:n/2,w:0,ancestor_masks:masks.length,packet_bits:P,gates:g});
   const order=(n-1)*(cmp(K)+2*K);return {routing:total,order,total:total+order,metadata_bit_switches:meta,free_root_mask_bits:labels,levels};
 }
 function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
 // p is source->destination; input records equal destination keys.
 function pathData(p,c){
   const h=p.length/2,top=[],bot=[];
   for(let i=0;i<h;i++){top[i]=Math.floor(p[2*i+c.a[i]]/2);bot[i]=Math.floor(p[2*i+1-c.a[i]]/2);}
   return {top,bot};
 }
 function covered(p,c,cap){if(p.length===2)return true;
   if(c.labels.some(([r])=>r>=2**cap))return false;
   const {top,bot}=pathData(p,c);return covered(top,c.top,cap)&&covered(bot,c.bot,cap);
 }
 function witness(p,c,cap,edit=null,depth=0){
   if(p.length===2)return [c.s];
   const h=p.length/2,w=Math.min(Math.log2(h),cap),a=[];
   for(let i=0;i<h;i++){let r=c.labels[i][0],z=0;
     if(edit&&depth===0&&r===edit.old){r=edit.root;z=edit.mask;}
     a.push(c.a[i],...bits(r,w),z);
   }
   const {top,bot}=pathData(p,c);
   return [...a,...witness(top,c.top,cap,null,depth+1),...witness(bot,c.bot,cap,null,depth+1),...c.b];
 }
 // Independent parity oracle on selected packets. The recursive calculation
 // uses local switch crossings and fixed split/merge shuffle parity.
 function invParity(a){let v=0;for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(a[i]>a[j])v^=1;return v;}
 function restricted(c,items){
   const n=items.length;if(n===2)return {out:c.s?[items[1],items[0]]:items.slice(),parity:c.s&&items[0]!==null&&items[1]!==null?1:0};
   const h=n/2,t=[],u=[];let v=0,prev=0;
   for(let i=0;i<h;i++){let x=items[2*i],y=items[2*i+1];if(c.a[i]){if(x!==null&&y!==null)v^=1;[x,y]=[y,x];}
     if(x!==null)v^=prev;if(y!==null)prev^=1;t.push(x);u.push(y);}
   const a=restricted(c.top,t),b=restricted(c.bot,u);v^=a.parity^b.parity;prev=0;const out=[];
   for(let i=0;i<h;i++){let x=a.out[i],y=b.out[i];if(x!==null)v^=prev;if(y!==null)prev^=1;
     if(c.b[i]){if(x!==null&&y!==null)v^=1;[x,y]=[y,x];}out.push(x,y);}
   return {out,parity:v};
 }
 function run(prior){
   let literalChecks=0,classes=0;
   for(const mode of ["mux","xor"])for(const n of [2,4,8,16])for(const W of [Math.log2(n),Math.log2(n)+5])for(const cap of [0,1,32]){
     const K=Math.log2(n),a=literal(n,W,K,cap,mode),m=count(n,W,K,cap,mode);
     must(a.graph.g.length===m.total,"literal "+JSON.stringify({n,W,cap,mode,literal:a.graph.g.length,model:m.total}));literalChecks++;
   }
   // Independent check of popcount classes: two constants' incidences
   // depend on bit0 and upper-bit popcount; all remaining gates are fixed.
   for(const mode of ["mux","xor"])for(let w=1;w<=6;w++){
     let sum=0;for(let p=0;p<2**w;p++)sum+=gadgetIn(7,[5],w,p,mode);
     must(sum===pairSum(2**w,7,[5],w,mode),"input classes");classes++;
   }
   const exact4={};
   for(const mode of ["mux","xor"])for(const cap of [0,32]){
     const a=literal(4,2,2,cap,mode);let pos=0,neg=0,assign=0,accepted=0,rejected=0;
     for(const p of perms(4)){const c=wordMake(p),expected=covered(p,c,cap)?1:0;let z=0;
       const input=p.flatMap(x=>bits(x,2));for(let m=0;m<2**a.b.frees.length;m++){const v=a.b.evaluate(input,m,a.graph);assign++;z+=v;if(v===1)pos++;if(v===-1)neg++;}
       must(z===expected,"signed n4 "+p+" "+z);if(z===1)accepted++;else rejected++;
     }
     exact4[mode+":"+cap]={accepted,rejected,positive_terms:pos,negative_terms:neg,assignments:assign};
   }
   let parity4=0,parity8=0,cover8=[0,0,0],n8=0,inheritance=null;
   for(const n of [4,8])for(const p of perms(n)){
     const c=wordMake(p);
     if(n===8){n8++;for(let k=0;k<3;k++)if(covered(p,c,k))cover8[k]++;
       if(!inheritance){const {top}=pathData(p,c);for(let i=0;i<top.length;i+=2){
         // A child input pair can join distinct parent cycle roots.
         if(c.labels[i][0]!==c.labels[i+1][0]){inheritance={permutation:p,child_pair:i/2,parent_roots:[c.labels[i][0],c.labels[i+1][0]],child_top_permutation:top};break;}
       }}
     }
     const masks=n===4?Array.from({length:16},(_,i)=>i):[0,1,0x55,0xA6,255];
     for(const m of masks){const items=Array.from({length:n},(_,i)=>(m>>i)&1?i:null);
       const z=restricted(c,items),q=Array(n);p.forEach((j,i)=>q[j]=items[i]);
       must(JSON.stringify(z.out)===JSON.stringify(q)&&z.parity===invParity(q.filter(x=>x!==null)),"restricted parity");
       if(n===4)parity4++;else parity8++;
     }
   }
   // n=8 physical tensors, canonical labels and cancellation pairs at
   // a top cycle with nonzero minimum root. Other labels remain fixed.
   let honest8=0,cancel8=0;const a=literal(8,3,3,32,"xor");
   for(const p of perms(8)){const c=wordMake(p),input=p.flatMap(x=>bits(x,3)),w=witness(p,c,32);
     must(w.length===a.b.frees.length&&a.b.evaluate(input,w,a.graph)===1,"n8 honest");honest8++;
     const r=c.labels.find(([r])=>r>0)?.[0];
     if(r!==undefined){const x=witness(p,c,32,{old:r,root:0,mask:0}),y=witness(p,c,32,{old:r,root:0,mask:1});
       must(a.b.evaluate(input,x,a.graph)===1&&a.b.evaluate(input,y,a.graph)===-1,"n8 cancellation pair");cancel8++;}
     if(honest8===256)break;
   }
   const rows=prior.matched_g7_model.map(row=>{
     const {n,W,K}=row,out={n,W,K};
     for(const mode of ["mux","xor"]){const f=count(n,W,K,32,mode),q=row[mode],g=f.total+row.parent_common_model;out[mode]={signed_composite:g,prior_canonical:q.canonical_composite,prior_bitonic:q.bitonic_composite,ratio_bitonic_signed:q.bitonic_composite/g,ratio_prior_canonical_signed:q.canonical_composite/g,metadata_bit_switches:f.metadata_bit_switches,free_root_mask_bits:f.free_root_mask_bits,routing_gate_model:f};}
     const limited=count(n,W,K,1,"xor");out.cap1_xor={promise_only:true,gate_model:limited.total+row.parent_common_model,metadata_bit_switches:limited.metadata_bit_switches};return out;
   });
   return {status:"RANK_FREE_SIGNED_PROJECTION_PASS",literal_count_checks:literalChecks,input_class_checks:classes,exact_n4:exact4,restricted_parity:{n4:parity4,n8:parity8},n8:{all_permutations:n8,coverage_by_root_bits_0_1_2:cover8,physical_honest:honest8,physical_cancellation_pairs:cancel8,parent_root_inheritance_counterexample:inheritance},matched_g7:rows,scope:"Exact signed sum; not parsimonious. Literal graphs up to n=16; large n composite counts inherited common RAM terms. Bounded-root promise only for O(n log^2 n) metadata; unrestricted root fields still O(n log^3 n)."};
 }
 return {run,literal,count};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeStudy};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder}=require("./trivalent_preflight.js"),{make}=require("./preflight.js");
 console.log(JSON.stringify(makeStudy(Builder,make).run(JSON.parse(fs.readFileSync(__dirname+"/TRIVALENT_RECEIPT.json","utf8"))),null,2));
}
