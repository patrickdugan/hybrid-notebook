'use strict';
// ATD-14: continuous-collar TV-cap dual certificates.
function dualMain(receipt,optimized){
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


 const minB=(a,b)=>a<b?a:b,parse=x=>x.map(BigInt);
 function cosI(a){
  const m=fl(a[0]+a[1],2n),p=pi[0]+pi[1],k=fl(m+p/2n,p),x=sub(a,times(pi,2n*k));
  if(absI(x)[1]>4n*S)throw Error('trig range');
  let r=one,t=one,x2=neg(mul(x,x));for(let j=1;j<=48;j++){t=by(mul(t,x2),(2*j-1)*2*j);r=add(r,t);}
  const y=widen(r,1n);return [max(-S,y[0]),minB(S,y[1])];
 }
 const K=receipt.K,J=1024,rows=[];
 ck(receipt.schema==='ATD-14-coefficients/v1'&&optimized.schema==='ATD-14-optimization/v1','input contract');
 for(let ri=0;ri<receipt.rows.length;ri++){
  const r=receipt.rows[ri],o=optimized.rows[ri],R0=parse(r.R0),R1=parse(r.R),L0=parse(r.period),freq=div(pi,R1),factor=div(R(r.T),L0);
  ck(r.T===o.T,'aligned horizon');
  const coeff=r.coefficients.map(c=>({k:c.k,H:times(parse(c.H),c.k?2:1),d:sub(parse(c.nu),parse(c.background))}));
  const arms=o.results.map(a=>{
   const z=a.dual.z.map(BigInt);ck(z.every(x=>x>=0n&&x<=S),'dual box');
   const g=coeff.map((c,k)=>mul(c.H,I(z[k])));
   const second=sum(g.map((x,k)=>mul(absI(x),power(times(freq,k),2))));
   const obj=sum(g.map((x,k)=>mul(x,coeff[k].d)));
   return {arm:a.arm,g,second,objective:obj,sampleSup:0n};
  });
  // The grid covers the ENTIRE positive collar, not just the dictionary.
  // For fixed-point cos midpoint c, the recurrence y_k=T_k(c) with
  // downward rounding has error <=k^2*(base error+1) on the lattice.
  for(let j=0;j<=J;j++){
   const u=add(R0,R(j,J)),z=cosI(mul(freq,u)),cm=fl(z[0]+z[1],2n),ec=max(cm-z[0],z[1]-cm);
   ck(cm>=-S&&cm<=S,'recurrence base range');
   let y0=S,y1=cm;const s=arms.map(()=>zero);
   for(let k=0;k<=K;k++){
    const y=k===0?S:y1,err=BigInt(k)**2n*(ec+1n);
    const cv=[max(-S,y-err),minB(S,y+err)];
    for(let l=0;l<arms.length;l++)s[l]=add(s[l],mul(arms[l].g[k],cv));
    if(k>=1){const yn=fl(2n*cm*y1,S)-y0;y0=y1;y1=yn;}
   }
   for(let l=0;l<arms.length;l++)arms[l].sampleSup=max(arms[l].sampleSup,absI(s[l])[1]);
  }
  for(const a of arms){
   // Linear interpolation error <= h^2 ||g''||_infty / 8.
   a.interpolation_pad=ce(a.second[1],8n*BigInt(J)**2n);
   a.sup=a.sampleSup+a.interpolation_pad;
  }
  const caps=[];
  for(const M of [1,5,10,100]){
   const cap=BigInt(M)*S;
   let bestLow=0n,bestWitness='zero';
   for(const a of arms){
    const lb=mul(factor,I(max(0n,a.objective[0]-BigInt(M)*a.sup)))[0];
    if(lb>bestLow){bestLow=lb;bestWitness=a.arm;}
   }
   let bestHigh=null,bestPrimal=null;
   for(const a of o.results)for(const c of a.choices){
    if(BigInt(c.total_variation_upper)>cap)continue;
    const upper=mul(factor,I(BigInt(c.finite_penalized_upper)+BigInt(r.base_tail[1])))[1];
    if(bestHigh===null||upper<bestHigh){bestHigh=upper;bestPrimal={arm:a.arm,candidate:c.name,tv:BigInt(c.total_variation_upper)};}
   }
   ck(bestHigh!==null&&bestLow<=bestHigh,'continuous collar TV-cap weak duality');
   caps.push({M,lower:bestLow,upper:bestHigh,witness:bestWitness,primal:bestPrimal,upper_with_alias:bestHigh+BigInt(r.alias_upper)});
  }
  rows.push({T:r.T,grid_subdivisions:J,dual:arms.map(({arm,second,objective,sampleSup,interpolation_pad,sup})=>({arm,second,objective,sampleSup,interpolation_pad,sup})),caps});
 }
 return {schema:'ATD-14-tv-dual/v1',checks,scale:S,rows,scope:'Lower and upper certificates for the infinite Fourier positive-part collar extension objective under a total variation cap, NOT for the true compressed operator negativity.'};
}
function serializeDual(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs');process.stdout.write(serializeDual(dualMain(JSON.parse(fs.readFileSync(__dirname+'/receipt.json','utf8')),JSON.parse(fs.readFileSync(__dirname+'/optimized.json','utf8')))));}
