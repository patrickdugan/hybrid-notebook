"use strict";
// Exact integer/rational checks for temporal swap spectra and boundary locality.
// Node >=18, no dependencies.
const assert=(b,m)=>{if(!b)throw Error(m)};
function gcd(a,b){if(a<0n)a=-a;if(b<0n)b=-b;while(b){let r=a%b;a=b;b=r}return a}
class Q{
  constructor(n,d=1n){n=BigInt(n);d=BigInt(d);assert(d!==0n,"zero denominator");if(d<0n){d=-d;n=-n}let g=gcd(n,d);this.n=n/g;this.d=d/g}
  add(a){return new Q(this.n*a.d+a.n*this.d,this.d*a.d)}
  sub(a){return new Q(this.n*a.d-a.n*this.d,this.d*a.d)}
  mul(a){return new Q(this.n*a.n,this.d*a.d)}
  div(a){return new Q(this.n*a.d,this.d*a.n)}
  abs(){return new Q(this.n<0n?-this.n:this.n,this.d)}
  le(a){return this.n*a.d<=a.n*this.d}
  eq(a){return this.n===a.n&&this.d===a.d}
  str(){return this.d===1n?String(this.n):this.n+"/"+this.d}
  pow(k){return new Q(this.n**BigInt(k),this.d**BigInt(k))}
  ceil(s){return String((this.n*BigInt(s)+this.d-1n)/this.d)}
}
const q=(n,d=1)=>new Q(n,d),zero=q(0),one=q(1),two=q(2),half=q(1,2);
const sum=a=>a.reduce((s,x)=>s.add(x),zero);
const mx=(a,b)=>a.le(b)?b:a;
// Exact outward intervals in millionths from the pinned previous receipts.
const bounds=[[1000000,1000000],[500000,500000],[268888,268889],
  [151197,151198],[86337,86338],[49645,49646],[28749,28751],
  [16918,16932],[10083,10085],[6025,6027],[3620,3630]];
