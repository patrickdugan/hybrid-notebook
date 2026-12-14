'use strict';
// ATD-10: two-resolvent canonical-product tail bounds.
function productMain(refinement){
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

 ck(refinement.schema==='ATD-10-refinement/v1'&&refinement.bands.length===14,'refined counts contract');
 const N=2048,NN=BigInt(N),lnN=log(R(N)),A=R(9,4),B=R(25,4);
 let z3=one,p2=zero,p3=zero;
 for(let n=2;n<=N;n++){
  const b=BigInt(n),l=log(R(n));
  z3=add(z3,R(1,b**3n));p2=add(p2,div(l,R(b*b)));p3=add(p3,div(l,R(b**3n)));
 }
 function tailPlain(s){
  const integral=R(1,BigInt(s-1)*NN**BigInt(s-1)),f=R(1,NN**BigInt(s));
  const low=sub(integral,by(f,2)),err=R(s,8n*NN**BigInt(s+1));
  return [low[0],low[1]+err[1]];
 }
 function tailLog(s){
  const integral=div(add(by(lnN,s-1),R(1,(s-1)**2)),R(NN**BigInt(s-1)));
  const f=div(lnN,R(NN**BigInt(s))),low=sub(integral,by(f,2));
  const err=div(sub(times(lnN,s),one),R(8n*NN**BigInt(s+1)));
  return [low[0],low[1]+err[1]];
 }
 z3=add(z3,tailPlain(3));p2=add(p2,tailLog(2));p3=add(p3,tailLog(3));
 const z2=by(power(pi,2),6);
 const D2=sub(sub(R(3,2),by(add(lnpi,gamma),2)),div(p2,z2));
 const D3=sub(sub(sub(R(11,6),by(add(lnpi,gamma),2)),ln2),div(p3,z3));
 ck(D2[0]>0n&&D3[0]>0n,'positive resolvent budgets');
 // After the finite verified height, symmetry cancels the linear d term.
 // |proxy discrepancy| <=16/H^2 < 2e-24; use 1e-22 for both.
 const HEIGHT=3n*10n**12n,proxyError=R(1,10n**22n);
 ck(16n*10n**22n<HEIGHT*HEIGHT,'proxy error bound');
 const SA=widen(by(D2,3),proxyError[1]),SB=widen(by(D3,5),proxyError[1]);
 const bands=refinement.bands.map(b=>b.map(BigInt));
 const initial=refinement.initial.map(b=>b.map(BigInt));
 const records=[];
 for(let j=0;j<bands.length;j++){
  const cutoff=j===bands.length-1?BigInt(refinement.cutoff):initial[j][1],rr=I(cutoff),rr2=power(rr,2);
  let P=SA,Q=by(sub(SA,SB),4);
  for(const b of bands.slice(0,j+1)){
   const u=power(b,2),t=div(one,add(u,A)),q=div(one,mul(add(u,A),add(u,B)));
   P=sub(P,t);Q=sub(Q,q);
  }
  ck(P[0]>0n&&Q[0]>0n,'positive tail resolvent enclosures');
  const tm=div(one,add(rr2,A)),Z=[Q[0],mul(add(one,times(tm,4)),Q)[1]];
  const rows=[];
  for(const y of [1,5,10,20]){
   if(BigInt(2*y)*S>=cutoff)continue;
   const y2=R(y*y),U=sub(y2,A),c2=sub(mul(A,y2),by(power(y2,2),2));
   const x1=mul(absI(U),tm),x2=mul(A,tm);
   ck(x1[1]<S&&x2[1]<S,'log series radius');
   const coeff=add(div(power(absI(U),3),times(sub(one,x1),3)),div(power(A,3),times(sub(one,x2),3)));
   const remainder=mul(mul(coeff,tm),Z)[1];
   const tail=widen(add(mul(y2,P),mul(c2,Z)),remainder);
   const partial=sum(bands.slice(0,j+1).map(b=>log(add(one,div(y2,power(b,2))))));
   // The complex high-ordinate factors differ from their real ordinate proxies
   // in real log by <= (y^2+2 y^4) sum gamma^-4, sum <=4/H^2.
   const off=R(4n*(BigInt(y*y)+2n*BigInt(y)**4n),HEIGHT*HEIGHT)[1];
   const full=widen(add(partial,tail),off);
   rows.push({y,partial_log:partial,tail_log:tail,third_order_remainder:remainder,offaxis_log_padding:off,full_log:full,ratio:exp(full)});
  }
  records.push({cutoff,count:j+1,P,Q,Z,tm,rows});
 }
 const common=[];
 for(const y of [1,5,10,20]){
  const vals=records.flatMap(x=>x.rows.filter(v=>v.y===y).map(v=>v.full_log));
  const inter=[max(...vals.map(v=>v[0])),min(...vals.map(v=>v[1]))];
  ck(inter[0]<=inter[1],'consistent cutoff ladder');common.push({y,log_ratio:inter,ratio:exp(inter)});
 }
 return {schema:'ATD-10-product/v1',checks,scale:S,series_cutoff:N,D2,D3,SA,SB,proxy_error:proxyError,records,common,scope:'Rigorous imaginary-axis Xi product bounds using two resolvent moments, refined singleton bands and the published finite-height verification; allows off-line zeros above that height.'};
}
function serializeProduct(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs');process.stdout.write(serializeProduct(productMain(JSON.parse(fs.readFileSync(__dirname+'/refinement.json','utf8')))));}
