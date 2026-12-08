"use strict";
// Pullback convention: P -> U† P U. Weyl labels i^k X^x Z^z.
// Exact matrix certification is intentionally limited to n<=5.
const MAX_N=5,MAX_GATES=128;
class Unsupported extends Error{}
function need(x,m){if(!x)throw Error(m)}
const bit=(x,q)=>(x>>>q)&1,mask=q=>1<<q,parity=x=>{let p=0;while(x){p^=1;x&=x-1}return p};
const phase=k=>((k%4)+4)%4;
function normalize(n,c){
 need(Array.isArray(c),"circuit must be an array");if(c.length>MAX_GATES)throw new Unsupported("circuit length cap");
 const out=[],single=new Set(["h","s","sdg","x","y","z","sx","sxdg","id"]),double=new Set(["cx","cz","swap"]);
 const qok=q=>Number.isInteger(q)&&q>=0&&q<n;
 for(const g of c){
  need(Array.isArray(g)&&typeof g[0]==="string","malformed gate");
  const [op,a,b]=g;
  if(!single.has(op)&&!double.has(op)&&op!=="rz90")throw new Unsupported("unsupported operation: "+op);
  if(single.has(op)){need(g.length===2&&qok(a),"invalid one-qubit gate");if(op==="id")continue;if(op==="sx"||op==="sxdg")out.push(["h",a],[op==="sx"?"s":"sdg",a],["h",a]);else out.push(g.slice())}
  else if(double.has(op)){need(g.length===3&&qok(a)&&qok(b)&&a!==b,"invalid two-qubit gate");if(op==="cx")out.push(g.slice());else if(op==="cz")out.push(["h",b],["cx",a,b],["h",b]);else out.push(["cx",a,b],["cx",b,a],["cx",a,b])}
  else {need(g.length===3&&qok(a),"invalid rz90");if(!Number.isSafeInteger(b))throw new Unsupported("rz90 requires integer quarter turns");const t=phase(b);if(t)out.push([t===1?"s":t===2?"z":"sdg",a])}
 }
 if(out.length>MAX_GATES)throw new Unsupported("expanded gate count cap");
 return out;
}
function step(g,p){
 const [op,a,b]=g;let {x,z,k}=p;const u=bit(x,a),v=bit(z,a);
 switch(op){
  case "h":if(u!==v){x^=mask(a);z^=mask(a)}k+=2*u*v;break;
  case "s":if(u)z^=mask(a);k+=3*u;break;
  case "sdg":if(u)z^=mask(a);k+=u;break;
  case "x":k+=2*v;break;
  case "z":k+=2*u;break;
  case "y":k+=2*(u^v);break;
  case "cx":if(u)x^=mask(b);if(bit(z,b))z^=mask(a);break;
  default:throw Error("internal gate");
 }
 return {x,z,k:phase(k)};
}
function pullback(c,p){for(let i=c.length-1;i>=0;i--)p=step(c[i],p);return p}
function generators(n){return [...Array.from({length:n},(_,q)=>({x:mask(q),z:0,k:0})),...Array.from({length:n},(_,q)=>({x:0,z:mask(q),k:0}))]}
function signature(n,c){return generators(n).map(p=>pullback(c,p))}
function equal(a,b){return a.x===b.x&&a.z===b.z&&a.k===b.k}
function hermitian(n,p){
 let ys=0,axes=[];for(let q=0;q<n;q++){const x=bit(p.x,q),z=bit(p.z,q);axes.push(x?(z?"Y":"X"):(z?"Z":"I"));ys+=x*z}
 const d=phase(p.k-ys);need(d===0||d===2,"non-Hermitian image");return {axes,sign:d===0?1:-1,pauli:[...axes].reverse().join("")};
}
function expectation(p,state){let v=p.sign;for(let q=0;q<p.axes.length;q++)if(p.axes[q]!=="I"){if(p.axes[q]!==state[q].axis)return 0;v*=state[q].eigenvalue}return v}
function prepare(state){const c=[];for(let q=0;q<state.length;q++){const a=state[q];if(a.eigenvalue===-1)c.push(["x",q]);if(a.axis==="X"||a.axis==="Y")c.push(["h",q]);if(a.axis==="Y")c.push(["s",q])}return c}
function witness(n,a,b,i){
 const A=hermitian(n,a),B=hermitian(n,b),state=A.axes.map((x,q)=>({axis:x==="I"?(B.axes[q]==="Z"?"X":"Z"):x,eigenvalue:1}));
 let left=expectation(A,state),right=expectation(B,state);
 if(left===right){const q=A.axes.findIndex((x,j)=>x!=="I"&&B.axes[j]==="I");need(q>=0,"witness construction");state[q].eigenvalue=-1;left=expectation(A,state);right=expectation(B,state)}
 need(left!==right,"witness does not distinguish");
 const generator=generators(n)[i];return {generatorIndex:i,observable:hermitian(n,generator).pauli,inputProductStateQ0First:state,preparation:prepare(state),originalExpectation:left,rewrittenExpectation:right,originalImage:A,rewrittenImage:B};
}
// Independently implement unnormalized Gaussian-integer matrices.
// H is [[1,1],[1,-1]], with squared norm scale 2. All other primitive gates are normalized.
const zero=()=>[0n,0n],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],neg=a=>[-a[0],-a[1]],mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],conj=a=>[a[0],-a[1]],norm=a=>a[0]*a[0]+a[1]*a[1],eq=(a,b)=>a[0]===b[0]&&a[1]===b[1],ipow=k=>[[1n,0n],[0n,1n],[-1n,0n],[0n,-1n]][phase(k)];
function apply(n,g,v){
 const [op,a,b]=g,m=mask(a);
 return Array.from({length:2**n},(_,i)=>{
  const x=bit(i,a),other=v[i^m],here=v[i];
  switch(op){
   case "h":return x?add(other,neg(here)):add(here,other);
   case "s":return x?mul([0n,1n],here):here;
   case "sdg":return x?mul([0n,-1n],here):here;
   case "x":return other;
   case "z":return x?neg(here):here;
   case "y":return mul(ipow(x?1:3),other);
   case "cx":return v[bit(i,a)?i^mask(b):i];
   default:throw Error("matrix gate");
  }
 });
}
function state(n,c,j){let v=Array.from({length:2**n},(_,i)=>i===j?[1n,0n]:zero());for(const g of c)v=apply(n,g,v);return v}
function matrix(n,c){return Array.from({length:2**n},(_,j)=>state(n,c,j))}
function scale(c){return 2n**BigInt(c.filter(g=>g[0]==="h").length)}
function pauliApply(n,p,v){return Array.from({length:2**n},(_,i)=>{const j=i^p.x;return mul(ipow(p.k+2*parity(p.z&j)),v[j])})}
function checkImages(n,c,s,M=matrix(n,c)){
 const G=generators(n);need(s.length===2*n,"signature size");
 for(let k=0;k<G.length;k++)for(let j=0;j<M.length;j++){
  const p=s[k],left=pauliApply(n,G[k],M[j]),factor=ipow(p.k+2*parity(p.z&j)),right=M[j^p.x].map(z=>mul(factor,z));
  need(left.every((z,i)=>eq(z,right[i])),"independent signed matrix check failed");
 }
 return 2*n*M.length;
}
function projective(n,a,b,A=matrix(n,a),B=matrix(n,b)){
 let col=-1,row=-1;for(let j=0;j<A.length&&col<0;j++){const i=A[j].findIndex(z=>norm(z)!==0n);if(i>=0){col=j;row=i}}
 need(col>=0,"zero matrix");const p=A[col][row],q=B[col][row];if(norm(q)===0n)return null;
 if(norm(p)*scale(b)!==norm(q)*scale(a))return null;
 for(let j=0;j<A.length;j++)for(let i=0;i<A.length;i++)if(!eq(mul(A[j][i],q),mul(B[j][i],p)))return null;
 return {column:col,row,originalPivot:p.map(String),rewrittenPivot:q.map(String),originalScale:String(scale(a)),rewrittenScale:String(scale(b))};
}
function actualExpectation(n,c,prep,p){const all=[...prep,...c],v=state(n,all,0),w=pauliApply(n,p,v),num=v.reduce((s,z,i)=>add(s,mul(conj(z),w[i])),zero()),d=scale(all);need(num[1]===0n&&num[0]%d===0n,"noninteger witness expectation");return Number(num[0]/d)}
function analyze(input){
 need(input&&Number.isInteger(input.n)&&input.n>0,"n must be positive integer");
 const n=input.n;if(n>MAX_N)return {status:"UNSUPPORTED",reason:"exact Lean matrix certificate supports 1.."+MAX_N+" qubits"};
 let a,b;try{a=normalize(n,input.original);b=normalize(n,input.rewritten)}catch(e){if(e instanceof Unsupported)return {status:"UNSUPPORTED",reason:e.message};throw e}
 const A=signature(n,a),B=signature(n,b),i=A.findIndex((p,j)=>!equal(p,B[j])),M=matrix(n,a),N=matrix(n,b);
 const checks=checkImages(n,a,A,M)+checkImages(n,b,B,N),base={n,original:a,rewritten:b,originalImages:A,rewrittenImages:B,generators:2*n,matrixColumnChecks:checks};
 if(i<0){const pivot=projective(n,a,b,M,N);need(pivot,"equal signed images but projective check failed");return {status:"EQUIVALENT_CANDIDATE",...base,pivot}}
 const w=witness(n,A[i],B[i],i),p=generators(n)[i];
 need(actualExpectation(n,a,w.preparation,p)===w.originalExpectation&&actualExpectation(n,b,w.preparation,p)===w.rewrittenExpectation,"independent counterexample check");
 need(projective(n,a,b,M,N)===null,"distinguished projective matrices");
 return {status:"COUNTEREXAMPLE_CANDIDATE",...base,witness:w};
}
module.exports={MAX_N,MAX_GATES,normalize,step,pullback,generators,signature,hermitian,analyze,checkImages,matrix,projective,actualExpectation};
