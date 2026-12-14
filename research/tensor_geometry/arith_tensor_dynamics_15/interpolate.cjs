'use strict';
// ATD-15: one-sided trace bounds from exact positive cardinal interpolation.
function interpMain(r13,t13,r14,o14,cert){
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


 const parse=x=>x.map(BigInt),minB=(a,b)=>a<b?a:b,pos=x=>[max(0n,x[0]),max(0n,x[1])],CE=add(exp(R(1,8)),exp(R(-1,8))),hConst=add(CE,R(2)),aInv=R(16);
 function sq(a){const u=absI(a);return [fl(u[0]*u[0],S),ce(u[1]*u[1],S)];}
 function sqrtI(a){if(a[0]<0n)throw Error('sqrt interval');const l=isqrt(a[0]*S),u=isqrt(a[1]*S);return [l,u*u===a[1]*S?u:u+1n];}
 function trig(a,isSin=false){
  const m=fl(a[0]+a[1],2n),p=pi[0]+pi[1],k=fl(m+p/2n,p),x=sub(a,times(pi,2n*k));
  if(absI(x)[1]>4n*S)throw Error('trig range');
  let t=isSin?x:one,r=t,x2=neg(mul(x,x));
  for(let j=1;j<=48;j++){t=by(mul(t,x2),isSin?2*j*(2*j+1):(2*j-1)*2*j);r=add(r,t);}
  const y=widen(r,1n);return [max(-S,y[0]),minB(S,y[1])];
 }
 function weights(theta,degree){
  const c=trig(theta),u=sub(one,c);let a,s;
  if(degree===1){
   a=by(add(R(2),c),3);s=div(times(u,2),sq(theta));
  }else{
   // Three equally spaced nodes at v=-1,0,1 on each two-cell panel:
   // g(v)=1+i sin(theta)v-(1-cos(theta))v², |g(v)|<=1.
   const si=trig(theta,true),t2=sq(theta),t3=mul(t2,theta);
   a=sub(one,mul(R(2,15),sq(u)));
   const i0=div(si,theta),i1=div(sub(si,mul(theta,c)),t2);
   const i2=div(sub(add(mul(t2,si),times(mul(theta,c),2)),times(si,2)),t3);
   s=add(sub(i0,mul(u,i2)),mul(si,i1));
  }
  a=[max(0n,a[0]),minB(S,a[1])];s=[max(-S,s[0]),minB(S,s[1])];
  const trace=sub(one,a),rad=sub(sq(add(one,a)),times(sq(s),4));
  ck(rad[1]>=0n,'rank-two norm radicand');
  const D=sqrtI(pos(rad)),positive=pos(by(sub(D,trace),2)),negative=pos(by(add(D,trace),2));
  ck(positive[0]<=S&&negative[0]<=S,'one-sided rank-one repair unit bound');
  return {positive:[positive[0],minB(S,positive[1])],negative:[negative[0],minB(S,negative[1])],trace,D};
 }
 function alias(T,R0,period){
  const gap=sub(sub(period,T),R(1,2)),r0=R(5,2);
  ck(gap[0]>0n,'alias separation');
  return div(exp(neg(mul(r0,gap))),mul(mul(r0,sub(one,exp(neg(mul(r0,period))))),sub(one,exp(neg(times(gap,2))))));
 }
 function pTail(R0,K){
  const rpi=div(R0,pi),C4=mul(hConst,power(mul(aInv,rpi),4)),wK=times(div(pi,R0),K),r0=R(5,2);
  const C=add(div(R(2),r0),log(add(one,div(wK,r0))));
  ck(C[0]>S/4n,'monotone p tail envelope');
  return div(times(mul(C4,add(by(C,3),R(1,9))),2),R(BigInt(K)**3n));
 }
 ck(r13.schema==='ATD-13/v1'&&t13.schema==='ATD-13-tightened/v1'&&r14.schema==='ATD-14-coefficients/v1'&&o14.schema==='ATD-14-optimization/v1','periodic input contracts');
 ck(cert.schema==='ATD-15-toeplitz/v1'&&cert.rows.every(r=>r.certificate.passed&&r.N===12*64/r.stride+1),'positive cardinal lattice certificates');
 const rows=[];
 for(let i=0;i<r13.rows.length;i++){
  const b13=r13.rows[i],t=t13.rows[i].budgets.at(-1),b14=r14.rows[i],o=o14.rows[i];
  ck(b13.T===b14.T&&o.T===b13.T&&t13.rows[i].T===b13.T,'horizon alignment');
  const T=R(b13.T),arms=[];
  function arm(label,row,correction,extraTail,baseTail){
   const RR=parse(row.R),period=parse(row.period),freq=div(pi,RR),factor=div(T,period),K=row.coefficients.length-1;
   const tailP=pTail(RR,K),tail=add(add(I(BigInt(baseTail)),I(BigInt(extraTail))),[0n,tailP[1]]);
   const signed=row.coefficients.map((c,k)=>{
    const w=times(freq,k),nu=add(parse(c.nu),correction(k,w));
    return times(mul(parse(c.H),sub(parse(c.background),nu)),k?2:1);
   });
   for(const c of cert.rows)for(const degree of [1,2]){
    const delta=R(c.stride,c.step_denominator),stepCount=b13.T*c.step_denominator/c.stride;
    ck(Number.isInteger(stepCount)&&stepCount+1<=c.N&&stepCount%degree===0,'leading positive matrix and panels used');
    let error=zero,symmetric=zero,linearSimple=zero;
    for(let k=1;k<=K;k++){
     const theta=mul(times(freq,k),delta),w=weights(theta,degree),v=signed[k];
     error=add(error,add(mul(pos(v),w.positive),mul(pos(neg(v)),w.negative)));
     symmetric=add(symmetric,mul(absI(v),w.D));
     // Crude pointwise error ||e-interp|| <= min(2,theta²/8)*sqrt(T).
     const e=by(sq(theta),8),b=[minB(2n*S,e[0]),minB(2n*S,e[1])];
     linearSimple=add(linearSimple,times(mul(absI(v),b),2));
    }
    const aliasPad=add(alias(T,RR,period),mul(degree===1?one:R(25,16),alias(add(T,times(delta,degree===1?2:4)),RR,period)));
    const low=mul(factor,error),tailScaled=mul(factor,tail),bound=add(add(low,tailScaled),[0n,aliasPad[1]])[1];
    const normBound=add(add(mul(factor,symmetric),times(tailScaled,2)),[0n,aliasPad[1]])[1];
    const naiveBound=add(add(mul(factor,linearSimple),times(tailScaled,2)),[0n,aliasPad[1]])[1];
    ck(bound<=normBound,'one-sided vs symmetric envelope');
    arms.push({label,degree,stride:c.stride,step_denominator:c.step_denominator,N:stepCount+1,period,low_one_sided:low,low_trace_norm:mul(factor,symmetric),prime_tail:BigInt(baseTail),extra_tail:BigInt(extraTail),arch_tail:tailP,tail_scaled:tailScaled,alias_error_upper:aliasPad[1],repair_upper:bound,trace_norm_upper:normBound,crude_linear_interpolation_upper:degree===1?naiveBound:null});
   }
  }
  arm('ATD13_compensated',b13,()=>zero,0n,t.tail[1]);
  const q13=BigInt(t.best.mass);
  arm('ATD13_boundary',b13,k=>I(k%2?-q13:q13),t.best.extra_tail,t.tail[1]);
  arm('ATD14_compensated',b14,()=>zero,0n,b14.base_tail[1]);
  for(const a of o.results){
   const cols=a.columns,q=a.best.q.map(BigInt);
   const correction=(k,w)=>{
    let z=zero;
    for(let j=0;j<q.length;j++)if(q[j]){
     const c=cols[j],co=k===0?one:trig(mul(w,parse(c.center)));
     let phi=co;
     if(c.kind==='tent'&&k){const x=by(w,16);phi=mul(co,sq(div(trig(x,true),x)));}
     z=add(z,mul(I(q[j]),phi));
    }
    return z;
   };
   arm('ATD14_'+a.arm,b14,correction,a.best.extra_tail,b14.base_tail[1]);
  }
  const best=arms.reduce((x,y)=>x.repair_upper<=y.repair_upper?x:y);
  rows.push({T:b13.T,ATD14_repair_upper:BigInt(o.best_repair_upper),arms,best});
 }
 return {schema:'ATD-15-interpolation/v1',checks,scale:S,rows,scope:'Certified trace-repair upper bounds for the continuum operator from exact PSD Toeplitz cardinal interpolation; no zero information. All upper bounds may overestimate actual negativity.'};
}
function serializeInterp(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){
 const fs=require('fs'),read=p=>JSON.parse(fs.readFileSync(__dirname+'/'+p,'utf8'));
 process.stdout.write(serializeInterp(interpMain(read('../arith_tensor_dynamics_13/receipt.json'),read('../arith_tensor_dynamics_13/tightened.json'),read('../arith_tensor_dynamics_14/receipt.json'),read('../arith_tensor_dynamics_14/optimized.json'),read('toeplitz.json'))));
}
