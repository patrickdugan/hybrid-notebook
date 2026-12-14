"use strict";
// Finite Jones trace and local twirl normalization checks, exact integers.
const ck=(x,m)=>{if(!x)throw Error(m)};
function gcd(a,b){if(a<0n)a=-a;if(b<0n)b=-b;while(b){let r=a%b;a=b;b=r}return a}
class Q{
 constructor(n,d=1n){n=BigInt(n);d=BigInt(d);ck(d!==0n,"denominator");if(d<0n){n=-n;d=-d}let g=gcd(n,d);this.n=n/g;this.d=d/g}
 add(x){return new Q(this.n*x.d+x.n*this.d,this.d*x.d)}
 sub(x){return new Q(this.n*x.d-x.n*this.d,this.d*x.d)}
 mul(x){return new Q(this.n*x.n,this.d*x.d)}
 div(x){return new Q(this.n*x.d,this.d*x.n)}
 eq(x){return this.n===x.n&&this.d===x.d}
 le(x){return this.n*x.d<=x.n*this.d}
 str(){return this.d===1n?String(this.n):this.n+"/"+this.d}
}
const q=(n,d=1)=>new Q(n,d);
function lcm(a,b){return a/gcd(a,b)*b}
function parity(x){let p=0;for(;x;x&=x-1)p^=1;return p}
function extract(x,mask,m){let a=0,b=1;for(let i=0;i<m;i++)if(mask&(1<<i)){if(x&(1<<i))a|=b;b<<=1}return a}
function seq(blocks){let a=[];for(let b=0;b<blocks.length;b++)for(let r=0;r<blocks[b][0];r++)for(let s=0;s<blocks[b][1];s++)a.push([b,r,s]);return a}
function make(m,blocks,map=seq(blocks)){
 const D=1<<m,N=D*D,key=(b,r,s)=>b+":"+r+":"+s,inv=new Map(map.map((a,i)=>[key(...a),i]));
 ck(blocks.reduce((a,[r,s])=>a+r*s,0)===D&&map.length===D&&inv.size===D,"block map");
 const L=Number(blocks.reduce((a,[r,s])=>lcm(a,BigInt(s)),1n));
 const W=Number(blocks.reduce((a,[r,s])=>lcm(a,BigInt(D*r)),1n));
 const weights=map.map(([b])=>blocks[b][1]*(W/(D*blocks[b][0])));
 ck(weights.every(Number.isInteger),"trace grid");
 const E=new Int32Array(N*N),triples=[];
 for(let i=0;i<D;i++)for(let j=0;j<D;j++){
  let [b,r,s]=map[i],[bb,rr,ss]=map[j];
  if(b!==bb||s!==ss)continue;
  let mult=blocks[b][1];
  for(let z=0;z<mult;z++){
   let a=inv.get(key(b,r,z))*D+inv.get(key(b,rr,z)),c=i*D+j,v=L/mult;
   E[a*N+c]=v;triples.push([a,c,v])
  }
 }
 let I=blocks.reduce((a,[r,s])=>a+s*s,0),dim=blocks.reduce((a,[r,s])=>a+r*r,0);
 function tr(A,den){let z=0n;for(let i=0;i<N;i++)z+=BigInt(weights[i%D])*BigInt(A[i*N+i]);return q(z,BigInt(W)*BigInt(den))}
 function ip(A,da,B,db){let z=0n;for(let i=0;i<N;i++)for(let j=0;j<N;j++)z+=BigInt(weights[i%D])*BigInt(A[i*N+j])*BigInt(B[j*N+i]);return q(z,BigInt(W)*BigInt(da)*BigInt(db))}
 ck(tr(E,L).eq(q(1))&&ip(E,L,E,L).eq(q(1)),"Jones projection trace");
 const edges=Array.from({length:N},()=>[]);for(const [a,b,v] of triples)edges[a].push([b,v]);
 let E2=new Int32Array(N*N);for(const [a,b,v] of triples)for(const [c,w] of edges[b])E2[a*N+c]+=v*w;
 for(let i=0;i<E.length;i++)ck(E2[i]===L*E[i],"e projection");
 const Id=new Int32Array(N*N);for(let i=0;i<N;i++)Id[i*N+i]=1;
 ck(tr(Id,1).eq(q(I)),"basic index");
 function words(bits){let a=[],lim=1<<bits;for(let x=0;x<lim;x++)for(let z=0;z<lim;z++)a.push([x,z]);return a}
 function norm(x,z){let v=new Int32Array(N),u=new Int32Array(N);for(let i=0;i<D;i++)v[(i^x)*D+i]=parity(i&z)?-1:1;for(const [a,b,s] of triples)u[a]+=s*v[b];let dot=0,sq=0;for(let i=0;i<N;i++){dot+=v[i]*u[i];sq+=u[i]*u[i]}ck(sq===L*dot,"expectation norm");return q(sq,D*L*L)}
 function twirl(bits){
  let ws=words(bits),F=new Int32Array(N*N),den=L*ws.length,direct=q(0);
  for(const [x,z] of ws){
   direct=direct.add(norm(x,z));for(const [a,b,v] of triples){
    let i=Math.floor(a/D),j=Math.floor(b/D),u=(i^x)*D+a%D,w=(j^x)*D+b%D;
    F[u*N+w]+=(parity((i^j)&z)?-1:1)*v
   }
  }
  direct=direct.div(q(ws.length));
  let d=ip(E,L,F,den);
  ck(d.eq(direct)&&ip(F,den,F,den).eq(direct)&&tr(F,den).eq(q(1))&&q(1,I).le(d),"twirl norm trace");
  for(let b=0;b<bits;b++)for(let i=0;i<N;i++)for(let j=0;j<N;j++){
   let a=Math.floor(i/D),c=Math.floor(j/D),x=1<<b;
   if((a^c)&x)ck(F[i*N+j]===0,"Z invariance");
   ck(F[i*N+j]===F[((a^x)*D+i%D)*N+((c^x)*D+j%D)],"X invariance")
  }
  return {F,den,d}
 }
 function frame(ws){let s=q(0),orth=true;for(let i=0;i<ws.length;i++)for(let j=0;j<ws.length;j++){let a=norm(ws[i][0]^ws[j][0],ws[i][1]^ws[j][1]);s=s.add(a);if(!a.eq(q(+(i===j))))orth=false}let lower=q(ws.length**2).div(s);ck(lower.le(q(I)),"module-frame lower");return {unitaries:ws.length,orthonormal_N_module:orth,certified_index_lower:lower.str()}}
 return {D,I,dim,twirl,ip,words,frame}
}
function run(name,m,blocks,map,frame){
 let a=make(m,blocks,map),rows=[],old;
 for(let b=0;b<=m;b++){let t=a.twirl(b);if(old){ck(t.d.le(old.d),"nested monotonicity");let c=a.ip(old.F,old.den,t.F,t.den);ck(c.eq(t.d),"nested cross term");ck(old.d.add(t.d).sub(c.mul(q(2))).eq(old.d.sub(t.d)),"Pythagoras")}rows.push({local_qubits:b,density:t.d.str()});old=t}
 ck(old.d.eq(q(a.dim,a.D*a.D)),"full finite density");return {name,dimension:a.D,index:a.I,subalgebra_dimension:a.dim,rows,frame:a.frame(frame?frame(a):a.words(m))}
}
let rows=[];
rows.push(run("full",3,[[8,1]]));rows.push(run("scalar",3,[[1,8]]));
let product=Array.from({length:16},(_,i)=>[0,extract(i,5,4),extract(i,10,4)]);
rows.push(run("one_kept_qubit_per_pair",4,[[4,4]],product,()=>{let a=[];for(let x=0;x<4;x++)for(let z=0;z<4;z++)a.push([((x&1)<<1)|((x&2)<<2),((z&1)<<1)|((z&2)<<2)]);return a}));
let cnt=[0,0],par=Array.from({length:16},(_,i)=>{let b=parity(i);return [b,cnt[b]++,0]});
rows.push(run("global_parity_fixed",4,[[8,1],[8,1]],par,()=>[[0,0],[1,0]]));
rows.push(run("unequal_nonfactor_blocks",3,[[2,1],[2,2],[2,1]]));
ck(rows[2].rows.filter(x=>x.local_qubits%2===0).map(x=>x.density).join(",")==="1,1/4,1/16","product law");
ck(rows[3].rows.slice(1).every(x=>x.density==="1/2"),"parity law");
ck(rows[4].rows[3].density==="3/16"&&rows[4].index===6,"nonergodic strict inequality");
ck(rows[2].frame.orthonormal_N_module&&rows[3].frame.orthonormal_N_module,"sharp frames");
console.log(JSON.stringify({status:"PASS_EXACT_JONES_DENSITY_FIXTURES",models:rows},null,2));
