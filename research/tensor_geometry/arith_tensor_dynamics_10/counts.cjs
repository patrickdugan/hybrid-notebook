'use strict';
// ATD-10 exact moment filters.
function core(sample){
 const S=BigInt(sample.scale),N=sample.C.length-1,ds=128n,aDen=32n,pi=sample.pi.map(BigInt),tail=BigInt(sample.tail_moment_bound[1]);
 let checks=0;const ck=(b,msg)=>{if(!b)throw Error(msg);checks++;};
 const abs=x=>x<0n?-x:x,min=(...x)=>x.reduce((a,b)=>a<b?a:b),max=(...x)=>x.reduce((a,b)=>a>b?a:b);
 const fl=(a,b)=>{if(b<=0n)throw Error('den');return a>=0n?a/b:-((-a+b-1n)/b);},ce=(a,b)=>-fl(-a,b);
 const R=(a,b=1n)=>[fl(BigInt(a)*S,BigInt(b)),ce(BigInt(a)*S,BigInt(b))],I=x=>[x,x],one=I(S),zero=I(0n);
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],neg=a=>[-a[1],-a[0]],sub=(a,b)=>add(a,neg(b));
 const times=(a,k)=>{k=BigInt(k);return k>=0n?[a[0]*k,a[1]*k]:[a[1]*k,a[0]*k];};
 const by=(a,k)=>{k=BigInt(k);return [fl(a[0],k),ce(a[1],k)];};
 const mul=(a,b)=>{const v=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]];return [fl(min(...v),S),ce(max(...v),S)];};
 const div=(a,b)=>{if(b[0]<=0n)throw Error('nonpositive denominator');let l=[],u=[];for(const x of a)for(const y of b){l.push(fl(x*S,y));u.push(ce(x*S,y));}return [min(...l),max(...u)];};
 const widen=(a,e)=>[a[0]-e,a[1]+e],absI=a=>a[0]>=0n?a:a[1]<=0n?neg(a):[0n,max(-a[0],a[1])];
 const power=(a,k)=>{let r=one;while(k){if(k%2)r=mul(r,a);k=Math.floor(k/2);if(k)a=mul(a,a);}return r;};
 const C=sample.C.map(x=>widen(x.map(BigInt),tail));
 ck(sample.step_denominator===128&&sample.width_denominator===32&&N===1280,'sampler contract');
 function trig(a,sin=false,sinc=false){
  if(absI(a)[1]>4n*S)throw Error('trig range');
  let t=sin?a:one,r=t,x2=neg(mul(a,a));
  for(let j=1;j<=48;j++){const d=(sin||sinc)?(2*j)*(2*j+1):(2*j-1)*(2*j);t=by(mul(t,x2),d);r=add(r,t);}
  return widen(r,1n);
 }
 const sin=x=>trig(x,true),cos=x=>trig(x),sinc=x=>trig(x,false,true);
 const weight=x=>power(sinc(by(x,aDen)),4);
 function phase(c){
  let z=cos(by(I(c),ds)),w=sin(by(I(c),ds)),x=fl(z[0]+z[1],2n),y=fl(w[0]+w[1],2n);
  let e=max(x-z[0],z[1]-x,y-w[0],w[1]-y);
  ck(4n*e*BigInt(N)<S,'unitary phase recurrence budget');
  let xr=S,yr=0n;const cc=[],ss=[];
  for(let j=0;j<=N;j++){
   let err=4n*BigInt(j)*(e+1n);
   cc.push(mul(C[j],widen(I(xr),err)));ss.push(mul(C[j],widen(I(yr),err)));
   let nx=fl(xr*x-yr*y,S),ny=fl(xr*y+yr*x,S);xr=nx;yr=ny;
  }
  return {cc,ss,stepError:e};
 }
 const cache=new Map();
 function kernel(m,q){
  const name=m+','+q;
  if(cache.has(name))return cache.get(name);
  let v=[1n];
  for(let k=0;k<2*q;k++){
   let z=[],s=0n;
   for(let i=0;i<v.length+m-1;i++){
    if(i<v.length)s+=v[i];if(i>=m)s-=v[i-m];
    z.push(s);
   }v=z;
  }
  const D=q*(m-1),den=BigInt(m)**BigInt(2*q);
  ck(v.length===2*D+1&&v.reduce((a,b)=>a+b,0n)===den&&v.every((x,j)=>x>=0n&&x===v[v.length-1-j]),'kernel coefficients');
  const obj={name,m,q,D,den,v};cache.set(name,obj);return obj;
 }
 function evalK(p,k,s=0,imag=false){
  let r=zero;
  for(let j=-k.D;j<=k.D;j++){
   let u=j+s,l=Math.abs(u);if(l>N)throw Error('lag range');
   let val=imag?(u<0?p.ss[l]:neg(p.ss[l])):p.cc[l];
   r=add(r,times(val,k.v[j+k.D]));
  }
  return by(r,k.den);
 }
 function kMin(k,d){
  let x=by(times(I(d),k.m),2n*ds);
  if(x[1]>=pi[0])return zero;
  return power(sinc(x),2*k.q);
 }
 function kMax(k,d){
  if(d<=0n)return one;
  let x=by(I(d),2n*ds);if(x[1]>pi[0]/2n)throw Error('folded distance out of range');
  let denom=times(sin(x),k.m);
  if(denom[0]<=S)return one;
  let b=power(div(one,denom),2*k.q);
  return [0n,min(S,b[1])];
 }
 function count(l,r,ladder,needLower=true){
  const c=fl(l+r,2n),d=max(c-l,r-c);
  ck(l>=0n&&r<=65n*S&&d<=S&&d>0n,'count window contract');
  const p=phase(c),wmin=weight(I(r)),wmax=weight(I(l));
  ck(wmin[0]>0n,'positive weight');
  const cd=cos(by(I(d),ds)),gap=sub(one,cd);
  const alias=times(mul(wmax,power(by(I(r),735),4)),60);
  let upper=null,lower=null;
  for(const k of ladder){
   const E=evalK(p,k),km=kMin(k,d);
   if(km[0]>0n){
    const bound=div(E,mul(wmin,km)),rec={kernel:k.name,bound,integer:fl(bound[1],S)};
    if(!upper||bound[1]<upper.bound[1])upper=rec;
   }
   if(needLower&&k.D+1<=N){
    const J=evalK(p,k,1),z=sub(J,mul(cd,E)),mass=sub(div(z,gap),alias);
    const bound=div(mass,wmax),rec={kernel:k.name,bound,integer:max(0n,ce(bound[0],S))};
    if(!lower||bound[0]>lower.bound[0])lower=rec;
   }
  }
  ck(upper!==null&&(!needLower||lower!==null),'count filters available');
  ck(!needLower||lower.integer<=upper.integer,'nonempty count');
  return {left:l,right:r,lower,upper,alias,phase_step_error:p.stepError};
 }
 return {S,N,ds,aDen,pi,tail,C,ck,checks:()=>checks,abs,min,max,fl,ce,R,I,one,zero,add,neg,sub,times,by,mul,div,widen,absI,power,sin,cos,sinc,weight,phase,kernel,evalK,kMin,kMax,count};
}
function countMain(sample,prior){
 const X=core(sample),{S,R,ck,kernel,count}=X;
 ck(prior.completeThrough===43.75&&prior.countResults.length===8,'pinned ATD09 cutoff');
 ck(prior.countResults.every(r=>r.lower.integer_lower==='1'&&r.upper.integer_upper==='1'),'eight inherited singleton counts');
 ck(prior.gapResults.filter(r=>r.right<=43.75).every(r=>r.integer_upper==='0'),'inherited gap coverage');
 const bands=prior.countResults.map(r=>({left:BigInt(r.left[0]),right:BigInt(r.right[1]),source:'ATD-09'}));
 const proposals=[[190,194],[197,201],[210,214],[224,228],[236,240],[242,245]];
 const ladder=[];
 for(const q of [2,3,4,5,6])for(const t of [4,6,8,10])ladder.push(kernel(Math.floor((128*t-1)/q)+1,q));
 const newBands=proposals.map(([l,r])=>count(R(l,4)[0],R(r,4)[1],ladder));
 const gaps=[];let prev=175;
 for(const [l,r] of proposals.concat([[258,258]])){
  for(let j=prev;j<l;j+=2)gaps.push(count(R(j,4)[0],R(Math.min(j+2,l),4)[1],ladder,false));
  prev=r;
 }
 let cutoff=R(175,4)[0],blocked=null;
 const segments=[...newBands.map(v=>({...v,isBand:true})),...gaps.map(v=>({...v,isBand:false}))].sort((a,b)=>a.left<b.left?-1:a.left>b.left?1:0);
 for(const x of segments){
  ck(x.left>=cutoff||blocked!==null,'ordered nonoverlapping cover');
  if(blocked!==null)continue;
  if(x.left!==cutoff||(x.isBand?(x.lower.integer!==1n||x.upper.integer!==1n):x.upper.integer!==0n)){blocked={left:x.left,right:x.right,isBand:x.isBand};continue;}
  cutoff=x.right;if(x.isBand)bands.push({left:x.left,right:x.right,source:'ATD-10'});
 }
 return {schema:'ATD-10-counts/v1',checks:X.checks(),verified_height:'3000000000000',sample_horizon:10,scale:S,bands,newBands,gaps,cutoff,blocked,scope:'Counts rely on published finite RH verification and pinned ATD-09 counts. Proposals use earlier exploratory bands; no numerical ordinate list enters the filters.'};
}
function serialize(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'){
 module.exports={core,countMain,serialize};
 if(typeof require!=='undefined'&&require.main===module){
  const fs=require('fs'),sample=JSON.parse(fs.readFileSync(__dirname+'/samples.json','utf8')),prior=JSON.parse(fs.readFileSync(__dirname+'/../arith_tensor_dynamics_09/receipt.json','utf8'));
  process.stdout.write(serialize(countMain(sample,prior)));
 }
}
