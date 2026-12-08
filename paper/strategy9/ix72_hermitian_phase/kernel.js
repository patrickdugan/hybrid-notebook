"use strict";
// IX-72a: original Hermitian gauge, word-parallel signed Pauli phase.
// Parent encoding: 0=I, 1=X, 2=Y, 3=Z. Domain: n<=15.
const EVEN=0x55555555;
function compile(gs,wide=true){
 const stride=wide?4:2, k=new Uint32Array(gs.length*stride);
 for(let i=0;i<gs.length;i++){
  const g=gs[i],l=g&EVEN,h=(g>>>1)&EVEN,j=i*stride;
  k[j]=l;k[j+1]=h;
  if(wide){k[j+2]=l&~h;k[j+3]=h&~l;}
 }
 return {k,stride};
}
function parity(v){v^=v>>>16;v^=v>>>8;v^=v>>>4;return (0x6996>>>(v&15))&1}
function countEven(v){
 // At entry only even bit positions can be set.
 v=(v&0x33333333)+((v>>>2)&0x33333333);
 return Math.imul((v+(v>>>4))&0x0f0f0f0f,0x01010101)>>>24;
}
function phase(K,i,p){
 const {k,stride}=K,j=i*stride,gl=k[j],gh=k[j+1],l=p&EVEN,h=(p>>>1)&EVEN;
 const gx=stride===4?k[j+2]:gl&~gh,gy=stride===4?k[j+3]:gh&~gl;
 const a=(l&gh)^(h&gl);
 const neg=a&((l&gx)^(h&gh)^gy);
 return (countEven(a)+2*parity(neg))&3;
}
function descriptor(p,r,ph,c,s){
 const comm=(ph&1)===0;
 return {left:comm||c!==0?p:-1,right:!comm&&s!==0?r:-1,kind:comm?0:ph===1?-1:1};
}
function node(K,i,g,p,c,s){return descriptor(p,g^p,phase(K,i,p),c,s)}
function rng(seed){return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0}}
function audit(parent){
 const random=rng(0xa1723c59),rows=[],rot=[[3,4],[-3,-4],[0,1],[-1,0],[0,-1]],counts={phase:0,descriptor:0};
 function check(n,g,p,Ks,i){
  const [r,ph]=parent.product(g,p,n);
  if(r!==(g^p))throw Error("parent XOR");
  const [c,s]=rot[(g^p)%rot.length],ref=descriptor(p,r,ph,c,s);
  for(const K of Ks){
   if(phase(K,i,p)!==ph)throw Error("phase "+[n,g,p,K.stride,ph]);
   const v=node(K,i,g,p,c,s);
   if(v.left!==ref.left||v.right!==ref.right||v.kind!==ref.kind)throw Error("descriptor");
   counts.phase++;counts.descriptor++;
  }
 }
 for(const n of [1,2,3,4]){
  const gs=Array.from({length:4**n},(_,i)=>i),Ks=[compile(gs),compile(gs,false)];
  for(let i=0;i<gs.length;i++)for(let p=0;p<gs.length;p++)check(n,gs[i],p,Ks,i);
  rows.push({n,mode:"exhaustive",pairs:gs.length**2});
 }
 for(const n of [8,15]){
  const gs=Array.from({length:256},()=>random()%(4**n)),Ks=[compile(gs),compile(gs,false)];
  for(let i=0;i<gs.length;i++)for(let j=0;j<128;j++)check(n,gs[i],random()%(4**n),Ks,i);
  rows.push({n,mode:"seeded",pairs:32768});
 }
 return {schema:"ix72-hermitian-phase-v1",rows,...counts,bytesPerGate:{compact:8,wide:16}};
}
function timing(parent){
 const random=rng(0x72ea92ab),rows=[],rot=[[3,4],[-3,-4],[0,1],[-1,0],[0,-1]];
 const now=()=>process.hrtime.bigint(),ms=t=>Number(t)/1e6;
 for(const n of [4,8,15])for(const support of ["dense","single"])for(const horizon of [8,128,2048]){
  const gs=Array.from({length:32},()=>support==="dense"?1+random()%(4**n-1):(1+random()%3)<<(2*(random()%n)));
  const ps=Array.from({length:horizon},()=>random()%(4**n)),names=["parent","compact","wide"];
  function sample(name){
   let hash=2166136261;const t=now(),K=name==="parent"?null:compile(gs,name==="wide"),setup=now()-t;
   for(let i=0;i<gs.length;i++){const g=gs[i],[c,s]=rot[i%rot.length];
    for(const p of ps){let v;if(K)v=node(K,i,g,p,c,s);else{const [r,ph]=parent.product(g,p,n);v=descriptor(p,r,ph,c,s)}
     hash=Math.imul(hash^v.left,16777619);hash=Math.imul(hash^v.right,16777619);hash=Math.imul(hash^v.kind,16777619);
    }
   }
   return {ms:ms(now()-t),setupMs:ms(setup),hash:hash>>>0};
  }
  const ref=sample("parent").hash,samples=Object.fromEntries(names.map(x=>[x,[]]));
  for(const a of names)for(let i=0;i<3;i++)if(sample(a).hash!==ref)throw Error("warm-up mismatch");
  for(let i=0;i<9;i++)for(let j=0;j<names.length;j++){const a=names[(i+j)%names.length],v=sample(a);if(v.hash!==ref)throw Error("timing mismatch");samples[a].push(v)}
  const median=x=>x.slice().sort((a,b)=>a-b)[4];
  rows.push({n,support,horizon,pairs:gs.length*ps.length,hash:ref,arms:names.map(name=>({name,medianMs:median(samples[name].map(s=>s.ms)),setupMedianMs:median(samples[name].map(s=>s.setupMs)),samples:samples[name]}))});
 }
 return {schema:"ix72-hermitian-phase-timing-v1",node:process.version,cpu:require("node:os").cpus()[0].model,rows};
}
module.exports={compile,phase,node,audit,timing};
if(require.main===module){
 const parent=require("../ix71_native_symplectic/journal");
 console.log(JSON.stringify(process.argv.includes("--timing")?timing(parent):audit(parent),null,2));
}
