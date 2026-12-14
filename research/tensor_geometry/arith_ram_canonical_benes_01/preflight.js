"use strict";
// Canonical recursive Benes routing: local cycle-root/rank certificates.
// No global lookup or cycle computation in verify(); only local checks and
// packet routing through the certified switches. This is a word-level model.
function power(n){return n>=2&&(n&(n-1))===0;}
function demand(p){if(!power(p.length)||new Set(p).size!==p.length||p.some(x=>!Number.isInteger(x)||x<0||x>=p.length))throw Error("permutation");}
function make(p){
  demand(p);const n=p.length;if(n===2)return {s:p[0]};
  const h=n/2,inv=Array(n);p.forEach((v,i)=>inv[v]=i);
  const color=Array(n).fill(-1),labels=Array(h);
  for(let root=0;root<h;root++){
    if(color[2*root]!==-1)continue;
    let red=2*root,rank=0;
    do{
      const pair=red>>1,blue=red^1;
      if(color[red]!==-1||color[blue]!==-1)throw Error("cycle");
      color[red]=0;color[blue]=1;labels[pair]=[root,rank++];
      red=inv[p[red]^1]^1;
    }while(red!==2*root);
  }
  const a=[],b=[],top=[],bot=[];
  for(let i=0;i<h;i++){a[i]=color[2*i];b[i]=color[inv[2*i]];
    top[i]=p[2*i+a[i]]>>1;bot[i]=p[2*i+1-a[i]]>>1;}
  return {a,b,labels,top:make(top),bot:make(bot)};
}
function bit(x){return x===0||x===1;}
function route(items,c,check){
  const n=items.length,h=n/2;
  if(n===2){if(!bit(c.s))throw Error("base switch");return c.s?[items[1],items[0]]:items.slice();}
  if(!Array.isArray(c.a)||!Array.isArray(c.b)||c.a.length!==h||c.b.length!==h||!c.a.every(bit)||!c.b.every(bit))throw Error("switches");
  if(check&&(!Array.isArray(c.labels)||c.labels.length!==h))throw Error("label length");
  const t=[],u=[];
  for(let i=0;i<h;i++){
    const a=c.a[i],l=check?c.labels[i]:null;
    if(check){
      if(!Array.isArray(l)||l.length!==2||!l.every(Number.isInteger))throw Error("label encoding");
      const [r,d]=l;
      if(r<0||r>i||d<0||d>=h||(d===0)!==(i===r)||(i===r&&a!==0))throw Error("input root/rank");
    }
    t[i]={item:items[2*i+a],label:l};u[i]={item:items[2*i+1-a],label:l};
  }
  const x=route(t,c.top,check),y=route(u,c.bot,check),out=Array(n);
  for(let q=0;q<h;q++){
    if(check){const [r,d]=x[q].label,[s,e]=y[q].label;
      if(r!==s||(e!==0&&e!==d+1))throw Error("output cycle edge");}
    const b=c.b[q];out[2*q+b]=x[q].item;out[2*q+1-b]=y[q].item;
  }return out;
}
function verify(p,c){try{demand(p);const out=route(p.map((_,i)=>i),c,true);
  return out.every((i,j)=>p[i]===j);}catch(e){return false;}}
function clone(x){return JSON.parse(JSON.stringify(x));}
function* permutations(n){const a=Array.from({length:n},(_,i)=>i);
  function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}
  yield*rec(0);}
function preflight(){
  const check=(x,m)=>{if(!x)throw Error(m);};
  let valid4=0,raw4=0,identityRaw=0,identityCanonical=0;
  const counts=new Map();
  // ALL 64 switch vectors, ALL 16 possible fixed-width root/rank labels.
  for(let mask=0;mask<64;mask++){
    const b=i=>(mask>>i)&1;
    const c={a:[b(0),b(1)],b:[b(4),b(5)],top:{s:b(2)},bot:{s:b(3)}};
    const o=route([0,1,2,3],c,false),p=Array(4);
    o.forEach((v,i)=>p[v]=i);raw4++;if(p.join()==="0,1,2,3")identityRaw++;
    for(let m=0;m<16;m++){
      c.labels=[[(m>>0)&1,(m>>1)&1],[(m>>2)&1,(m>>3)&1]];
      if(verify(p,c)){valid4++;counts.set(p.join(),1+(counts.get(p.join())||0));
        if(p.join()==="0,1,2,3")identityCanonical++;}
    }
  }
  check(raw4===64&&valid4===24&&counts.size===24&&[...counts.values()].every(x=>x===1),"exhaustive 4");
  check(identityRaw===4&&identityCanonical===1,"identity multiplicity");
  let n8=0,mut=0;
  for(const p of permutations(8)){
    const c=make(p);check(verify(p,c),"8 permutation");n8++;
    // Alter each root/rank bit in the top-level certificate for this permutation.
    for(let i=0;i<4;i++)for(let j=0;j<2;j++)for(let bit=0;bit<2;bit++){
      const a=clone(c);a.labels[i][j]^=1<<bit;
      check(!verify(p,a),"8 bad label accepted");mut++;
    }
  }
  check(n8===40320,"8 coverage");
  const sizes=[];
  for(let k=2;k<=16;k++){
    const n=2**k,sw=n*(2*k-1)/2;
    const meta=n*(k-1)*k*(4*k-5)/6;
    let direct=0,free=0;
    for(let l=2;l<=k;l++){
      direct+=n*(2*l-3)*(l-1);
      free+=n*(l-1);
    }
    check(meta===direct&&free===n*k*(k-1)/2,"cost");
    sizes.push({n,k,switches:sw,metadata_bit_switches:meta,free_label_bits:free});
  }
  return {status:"FINITE_PREFLIGHT_PASS",exhaustive_n4:{switch_assignments:raw4,label_assignments_per_switch:16,accepted:valid4,distinct_permutations:counts.size,identity_raw:identityRaw,identity_certified:identityCanonical},n8:{permutations_verified:n8,top_level_single_bit_label_mutations_rejected:mut},costs:sizes,limits:"Word-level verifier; fixed-width canonical schema assumed; n=8 exhaustive permutations, not exhaustive switch/label assignments. No trivalent gate compilation or Lean yet."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={make,verify,preflight};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(preflight(),null,2));
