'use strict';
// ATD-14: finite collar optimization and certified primal/dual bounds.
function optimizeMain(receipt){
 const S=10n**32n,Q=10n**16n,U=S/Q;
 let checks=0;const ck=(v,s)=>{if(!v)throw Error(s);checks++;};
 const abs=x=>x<0n?-x:x,min=(...x)=>x.reduce((a,b)=>a<b?a:b),max=(...x)=>x.reduce((a,b)=>a>b?a:b);
 const fl=(a,b)=>{if(b<=0n)throw Error('den');return a>=0n?a/b:-((-a+b-1n)/b);};
 const ce=(a,b)=>-fl(-a,b);
 const R=(a,b=1n)=>{a=BigInt(a);b=BigInt(b);return [fl(a*S,b),ce(a*S,b)];};
 const I=x=>[x,x],zero=I(0n),one=I(S);
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],neg=a=>[-a[1],-a[0]],sub=(a,b)=>add(a,neg(b));
 const mul=(a,b)=>{const v=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]];return [fl(min(...v),S),ce(max(...v),S)];};
 const div=(a,b)=>{if(b[0]<=0n)throw Error('nonpositive denominator');const lo=[],hi=[];for(const x of a)for(const y of b){lo.push(fl(x*S,y));hi.push(ce(x*S,y));}return [min(...lo),max(...hi)];};
 const times=(a,k)=>mul(a,R(k)),by=(a,k)=>div(a,R(k)),widen=(a,e)=>[a[0]-e,a[1]+e];
 const power=(a,k)=>{let r=one;while(k){if(k%2)r=mul(r,a);k=Math.floor(k/2);if(k)a=mul(a,a);}return r;};
 const sum=a=>a.reduce(add,zero),absI=a=>a[0]>=0n?a:a[1]<=0n?neg(a):[0n,max(-a[0],a[1])];
 // exp on |x|<=1/2, degree 40. Taylor tail < 1/S. Repeated squaring.
 function exp(a){let b=a,k=0;while(absI(b)[1]>S/2n){b=by(b,2);k++;}let r=one,t=one;for(let i=1;i<=40;i++){t=by(mul(t,b),i);r=add(r,t);}r=widen(r,1n);while(k--)r=mul(r,r);return [max(0n,r[0]),r[1]];}
 // log via 64 atanh terms, |z|<=1/2, tail < 1/S.
 function logCore(a){const z=div(sub(a,one),add(a,one));if(absI(z)[1]>S/2n)throw Error('log range');let t=z,r=zero,z2=mul(z,z);for(let j=0;j<64;j++){r=add(r,by(t,2*j+1));t=mul(t,z2);}return widen(times(r,2),1n);}
 const ln2=logCore(R(2));
 function logPoint(x){if(x<=0n)throw Error('log domain');let a=I(x),k=0;while(a[0]>=2n*S){a=by(a,2);k++;}while(a[1]<S){a=times(a,2);k--;}return add(logCore(a),times(ln2,k));}
 const log=a=>[logPoint(a[0])[0],logPoint(a[1])[1]];
 function atanInv(k){let x=R(1,k),x2=mul(x,x),t=x,r=zero;for(let j=0;j<32;j++){r=add(r,by(t,2*j+1));t=neg(mul(t,x2));}return widen(r,1n);}
 const pi=sub(times(atanInv(5),16),times(atanInv(239),4)),lnpi=log(pi);
 let H=zero;for(let j=1;j<256;j++)H=add(H,R(1,j));
 let gamma=add(sub(H,log(R(256))),R(1,512));
 const bern=[[1,12],[-1,120],[1,252],[-1,240],[1,132],[-691,32760]];
 for(let j=0;j<bern.length;j++){const [a,b]=bern[j];gamma=add(gamma,R(a,BigInt(b)*256n**BigInt(2*j+2)));}
 gamma=widen(gamma,1n); // next EM term 1/(12*256^14) < 1/S
 const constant=neg(sum([gamma,by(pi,2),times(ln2,3),lnpi]));
 ck(pi[0]>R(314,100)[1]&&pi[1]<R(315,100)[0],'pi coarse sanity');
 ck(pi[1]-pi[0]<100000n&&gamma[1]-gamma[0]<100000n,'constant widths');
 function isqrt(x){if(x<2n)return x;let a=1n<<BigInt(Math.ceil(x.toString(2).length/2));for(;;){let b=(a+x/a)/2n;if(b>=a)return a;a=b;}}
 function sqrtInt(n){let x=BigInt(n)*S*S,y=isqrt(x);return [y,y*y===x?y:y+1n];}


 const minB=(a,b)=>a<b?a:b,parse=x=>x.map(BigInt),pos=x=>[max(0n,x[0]),max(0n,x[1])],v=x=>Number(x)/Number(S),mid=x=>v(fl(x[0]+x[1],2n));
 const sq=a=>{const u=absI(a);return [fl(u[0]*u[0],S),ce(u[1]*u[1],S)];};
 function trig(a,isSin=false){
  const m=fl(a[0]+a[1],2n),p=pi[0]+pi[1],k=fl(m+p/2n,p),x=sub(a,times(pi,2n*k));
  if(absI(x)[1]>4n*S)throw Error('trig range');
  let t=isSin?x:one,r=t,x2=neg(mul(x,x));
  for(let j=1;j<=48;j++){t=by(mul(t,x2),isSin?2*j*(2*j+1):(2*j-1)*2*j);r=add(r,t);}
  const y=widen(r,1n);return [max(-S,y[0]),minB(S,y[1])];
 }
 // Revised bounded-variable simplex on the DUAL of the finite penalized hinge problem.
 // Binary64 candidate generation only. Every published bound is re-evaluated below.
 function solveDual(a,A,lambda){
  const n=a.length,d=lambda.length,m=2*d,nn=n+m,loTol=1e-10;
  const cols=Array.from({length:nn},(_,j)=>{
   const x=new Float64Array(m);
   if(j<n)for(let i=0;i<d;i++){x[i]=A[i][j];x[i+d]=-A[i][j];}
   else x[j-n]=1;
   return x;
  });
  const rhs=Float64Array.from([...lambda,...lambda]),cost=Float64Array.from([...a,...Array(m).fill(0)]);
  let basis=Array.from({length:m},(_,i)=>n+i),status=new Int8Array(nn),xB=Float64Array.from(rhs),inv=Array.from({length:m},(_,i)=>Float64Array.from({length:m},(_,j)=>i===j?1:0));
  for(const j of basis)status[j]=2;
  let it=0,flips=0,pivots=0,reason='iteration_cap';
  const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s;};
  function rebuild(){
   const G=Array.from({length:m},(_,i)=>Float64Array.from([...basis.map(j=>cols[j][i]),...Array.from({length:m},(_,j)=>i===j?1:0)]));
   for(let j=0;j<m;j++){
    let i=j;for(let k=j+1;k<m;k++)if(Math.abs(G[k][j])>Math.abs(G[i][j]))i=k;
    if(Math.abs(G[i][j])<1e-13)return false;
    [G[i],G[j]]=[G[j],G[i]];const p=G[j][j];for(let l=0;l<2*m;l++)G[j][l]/=p;
    for(let k=0;k<m;k++)if(k!==j){const p=G[k][j];for(let l=0;l<2*m;l++)G[k][l]-=p*G[j][l];}
   }
   inv=G.map(r=>r.slice(m));const r=Float64Array.from(rhs);
   for(let j=0;j<n;j++)if(status[j]===1)for(let i=0;i<m;i++)r[i]-=cols[j][i];
   xB=Float64Array.from(inv.map(z=>dot(z,r)));return true;
  }
  for(;it<12000;it++){
   if(it&&it%100===0&&!rebuild()){reason='basis_rebuild_failed';break;}
   const y=new Float64Array(m);for(let i=0;i<m;i++)for(let j=0;j<m;j++)y[j]+=cost[basis[i]]*inv[i][j];
   let enter=-1,sg=0,best=loTol;
   for(let j=0;j<nn;j++)if(status[j]!==2){const s=status[j]===1?-1:1,red=s*(cost[j]-dot(y,cols[j]));if(red>best){best=red;enter=j;sg=s;}}
   if(enter<0){reason='reduced_cost_stop';break;}
   const dir=Float64Array.from(inv.map(z=>dot(z,cols[enter]))),upper=enter<n?1:Infinity;
   let theta=upper,leave=-1;
   for(let i=0;i<m;i++){
    const z=sg*dir[i],ub=basis[i]<n?1:Infinity;
    let t=Infinity;
    if(z>1e-12)t=Math.max(0,xB[i])/z;
    else if(z< -1e-12&&Number.isFinite(ub))t=Math.max(0,ub-xB[i])/(-z);
    if(t<theta-1e-12||(Math.abs(t-theta)<=1e-12&&leave>=0&&basis[i]<basis[leave])){theta=t;leave=i;}
   }
   if(!Number.isFinite(theta)){reason='numerical_unbounded';break;}
   for(let i=0;i<m;i++)xB[i]-=theta*sg*dir[i];
   if(leave<0){status[enter]=status[enter]===1?0:1;flips++;continue;}
   const before=status[enter]===1?1:0,leaving=basis[leave],pivot=dir[leave];
   if(Math.abs(pivot)<1e-13){reason='tiny_pivot';break;}
   status[leaving]=sg*pivot>0?0:1;status[enter]=2;basis[leave]=enter;
   xB[leave]=before+sg*theta;
   const row=inv[leave];for(let j=0;j<m;j++)row[j]/=pivot;
   for(let i=0;i<m;i++)if(i!==leave){const p=dir[i];for(let j=0;j<m;j++)inv[i][j]-=p*row[j];}
   pivots++;
  }
  rebuild();
  const z=new Float64Array(n);for(let j=0;j<n;j++)z[j]=status[j]===1?1:0;
  for(let i=0;i<m;i++)if(basis[i]<n)z[basis[i]]=Math.max(0,Math.min(1,xB[i]));
  const y=new Float64Array(m);for(let i=0;i<m;i++)for(let j=0;j<m;j++)y[j]+=cost[basis[i]]*inv[i][j];
  const q=Array.from({length:d},(_,j)=>y[j+d]-y[j]);
  return {q,z:Array.from(z),iterations:it,pivots,flips,reason};
 }
 // Exact-coordinate minimization as a fallback / comparison. This is a
 // candidate generator for the same convex finite hinge + L1 objective.
 function coordinate(a,A,lambda,initial){
  const n=a.length,d=lambda.length,q=initial.slice(),r=a.slice();
  for(let i=0;i<d;i++)for(let k=0;k<n;k++)r[k]+=q[i]*A[i][k];
  let sweeps=0;
  for(;sweeps<100;sweeps++){
   let movement=0;
   for(let j=0;j<d;j++){
    const ar=A[j],breaks=[[0,2*lambda[j]]];let slope=-lambda[j];
    for(let k=0;k<n;k++){
     const c=ar[k];if(Math.abs(c)<1e-18)continue;
     if(c<0)slope+=c;
     breaks.push([q[j]-r[k]/c,Math.abs(c)]);
    }
    breaks.sort((a,b)=>a[0]-b[0]);let u=breaks.at(-1)[0];
    for(const [x,w] of breaks){slope+=w;if(slope>=0){u=x;break;}}
    // Safeguard against numerical ill-conditioning; any finite candidate is valid.
    u=Math.max(-10000,Math.min(10000,u));
    const dx=u-q[j];q[j]=u;movement+=Math.abs(dx);
    for(let k=0;k<n;k++)r[k]+=dx*ar[k];
   }
   if(movement<1e-10)break;
  }
  return {q,sweeps};
 }
 const rows=[];
 ck(receipt.schema==='ATD-14-coefficients/v1'&&receipt.K===512,'coefficient receipt contract');
 for(const r of receipt.rows){
  const T=R(r.T),R0=parse(r.R0),R1=parse(r.R),L0=parse(r.period),freq=div(pi,R1),factor=div(T,L0);
  const baseTail=BigInt(r.base_tail[1]),alias=BigInt(r.alias_upper),K=receipt.K;
  const coeff=r.coefficients.map(c=>({k:c.k,H:times(parse(c.H),c.k?2:1),d:sub(parse(c.nu),parse(c.background))}));
  const a=coeff.map(c=>mul(c.H,c.d)),base=add(mul(factor,add(sum(a.map(pos)),[0n,baseTail])),[0n,alias])[1];
  ck(base<=BigInt(r.base_repair_upper)+1000000n,'base repair consistency');
  // 9 symmetric atoms and 7 symmetric tent probability measures, all in collar.
  const dictionary=[];
  for(const kind of ['atom','tent'])for(let j=kind==='atom'?0:1;j<=(kind==='atom'?8:7);j++){
   const center=add(R0,R(j,8)),half=kind==='atom'?zero:R(1,8),l=sub(center,half),u=add(center,half);
   ck(l[0]>=R0[1]&&u[1]<=R1[0],'collar support');
   const lambda=BigInt(kind==='atom'?r.atom_tail_upper:r.tent_tail_upper);
   const phi=coeff.map(c=>{
    const w=times(freq,c.k),co=c.k===0?one:trig(mul(w,center));
    if(kind==='atom'||c.k===0)return co;
    const x=by(w,16);return mul(co,sq(div(trig(x,true),x)));
   });
   dictionary.push({kind,j,center,half,lambda,phi});
  }
  const results=[];
  for(const arm of ['atom','tent','combined']){
   const dict=dictionary.filter(x=>arm==='combined'||x.kind===arm),D=dict.length;
   const A=dict.map(b=>coeff.map((c,k)=>mul(c.H,b.phi[k]))),av=a.map(mid),Av=A.map(r=>r.map(mid)),lam=dict.map(b=>v(b.lambda));
   const sol=solveDual(av,Av,lam);
   const clip=x=>Number.isFinite(x)?Math.max(-10000,Math.min(10000,x)):0;
   const candidate=sol.q.map(clip),cd=coordinate(av,Av,lam,candidate),cd0=coordinate(av,Av,lam,Array(D).fill(0));
   const unitQ=10n**8n,unitZ=10n**12n;
   function primal(qraw){
    const q=qraw.map(x=>BigInt(Math.round(clip(x)*Number(unitQ)))*S/unitQ);
    let tail=0n,tv=0n,prefix=zero;
    for(let j=0;j<D;j++){tail+=mul(I(abs(q[j])),I(dict[j].lambda))[1];tv+=abs(q[j]);}
    for(let k=0;k<a.length;k++){let x=a[k];for(let j=0;j<D;j++)if(q[j])x=add(x,mul(I(q[j]),A[j][k]));prefix=add(prefix,pos(x));}
    const F=add(prefix,I(tail)),upper=add(mul(factor,add(F,[0n,baseTail])),[0n,alias])[1];
    return {q,prefix,extra_tail:tail,total_variation_upper:tv,finite_penalized_upper:F[1],repair_upper:upper};
   }
   const choices=[['zero',Array(D).fill(0)],['simplex',candidate],['coordinate_from_simplex',cd.q],['coordinate_from_zero',cd0.q]].map(([name,q])=>({name,...primal(q)}));
   const best=choices.reduce((x,y)=>x.repair_upper<=y.repair_upper?x:y);
   // Rounded bounded dual z. Scale globally to guarantee all inequalities.
   const z0=sol.z.map(x=>BigInt(Math.round(Math.max(0,Math.min(1,x))*Number(unitZ)))*S/unitZ);
   let alpha=S;
   for(let j=0;j<D;j++){
    let z=zero;for(let k=0;k<a.length;k++)if(z0[k])z=add(z,mul(I(z0[k]),A[j][k]));
    const u=absI(z)[1];if(u>dict[j].lambda)alpha=minB(alpha,fl(dict[j].lambda*S,u));
   }
   // Make alpha a multiple of 1e-16; multiplication by z0 is then exact on the fixed lattice.
   alpha=fl(alpha,10n**16n)*10n**16n;
   if(alpha>10n**16n)alpha-=10n**16n; // margin for interval sums
   const z=z0.map(x=>x*alpha/S);
   const constraints=[];
   for(let j=0;j<D;j++){
    let x=zero;for(let k=0;k<a.length;k++)if(z[k])x=add(x,mul(I(z[k]),A[j][k]));
    const upper=absI(x)[1];ck(upper<=dict[j].lambda,'certified dual feasibility');constraints.push({upper,lambda:dict[j].lambda});
   }
   let lower=zero;for(let k=0;k<a.length;k++)if(z[k])lower=add(lower,mul(I(z[k]),a[k]));
   const lb=max(0n,lower[0]);ck(lb<=best.finite_penalized_upper,'weak duality');
   ck(best.repair_upper<=base,'zero-correction baseline available');
   results.push({arm,dimension:D,columns:dict.map(({kind,j,center,half,lambda})=>({kind,j,center,half,lambda})),simplex:{iterations:sol.iterations,pivots:sol.pivots,flips:sol.flips,reason:sol.reason},coordinate_sweeps:[cd.sweeps,cd0.sweeps],choices,best,dual:{scale:alpha,z,constraints,finite_penalized_lower:lb,finite_penalized_gap:best.finite_penalized_upper-lb},scaled_finite_penalized_gap:mul(factor,I(best.finite_penalized_upper-lb))[1]});
  }
  const best=results.reduce((x,y)=>x.best.repair_upper<=y.best.repair_upper?x:y);
  rows.push({T:r.T,base_upper:base,results,best_arm:best.arm,best_repair_upper:best.best.repair_upper});
 }
 return {schema:'ATD-14-optimization/v1',checks,scale:S,rows,scope:'Binary64 trial optimizer; every upper and finite penalized dual lower bound certified by outward BigInt arithmetic. No lower bound on actual continuum negativity is inferred.'};
}
function serializeOpt(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs');process.stdout.write(serializeOpt(optimizeMain(JSON.parse(fs.readFileSync(__dirname+'/receipt.json','utf8')))));}