function spectral(){
 const L=bounds.map(x=>q(x[0],1000000)),U=bounds.map(x=>q(x[1],1000000));
 for(let k=1;k<=10;k++){
   assert(U[k-1].mul(half).le(L[k]),"uniform half ratio");
   assert(U[k].le(L[k-1].mul(q(61,100))),"certified prefix ratio");
   assert(half.pow(k).le(L[k]),"rank lower bound");
 }
 const w=[1556,798,767,754,750,750,750,754,767,798,1556];
 assert(w.reduce((a,b)=>a+b,0)===10000,"normalized polynomial");
 let atom=zero;
 for(let i=0;i<w.length;i++)for(let j=0;j<w.length;j++)
   atom=atom.add(q(w[i]*w[j],100000000).mul(U[Math.abs(i-j)]));
 assert(atom.le(q(243,1000)),"atom threshold");
 const E=sum(U.slice(1).map((x,j)=>x.sub(half.pow(j+1))));
 const expTail=U[10].mul(q(3,2)).sub(half.pow(10));
 const polyTail=U[10].mul(q(3)).sub(half.pow(10));
 const expFloor=q(1,3).sub(two.mul(E.add(expTail)));
 const polyFloor=q(1,3).sub(two.mul(E.add(polyTail)));
 const E2=sum(L.slice(1).map((x,j)=>{
   const k=j+1,b=half.pow(k);
   return mx(x.sub(U[10]).sub(b).abs(),U[k].sub(L[10]).sub(b).abs());
 }));
 const constFloor=q(1,3).sub(U[10]).sub(two.mul(E2.add(half.pow(10))));
 const prefixToeplitzFloor=q(1,3).sub(two.mul(E));
 for(const f of [expFloor,polyFloor,constFloor,prefixToeplitzFloor])assert(zero.le(f)&&!f.eq(zero),"positive spectral floor");
 const c=q(198664,100000),r=q(9,16);
 assert(half.le(r)&&one.div(c).le(r),"tail lower ratio");
 for(let k=0;k<=10;k++)assert(one.div(q(20).mul(c.pow(k))).le(L[k]),"coarse rank bound");
 return {
   bounds_millionths:bounds,atom_trial_weights_denominator:10000,atom_trial_weights:w,
   atom_upper_exact:atom.str(),atom_upper_billionths:atom.ceil(1000000000),
   poisson_prefix_perturbation_upper:E.str(),
   toeplitz_eigenvalue_lower:prefixToeplitzFloor.str(),
   extensions:{
     exponential:{tail:"p10*(3/5)^n",density_lower:expFloor.str()},
     polynomial:{tail:"p10/(1+n/3)^2",density_lower:polyFloor.str()},
     constant:{tail:"p10",atom_interval_millionths:bounds[10],continuous_density_lower:constFloor.str()}
   },
   tail_ratio_lower:r.str(),coarse_rank_bound_base:c.str()
 };
}
function ident(d){return Array.from({length:d},(_,i)=>Array.from({length:d},(_,j)=>+(i===j)))}
function had(U){let W=U.map(r=>r.slice()),d=W.length;
 for(let h=1;h<d;h*=2)for(let i=0;i<d;i+=2*h)for(let j=i;j<i+h;j++)for(let k=0;k<d;k++){let a=W[j][k],b=W[j+h][k];W[j][k]=a+b;W[j+h][k]=a-b}
 return W;
}
function perm(w,m,s){let R=1<<m,x=w&(R-1),y=w>>m;return x+R*((y+s*x)&(R-1))}
function adder(U,m,s){let W=Array(U.length);for(let w=0;w<U.length;w++)W[perm(w,m,s)]=U[w].slice();return W}
function extract(w,mask,n){let a=0,b=1;for(let j=0;j<n;j++)if(mask&(1<<j)){if(w&(1<<j))a|=b;b<<=1}return a}
function safety(U){let M=0;for(const row of U)for(const a of row){assert(Number.isSafeInteger(a),"integral amplitude");M=Math.max(M,Math.abs(a))}
 assert(BigInt(U.length)**4n*BigInt(M)**4n<2n**53n,"integer accumulator safety");
}
function gram(U,m,t){
 safety(U);let d=U.length,l=(1<<t)-1,mask=l|(l<<m),a=1<<(2*t),b=d/a;
 let L=Array.from({length:d},(_,i)=>extract(i,mask,2*m)),R=Array.from({length:d},(_,i)=>extract(i,((d-1)^mask),2*m));
 let C=Array.from({length:a*a},()=>Array(b*b).fill(0));
 for(let i=0;i<d;i++)for(let o=0;o<d;o++)C[L[o]*a+L[i]][R[o]*b+R[i]]=U[o][i];
 let s=0;for(let i=0;i<C.length;i++)for(let j=0;j<C.length;j++){let x=0;for(let k=0;k<b*b;k++)x+=C[i][k]*C[j][k];s+=x*x}
 assert(Number.isSafeInteger(s),"gram result");return BigInt(s);
}
function swap(U,m,t){
 safety(U);let d=U.length,l=(1<<t)-1,mask=l|(l<<m),other=(d-1)^mask,s=0;
 for(let i=0;i<d;i++)for(let j=0;j<d;j++){
   let ip=(i&other)|(j&mask),jp=(j&other)|(i&mask);
   for(let o=0;o<d;o++){let x=U[o][i];if(!x)continue;
     for(let p=0;p<d;p++){let y=U[p][j];if(!y)continue;
       let op=(o&other)|(p&mask),pp=(p&other)|(o&mask);
       s+=x*y*U[op][ip]*U[pp][jp];
     }
   }
 }
 assert(Number.isSafeInteger(s),"swap result");return BigInt(s);
}
function psd(p){
 let n=p.length,A=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>p[Math.abs(i-j)]));
 let rank=0;
 for(let k=0;k<n;k++){
   assert(zero.le(A[k][k]),"negative Toeplitz pivot");
   if(A[k][k].eq(zero)){for(let j=k+1;j<n;j++)assert(A[k][j].eq(zero),"nonzero zero-pivot row");continue}
   rank++;
   for(let i=k+1;i<n;i++)for(let j=k+1;j<n;j++)A[i][j]=A[i][j].sub(A[i][k].mul(A[k][j]).div(A[k][k]));
 }
 return rank;
}
function dense(){
 let tests=0,rows=[];
 for(let m of [2,3])for(let s of [-1,1])for(let t=1;t<m;t++){
   const R=1<<m,d=R*R,K=m===2?4:2;
   let U=ident(d),W=ident(d),p=[];
   for(let k=0;k<=K;k++){
     if(k){U=adder(k===1?U:had(U),m,s);W=adder(had(W),m,s)}
     const g=new Q(gram(U,m,t),BigInt(d)**2n*BigInt(R)**BigInt(4*Math.max(0,k-1)));
     const v=new Q(swap(W,m,t),BigInt(d)**2n*BigInt(R)**BigInt(4*k));
     assert(g.eq(v),"local-H / two-copy swap purity identity");
     assert(zero.le(g)&&g.le(one)&&half.pow(k).le(g),"purity range");
     p.push(g);tests++;
   }
   rows.push({m,sign:s,cut:t,max_depth:K,purities:p.map(x=>x.str()),toeplitz_rank:psd(p)});
 }
 return {swap_identity_checks:tests,toeplitz_psd_checks:rows.length,rows};
}
function carry(x,y,r,s){return +(s===1?x+y>=r:y<x)}
function blockLocal(){
 let cases=0,configs=0,badCases=0,mismatches=0;
 for(let b of [1,2,3])for(let a of [1,2])for(let c of [1,2]){
   const w=2*b+1,m=a+w+c;if(m>9)continue;
   const R=1<<m,ra=1<<a,rw=1<<w,rc=1<<c,h=1<<b;
   for(let s of [-1,1]){
     let bad=0,mis=0;
     for(let x=0;x<R;x++)for(let y=0;y<R;y++){
       let xa=x&(ra-1),xw=(x>>a)&(rw-1),xc=x>>(a+w);
       let ya=y&(ra-1),yw=(y>>a)&(rw-1),yc=y>>(a+w);
       let za=(ya+s*xa)&(ra-1),zw=(yw+s*xw)&(rw-1),zc=(yc+s*xc)&(rc-1);
       let cl=carry(xa,ya,ra,s),lo=zw&(h-1),xt=xw>>(w-b),zt=zw>>(w-b);
       let ct=+(s===1?zt<xt:zt+xt>=h);
       let event=(s===1?lo===h-1:lo===0)||(s===1?zt===xt:zt+xt===h-1);
       if(event)bad++;
       let zw2=(zw&~(h-1))|((lo+s*cl)&(h-1));
       let zc2=(zc+s*ct)&(rc-1);
       let out=za|(zw2<<a)|(zc2<<(a+w));
       if(out!==((y+s*x)&(R-1))){assert(event,"good three-block column");mis++}
       cases++;
     }
     assert(mis<=bad&&bad*h<=2*R*R,"three-block union bound");
     configs++;badCases+=bad;mismatches+=mis;
   }
 }
 return {configs,basis_cases:cases,exception_columns:badCases,mismatch_columns:mismatches};
}
function defect(){
 let configs=0,cases=0,mismatch=0;
 for(let t=1;t<=3;t++)for(let u=1;u<=3;u++){
   const m=t+u;if(m>5)continue;const R=1<<m,d=R*R,r=1<<t,ru=1<<u;
   const mask=(r-1)|((r-1)<<m),other=(d-1)^mask;
   function sw(a,b){return [(a&other)|(b&mask),(b&other)|(a&mask)]}
   function shift(w,delta,b){const x=w&(R-1),y=w>>m,k=1<<b;return x+R*((y&~((k-1)<<t))|((((y>>t)&(k-1))+delta)&(k-1))<<t)}
   for(let s of [-1,1])for(let b=1;b<=Math.min(t,u);b++){
     const rb=1<<b;let mis=0;
     for(let i=0;i<d;i++)for(let j=0;j<d;j++){
       const [p0,q0]=sw(perm(i,m,s),perm(j,m,s));
       const [p1,q1]=sw(perm(p0,m,-s),perm(q0,m,-s));
       let a=carry(i&(r-1),(i>>m)&(r-1),r,s),c=carry(j&(r-1),(j>>m)&(r-1),r,s);
       const z=s*(a-c);
       assert(p1===shift(i,z,u)&&q1===shift(j,-z,u),"exact replica defect");
       let aa=carry((i>>(t-b))&(rb-1),(i>>(m+t-b))&(rb-1),rb,s);
       let cc=carry((j>>(t-b))&(rb-1),(j>>(m+t-b))&(rb-1),rb,s);
       let zz=s*(aa-cc);
       let a0=(i>>(m+t))&(rb-1),c0=(j>>(m+t))&(rb-1);
       let wrap=a0+zz<0||a0+zz>=rb||c0-zz<0||c0-zz>=rb;
       if(p1!==shift(i,zz,b)||q1!==shift(j,-zz,b)){
         assert(a!==aa||c!==cc||wrap,"defect approximation good column");
         mis++;
       }
       cases++;
     }
     assert(mis*rb<=4*d*d,"boundary defect union bound");
     mismatch+=mis;configs++;
   }
 }
 return {configs,basis_pair_cases:cases,mismatch_columns:mismatch};
}
console.log(JSON.stringify({status:"PASS_EXACT_TEMPORAL_SPECTRAL_CHECKS",spectral:spectral(),dense:dense(),locality:blockLocal(),defect:defect()},null,2));
