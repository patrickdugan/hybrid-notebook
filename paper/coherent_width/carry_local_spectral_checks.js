"use strict";
// Exact checks for local replica rigidity and joint cut/temporal moments.
// Node.js >=18. Floating CG only proposes a dyadic variational trial.
const ck=(x,m)=>{if(!x)throw Error(m)};
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){let r=a%b;a=b;b=r}return a}
class Q{
 constructor(n,d=1n){n=BigInt(n);d=BigInt(d);ck(d!==0n,"denominator");if(d<0n){n=-n;d=-d}let g=gcd(n,d);this.n=n/g;this.d=d/g}
 add(x){return new Q(this.n*x.d+x.n*this.d,this.d*x.d)}
 sub(x){return new Q(this.n*x.d-x.n*this.d,this.d*x.d)}
 mul(x){return new Q(this.n*x.n,this.d*x.d)}
 le(x){return this.n*x.d<=x.n*this.d}
 eq(x){return this.n===x.n&&this.d===x.d}
 floor(k){let n=this.n*BigInt(k);ck(n>=0n,"floor");return Number(n/this.d)}
 ceil(k){let n=this.n*BigInt(k);ck(n>=0n,"ceil");return Number((n+this.d-1n)/this.d)}
}
const q=(n,d=1)=>new Q(n,d);
function perm(w,m,s,c=0){const R=1<<m,x=w&(R-1),y=w>>m;return x+R*((y+s*(x+c))&(R-1))}
function carry(w,m,s,c=0){const R=1<<m,x=w&(R-1),y=w>>m;return +((s===1)?y+x+c>=R:y<x+c)}
function twice(w,m,s){const d=1<<(2*m);return perm(w%d,m,s)+d*perm(Math.floor(w/d),m,s)}
function sq(X){let a=0;for(const x of X)a+=x*x;return a}
function dot(X,Y){let a=0;for(let j=0;j<X.length;j++)a+=X[j]*Y[j];return a}
function bigdot(X,Y){let a=0n;for(let j=0;j<X.length;j++){ck(Number.isSafeInteger(X[j])&&Number.isSafeInteger(Y[j]),"integer inner product");a+=BigInt(X[j])*BigInt(Y[j])}return a}
function walsh(X,D){
 const Z=new Float64Array(X);
 for(let h=1;h<D;h*=2){
  for(let i=0;i<D;i++)for(let b=0;b<D;b+=2*h)for(let j=0;j<h;j++){
   let k=i*D+b+j,l=k+h,a=Z[k],c=Z[l];Z[k]=a+c;Z[l]=a-c;
  }
  for(let b=0;b<D;b+=2*h)for(let j=0;j<h;j++)for(let i=0;i<D;i++){
   let k=(b+j)*D+i,l=k+h*D,a=Z[k],c=Z[l];Z[k]=a+c;Z[l]=a-c;
  }
 }
 return Z;
}
function center(n,s){
 const R=1<<n,d=R*R,D=d*d,cs=[];
 for(let c=0;c<4;c++){
  const a=c&1,b=c>>1;
  let p=new Int32Array(D),u=new Int32Array(D),ip=new Int32Array(D),iu=new Int32Array(D),dp=new Int8Array(D),du=new Int8Array(D);
  for(let w=0;w<D;w++){
   let x=w%d,y=Math.floor(w/d);
   p[w]=perm(x,n,s,a)+d*perm(y,n,s,b);
   u[w]=perm(x,n,s,b)+d*perm(y,n,s,a);
   dp[w]=carry(x,n,s,a)+2*carry(y,n,s,b);
   du[w]=carry(x,n,s,b)+2*carry(y,n,s,a);
   ip[p[w]]=w;iu[u[w]]=w;
  }
  cs.push({p,u,ip,iu,dp,du});
 }
 function rn(X){
  const Z=new Float64Array(D*D);
  for(const {p,u,dp,du} of cs)for(let i=0;i<D;i++)for(let j=0;j<D;j++)
   if(du[i]===dp[j])Z[i*D+j]+=X[u[i]*D+p[j]];
  return walsh(Z,D);
 }
 function rtn(X){
  const W=walsh(X,D),Z=new Float64Array(D*D);
  for(const {ip,iu,dp,du} of cs)for(let i=0;i<D;i++)for(let j=0;j<D;j++)
   if(du[iu[i]]===dp[ip[j]])Z[i*D+j]+=W[iu[i]*D+ip[j]];
  return Z;
 }
 function swap(t){
  const mask=((1<<t)-1)*(1+R),S=new Float64Array(D*D);
  for(let w=0;w<D;w++){
   let a=w%d,b=Math.floor(w/d),v=((a&~mask)|(b&mask))+d*((b&~mask)|(a&mask));
   S[v*D+w]=1;
  }return S;
 }
 return {R,d,D,cs,rn,rtn,swap};
}
function residualOracle(){
 let configs=0,phases=0,columns=0,entryTerms=0,maskEntries=0;
 for(const [n,l,h] of [[1,1,1],[1,2,1],[1,1,2],[2,1,1]])for(const s of [-1,1]){
  let {R,d,D,cs,swap}=center(n,s),m=l+n+h,Rg=1<<m,dg=Rg*Rg,Dg=dg*dg;
  const lr=1<<l,ld=lr*lr,ud=1<<(4*h);
  const lm=(lr-1)*(1+Rg),cm=((R-1)<<l)*(1+Rg);
  const outside=(Dg-1)^(cm+dg*cm);
  function swapExt(w){let a=w%dg,b=Math.floor(w/dg);return ((a&~lm)|(b&lm))+dg*((b&~lm)|(a&lm))}
  function mid(w){let a=w%dg,b=Math.floor(w/dg);return ((a>>l)&(R-1))+R*((a>>(m+l))&(R-1))+d*(((b>>l)&(R-1))+R*((b>>(m+l))&(R-1)))}
  function replace(w,z){
   let a=z%d,b=Math.floor(z/d);
   return (w&outside)+((a%R)<<l)+((a>>n)<<(m+l))+dg*(((b%R)<<l)+((b>>n)<<(m+l)));
  }
  const count=[0,0,0,0];for(let a=0;a<ld;a++)for(let b=0;b<ld;b++)count[carry(a,l,s)+2*carry(b,l,s)]++;
  for(let trial=0;trial<2;trial++){
   let Y=trial===0?swap(Math.floor(n/2)):new Float64Array(D*D);
   if(trial)for(let j=0;j<D;j++){Y[((5*j+3)%D)*D+j]+=j%2?1:-1;Y[((13*j+7)%D)*D+j]+=j%3?1:-2}
   let Z=walsh(Y,D),norm=sq(Y);
   ck(sq(Z)===D*D*norm,"Walsh Parseval");
   let cross=[],ys=Array.from({length:D},()=>[]);
   for(let i=0;i<D;i++)for(let j=0;j<D;j++)if(Y[i*D+j])ys[j].push([i,Y[i*D+j]]);
   for(const {ip,iu,dp,du} of cs){
    let C=0;
    for(let i=0;i<D;i++)for(let j=0;j<D;j++)if(du[iu[i]]===dp[ip[j]])C+=Y[i*D+j]*Z[iu[i]*D+ip[j]];
    cross.push(C);
   }
   // Independent full finite-register permutation oracle for the cross inner product.
   let global=0;
   for(let w=0;w<Dg;w++){
    let a=twice(w,m,s),z=mid(a);
    for(const [i,v] of ys[z]){
     let out=replace(a,i),w2=swapExt(twice(swapExt(out),m,-s));
     if((w2&outside)===(w&outside))global+=v*Z[mid(w2)*D+mid(w)];
     entryTerms++;
    }columns++;
   }
   ck(Number.isSafeInteger(global)&&global===ud*dot(count,cross),"independent finite cross trace");
   // Exact equal-weight infinite-shore expression, for two eigenphases.
   for(const phase of [-1,1]){
    let E=0;
    for(let c=0;c<4;c++){
     let {ip,iu,dp,du}=cs[c],v=0;
     for(let i=0;i<D;i++)for(let j=0;j<D;j++){
      let a=D*Y[i*D+j],b=phase*Z[iu[i]*D+ip[j]];
      v+=du[iu[i]]===dp[ip[j]]?(a-b)**2:a*a+b*b;
      maskEntries++;
     }
     ck(v===2*D*D*norm-2*D*phase*cross[c],"residual block identity");
     E+=v;
    }
    let anchor=0,delta=0;
    function V(w,rep,sgn){
     let a=w%d,b=Math.floor(w/d);
     let f=x=>(x%R)+R*(((x>>n)+sgn*s)&(R-1));
     return rep===0?f(a)+d*b:a+d*f(b)
    }
    for(let i=0;i<D;i++)for(let j=0;j<D;j++){
     let a=j%d,x=a%R,z=a>>n;
     if(s===1?z===x:z+x===R-1)anchor+=Y[i*D+j]**2;
     delta+=(Y[i*D+V(j,0,1)]-Y[V(i,1,-1)*D+j])**2;
    }
    ck(2*D*D*anchor<=E,"anchor bound");
    ck(D*D*delta<=2*E,"intertwining bound");
    ck(D*D*norm<=2*R*R*E,"coarse coercivity");
    phases++;
   }
   configs++;
  }
 }
 return {fixtures:configs,phase_checks:phases,global_basis_columns:columns,global_matrix_terms:entryTerms,local_mask_entries:maskEntries};
}
function localTrial(){
 const n=2,t=1,{R,D,rn,rtn,swap}=center(n,1),den=4*D,Q0=1<<20,S=swap(t);
 let bnum=rtn(S);for(let j=0;j<bnum.length;j++)bnum[j]=den*S[j]-bnum[j];
 let b=Float64Array.from(bnum,x=>x/den);
 function an(X){
  const a=rn(X),c=rtn(X);for(let j=0;j<a.length;j++)a[j]=2*den*X[j]-a[j]-c[j];return a;
 }
 function mv(X){return Float64Array.from(an(X),x=>x/den)}
 let x=new Float64Array(b.length),r=b.slice(),p=r.slice(),rr=dot(r,r),rr0=rr,steps=0;
 for(;steps<100&&rr>rr0*1e-22;steps++){
  let a=mv(p),f=rr/dot(p,a);
  for(let j=0;j<x.length;j++){x[j]+=f*p[j];r[j]-=f*a[j]}
  let zz=dot(r,r),beta=zz/rr;
  for(let j=0;j<p.length;j++)p[j]=r[j]+beta*p[j];
  rr=zz;
 }
 const X=Float64Array.from(x,v=>Math.round(Q0*v));let max=0;
 for(const v of X){ck(Number.isSafeInteger(v),"dyadic proposal");max=Math.max(max,Math.abs(v))}
 ck((8*D*D+2*den)*max<2**53,"integer transform safety");
 const ax=an(X),res=Float64Array.from(ax,(v,j)=>Q0*bnum[j]-v);
 const value=q(1).sub(q(2).mul(q(bigdot(bnum,X),BigInt(D*den)*BigInt(Q0)))).add(q(bigdot(X,ax),BigInt(D*den)*BigInt(Q0)**2n));
 const residual=q(bigdot(res,res),BigInt(D)*BigInt(den*Q0)**2n);
 // A = (T-I)^*(T-I) compressed to the local space; analytic gap >=1/(8 R^2).
 const lo=value.sub(q(8*R*R).mul(residual));
 ck(q(7176,10000).le(lo)&&value.le(q(7178,10000)),"local-only variational optimum interval");
 return {sites:n,lower_sites:t,proposal_steps:steps,grid_bits:20,
   bound_millionths:[lo.floor(1000000),value.ceil(1000000)],
   residual_squared_upper_trillionths:residual.ceil(1000000000000),
   certified_gap_denominator:8*R*R};
}
function permPurity(m,s,tin,tout){
 let R=1<<m,d=R*R,ri=1<<tin,ro=1<<tout,ai=ri*ri,ao=ro*ro;
 function split(w,r){let x=w&(R-1),y=w>>m;return [(x&(r-1))+r*(y&(r-1)),(x>>Math.log2(r))+(R/r)*(y>>Math.log2(r))]}
 const cols=new Map();
 for(let w=0;w<d;w++){
  let [a,b]=split(w,ri),[c,e]=split(perm(w,m,s),ro),row=a+ai*c,col=b+(d/ai)*e;
  if(!cols.has(col))cols.set(col,[]);cols.get(col).push(row)
 }
 const gram=new Map(),nr=ai*ao;
 for(const v of cols.values())for(const a of v)for(const b of v){let key=a*nr+b;gram.set(key,(gram.get(key)||0)+1)}
 let g=0;for(const v of gram.values())g+=v*v;
 ck(Number.isSafeInteger(g),"purity integer");return q(g,d*d)
}
function mixed(){
 let cases=0,columns=0,examples=[];
 for(let m=2;m<=5;m++)for(let t=1;t<m;t++)for(let j=0;j<m-t;j++)for(const s of [-1,1]){
  const expected=q(1,4**j).mul(q(1).sub(q(1).sub(q(1,4**t)).mul(q(1,2**(j+1)))));
  for(const [a,b] of [[t,t+j],[t+j,t]]){
   ck(permPurity(m,s,a,b).eq(expected),"asymmetric Choi purity formula");
   cases++;columns+=4**m;
  }
  if(s===1&&m===5&&t===1)examples.push({offset:j,numerator:String(expected.n),denominator:String(expected.d)});
 }
 const low=q(1).sub(q(35,54)),high=q(1).sub(q(27,70));
 ck(low.eq(q(19,54))&&high.eq(q(43,70)),"first conditional moment endpoints");
 return {finite_purity_checks:cases,basis_columns:columns,examples,conditional_moment_bounds:["19/54","43/70"]};
}
console.log(JSON.stringify({status:"PASS_LOCAL_AND_JOINT_SPECTRAL_CERTIFICATES",residual:residualOracle(),local_variational:localTrial(),mixed:mixed()},null,2));
