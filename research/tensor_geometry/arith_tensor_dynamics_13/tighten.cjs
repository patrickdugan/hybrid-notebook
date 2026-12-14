'use strict';
// ATD-13: residual Parseval tails and invisible boundary mass optimization.
function tightenMain(receipt,background){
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


 const CE=add(exp(R(1,8)),exp(R(-1,8))),hConst=add(CE,R(2)),aInv=R(16);
 const minB=(a,b)=>a<b?a:b;
 function sq(a){const u=absI(a);return [fl(u[0]*u[0],S),ce(u[1]*u[1],S)];}
 function sqrtI(a){if(a[0]<0n)throw Error('sqrt interval');const l=isqrt(a[0]*S),u=isqrt(a[1]*S);return [l,u*u===a[1]*S?u:u+1n];}
 function cosI(a){
  const mid=fl(a[0]+a[1],2n),period=pi[0]+pi[1],k=fl(mid+period/2n,period),x=sub(a,times(pi,2n*k));
  if(absI(x)[1]>4n*S)throw Error('trig range');
  let r=one,t=one,x2=neg(mul(x,x));for(let j=1;j<=48;j++){t=by(mul(t,x2),(2*j-1)*2*j);r=add(r,t);}
  const y=widen(r,1n);return [max(-S,y[0]),minB(S,y[1])];
 }
 const parse=x=>x.map(BigInt),pos=x=>[max(0n,x[0]),max(0n,x[1])];
 ck(receipt.schema==='ATD-13/v1'&&background.schema==='ATD-12-background/v1','pinned input contract');
 const rows=[];
 for(const r of receipt.rows){
  const T=R(r.T),L0=parse(r.period),R0=parse(r.R),freq=div(pi,R0),factor=div(T,L0),rpi=div(R0,pi);
  const energy=mul(L0,parse(r.primitive_l2_squared)),alias=[0n,BigInt(r.alias_upper)];
  const cs=r.coefficients.map(c=>({k:c.k,nu:parse(c.nu),p:parse(c.background),H:parse(c.H)}));
  const cuts=new Set(r.budgets.map(b=>b.k)),byK=new Map();
  let used=zero,absPrefix=zero,posPrefix=zero;
  for(const c of cs){
   if(c.k!==0)used=add(used,times(div(sq(c.nu),sq(times(freq,c.k))),2));
   absPrefix=add(absPrefix,times(mul(c.H,absI(c.nu)),c.k?2:1));
   posPrefix=add(posPrefix,times(mul(c.H,pos(sub(c.nu,c.p))),c.k?2:1));
   if(!cuts.has(c.k))continue;
   const raw=sub(energy,used);ck(raw[1]>=0n,'Parseval residual nonnegative');
   const residual=pos(raw),K=BigInt(c.k),tailSq=div(times(mul(mul(sq(hConst),power(aInv,8)),power(rpi,6)),2),R(5n*K**5n));
   const residualTail=sqrtI(mul(residual,tailSq));
   const old=r.budgets.find(x=>x.k===c.k);
   const tail=[0n,minB(BigInt(old.tail[1]),residualTail[1])];
   const hTail=div(times(mul(hConst,power(mul(aInv,rpi),4)),2),R(3n*K**3n));
   const defect=mul(factor,add(absPrefix,tail))[1];
   const repair=add(mul(factor,add(posPrefix,tail)),alias)[1];
   ck(defect<=BigInt(old.defect_upper)&&repair<=BigInt(old.repair_upper),'residual budget improves or ties');
   byK.set(c.k,{k:c.k,used_energy:used,residual_energy:residual,residual_tail:residualTail,tail,hTail,defect_upper:defect,repair_upper:repair,partial_repair:mul(factor,posPrefix),old_repair_upper:BigInt(old.repair_upper),best:{mass:0n,repair_upper:repair,partial_repair:mul(factor,posPrefix),extra_tail:0n}});
  }
  // Adding q delta_R is invisible on the target window. Try a fixed
  // rational ladder. Each candidate has its own rigorous extra tail budget.
  for(let j=-20;j<=20;j++){
   const q=R(j,20);let v=zero;
   for(const c of cs){
    const d=add(sub(c.nu,c.p),times(q,c.k%2?-1:1));
    v=add(v,times(mul(c.H,pos(d)),c.k?2:1));
    const b=byK.get(c.k);if(!b)continue;
    const extra=mul(absI(q),b.hTail)[1],partial=mul(factor,v);
    const repair=add(add(partial,mul(factor,add(b.tail,[0n,extra]))),alias)[1];
    if(repair<b.best.repair_upper)b.best={mass:q[0],repair_upper:repair,partial_repair:partial,extra_tail:extra};
   }
  }
  for(const b of byK.values())ck(b.best.repair_upper<=b.repair_upper,'invisible boundary search improves or ties');
  // Independent check against the previous exact signed-defect evaluation.
  // D(t) equals the periodic coefficient series in the compression window.
  const audits=[],b=byK.get(receipt.K);
  for(const a of background.rows){
   if(a.lag>r.T*background.lag_denominator)continue;
   const t=R(a.lag,background.lag_denominator);let z=zero;
   for(const c of cs){
    const term=mul(mul(c.nu,c.H),cosI(mul(times(freq,c.k),t)));
    z=add(z,times(term,c.k?2:1));
   }
   const value=div(z,L0),tail=div(b.tail,L0)[1],enclosure=widen(value,tail),ref=parse(a.defect);
   ck(enclosure[0]<=ref[1]&&enclosure[1]>=ref[0],'periodic signed-defect cross-check');
   audits.push({lag:a.lag,lag_denominator:background.lag_denominator,partial:value,tail_upper:tail,enclosure,reference:ref});
  }
  rows.push({T:r.T,energy,budgets:[...byK.values()],audits});
 }
 return {schema:'ATD-13-tightened/v1',checks,scale:S,rows,boundary_ladder:{min:-20,max:20,denominator:20},scope:'Exact residual Parseval and invisible boundary mass certificates; finite upper bounds only. Independent signed-defect comparison with ATD-12.'};
}
function serializeTight(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs');const a=JSON.parse(fs.readFileSync(__dirname+'/receipt.json','utf8')),b=JSON.parse(fs.readFileSync(__dirname+'/../arith_tensor_dynamics_12/background.json','utf8'));process.stdout.write(serializeTight(tightenMain(a,b)));}
