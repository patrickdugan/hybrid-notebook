"use strict";
// Exact affine ellipsoid invariants. Rational strings or safe integers only.
const assert=(b,m="assertion")=>{if(!b)throw Error(m)};
const gcd=(a,b)=>b===0n?a:gcd(b,a%b);
function Q(x,y=undefined){
  if(y===undefined){if(typeof x==="number")assert(Number.isSafeInteger(x));const z=String(x).split("/");assert(z.length<=2);x=BigInt(z[0]);y=z.length===2?BigInt(z[1]):1n}
  assert(y!==0n);if(y<0n){x=-x;y=-y}
  const d=gcd(x<0n?-x:x,y);return [x/d,y/d];
}
const add=(a,b)=>Q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
const neg=a=>[-a[0],a[1]];
const sub=(a,b)=>add(a,neg(b));
const mul=(a,b)=>Q(a[0]*b[0],a[1]*b[1]);
const div=(a,b)=>Q(a[0]*b[1],a[1]*b[0]);
const cmp=(a,b)=>{const x=sub(a,b)[0];return x<0n?-1:x>0n?1:0};
const str=a=>a[0]+"/"+a[1];
const z=()=>Q(0);
const dot=(a,b)=>{assert(a.length===b.length);return a.reduce((s,x,i)=>add(s,mul(x,b[i])),z())};
const trans=A=>A[0].map((_,i)=>A.map(row=>row[i]));
const mm=(A,B)=>A.map(row=>trans(B).map(col=>dot(row,col)));
const mv=(A,x)=>A.map(row=>dot(row,x));
const scale=(A,x)=>A.map(row=>row.map(y=>mul(x,y)));
const vadd=(a,b)=>a.map((x,i)=>add(x,b[i]));
const vsub=(a,b)=>a.map((x,i)=>sub(x,b[i]));
const msub=(A,B)=>A.map((row,i)=>vsub(row,B[i]));
const block=(A,b,c)=>A.map((row,i)=>row.concat([b[i]])).concat([b.concat([c])]);
function positive(A,strict=false){
  assert(A.length>0&&A.every(row=>row.length===A.length));
  assert(A.every((row,i)=>row.every((x,j)=>cmp(x,A[j][i])===0)),"nonsymmetric");
  A=A.map(row=>row.slice());
  while(A.length){
    const p=A[0][0];if(p[0]<0n||strict&&p[0]===0n)return false;
    if(p[0]===0n){if(A[0].some(x=>x[0]!==0n))return false;A=A.slice(1).map(row=>row.slice(1));continue}
    A=A.slice(1).map(row=>row.slice(1).map((x,j)=>sub(x,div(mul(row[0],A[0][j+1]),p))));
  }
  return true;
}
const vec=x=>x.map(v=>Q(v));
const mat=x=>x.map(vec);
function verify(p,w){
  const n=p.dimension,m=p.vertices.length;
  assert(n>=1&&m>=1&&w.ellipsoids.length===m&&w.edgeMultipliers.length===p.edges.length&&w.terminalMultipliers.length===m);
  const E=w.ellipsoids.map(x=>{const c=vec(x.center),P=mat(x.metric);
    assert(c.length===n&&P.length===n&&P.every(r=>r.length===n)&&positive(P,true));
    return {c,P};
  });
  const L=Q(w.upper);
  const initial=vec(p.initial.state),e=E[p.initial.vertex],u=vsub(initial,e.c);
  assert(initial.length===n&&cmp(dot(u,mv(e.P,u)),Q(1))<=0,"initial outside");
  for(let k=0;k<p.edges.length;k++){
    const edge=p.edges[k],A=mat(edge.A),b=vec(edge.b),a=E[edge.source],c=E[edge.target],l=Q(w.edgeMultipliers[k]);
    assert(A.length===n&&A.every(row=>row.length===n)&&b.length===n&&l[0]>=0n);
    const d=vsub(vadd(mv(A,a.c),b),c.c);
    const PA=mm(c.P,A);
    const H=msub(scale(a.P,l),mm(trans(A),PA));
    const v=mv(trans(A),mv(c.P,d)).map(neg);
    const s=sub(sub(Q(1),l),dot(d,mv(c.P,d)));
    assert(positive(block(H,v,s)),"edge containment "+k);
  }
  for(let k=0;k<m;k++){
    const t=p.vertices[k].terminal;
    if(t===null){assert(w.terminalMultipliers[k]===null);continue}
    const l=vec(t.linear),c=Q(t.offset),eta=Q(w.terminalMultipliers[k]);
    assert(l.length===n&&eta[0]>=0n);
    const A=scale(E[k].P,eta),b=l.map(x=>mul(Q("-1/2"),x));
    const d=sub(sub(sub(L,c),dot(l,E[k].c)),eta);
    assert(positive(block(A,b,d)),"terminal bound "+k);
  }
  assert(L[0]>=0n,"abort reward zero");
  let x=initial,v=p.initial.vertex;
  for(const k of w.lowerPath){const edge=p.edges[k];assert(edge.source===v);x=vadd(mv(mat(edge.A),x),vec(edge.b));v=edge.target}
  const t=p.vertices[v].terminal;assert(t!==null);
  const f=add(dot(vec(t.linear),x),Q(t.offset));assert(cmp(f,L)<=0);
  return {lower:str(f),upper:str(L),gap:str(sub(L,f)),edgeChecks:p.edges.length,terminalChecks:p.vertices.filter(x=>x.terminal!==null).length};
}
function exactTests(){
  const p={dimension:2,vertices:[{terminal:{offset:"1/2",linear:[0,"1/2"]}}],
    initial:{vertex:0,state:[1,0]},edges:[{source:0,target:0,A:[[0,-2],["1/2",0]],b:[0,0]}]};
  const w={ellipsoids:[{center:[0,0],metric:[[1,0],[0,4]]}],edgeMultipliers:[1],terminalMultipliers:["1/8"],upper:"3/4",lowerPath:[0]};
  const result=verify(p,w);assert(result.lower==="3/4"&&result.gap==="0/1");
  let tests=["noncontractive anisotropic rotation"];
  function reject(name,pp,ww){let bad=false;try{verify(pp,ww)}catch(e){bad=true}assert(bad,name);tests.push(name)}
  reject("too-small upper",p,{...w,upper:"74/100"});
  reject("invalid transition",{...p,edges:[{...p.edges[0],A:[[0,-3],["1/2",0]]}]},w);
  reject("initial outside",{...p,initial:{vertex:0,state:[2,0]}},w);
  reject("indefinite metric",p,{...w,ellipsoids:[{center:[0,0],metric:[[1,2],[2,1]]}]});
  assert(positive(mat([[0,0],[0,1]])));assert(!positive(mat([[0,1],[1,0]])));tests.push("zero pivot PSD control");
  return {tests,fixture:{problem:p,witness:w,result},scope:"sufficient rational LMI containment; affine state model, not a quantum channel realization"};
}
const api={verify,exactTests};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(exactTests(),null,2));
