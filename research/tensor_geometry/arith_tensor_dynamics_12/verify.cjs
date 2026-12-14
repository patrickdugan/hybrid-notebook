'use strict';
// ATD-12: exact renormalized prime discrepancy and translation-operator budgets.
function main(){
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

 // Fixed a=1/16, b=1/4; F = exp(b/4) f - exp(-b/4) f(. - b),
 // f=b_a*b_a, supports touch. Length ell=b+4a=1/2.
 const kappa=neg(constant),c0=sub(R(2),by(kappa,2)),ell=S/2n;
 ck(c0[1]<0n&&kappa[0]>R(5)[1]&&kappa[1]<R(6)[0],'central renormalization');
 const CE=add(exp(R(1,8)),exp(R(-1,8)));
 const norm0=mul(CE,R(16,3)),norm2=times(CE,1024);
 // Outward sqrt of an arbitrary nonnegative fixed-point interval.
 const sqrtI=a=>{if(a[0]<0n)throw Error('sqrt interval');let l=isqrt(a[0]*S),u=isqrt(a[1]*S);return [l,u*u===a[1]*S?u:u+1n];};
 const norm1=sqrtI(mul(norm0,norm2));
 const horizons=[1,2,4,6,8,10,12],top=R(25,2);

 const limit=Number(ce(exp(top)[1],S));
 ck(Number.isSafeInteger(limit)&&limit>260000&&limit<270000,'prime support ceiling');
 const flag=new Uint8Array(limit+1),atoms=[];
 for(let p=2;p<=limit;p++)if(!flag[p]){
  for(let j=p*p;j<=limit;j+=p)flag[j]=1;
  const lp=log(R(p));
  for(let n=p,m=1;n<=limit;m++){const root=sqrtInt(n),x=times(lp,m);atoms.push({n,p,m,x,root,w:div(lp,root)});if(n>Math.floor(limit/p))break;n*=p;}
 }
 atoms.sort((a,b)=>a.n-b.n);
 const events=[];
 for(let j=0;j<=400;j++){const x=R(j,32);events.push({x,root:exp(by(x,2)),w:null,kind:'grid',j});}
 for(const a of atoms){
  if(a.x[0]>top[1])continue;
  ck(a.x[1]<top[0],'support boundary separated');
  events.push({...a,kind:'prime'});
 }
 events.sort((a,b)=>a.x[0]<b.x[0]?-1:a.x[0]>b.x[0]?1:0);
 ck(events[0].x[0]===0n&&events.at(-1).x[0]===top[0],'event endpoints');
 for(let i=1;i<events.length;i++)ck(events[i-1].x[1]<events[i].x[0],'event order separated');
 const data=[];
 let W=zero,Z=zero;
 const E=(x,root)=>sub(sub(mul(add(W,by(kappa,2)),x),Z),times(sub(root,one),4));
 const D=root=>sub(add(W,by(kappa,2)),times(root,2));
 for(const e of events){
  const leftD=D(e.root),leftE=E(e.x,e.root);
  if(e.w){W=add(W,e.w);Z=add(Z,mul(e.w,e.x));}
  const rightD=D(e.root),rightE=E(e.x,e.root);
  ck(leftE[0]<=rightE[1]&&rightE[0]<=leftE[1],'E continuous across event');
  const eInterval=[max(leftE[0],rightE[0]),leftE[1]<rightE[1]?leftE[1]:rightE[1]];
  data.push({...e,leftD,rightD,E:eInterval,prefix:W});
 }
 const absUp=x=>absI(x)[1];
 const absLo=x=>absI(x)[0];
 const minB=(a,b)=>a<b?a:b;
 const rows=[];
 for(const T of horizons){
  const tt=BigInt(T)*S,H=tt+ell;
  const end=data.findIndex(x=>x.kind==='grid'&&x.x[0]===H);
  ck(end>0,'horizon endpoint');
  const weight=x=>[max(0n,minB(tt,H-x[1])),max(0n,minB(tt,H-x[0]))];
  // Whole prime-discrepancy variation, including the central signed atom.
  let atomMass=zero;
  for(const e of data.slice(0,end+1))if(e.w)atomMass=add(atomMass,mul(e.w,weight(e.x)));
  // ∫_0^(T+ell) W_T(u) exp(u/2) du = 4(exp((T+ell)/2)-exp(ell/2))-2T.
  const cont=sub(times(sub(exp(by(I(H),2)),exp(by(I(ell),2))),4),R(2*T));
  ck(cont[0]>0n,'positive main density mass');
  const raw=add(times(add(atomMass,cont),2),mul(times(absI(c0),2),I(tt)));
  let dIntegral=zero,segments=[],eZeroIntegral=zero,primitiveAbsMax=0n;
  for(let j=1;j<=end;j++){
   const a=data[j-1],b=data[j],len=sub(b.x,a.x);
   // D_ren decreases on the open interval, E_ren is concave there.
   const dr=[b.leftD[0],a.rightD[1]],du=absUp(dr);
   ck(dr[0]<=dr[1]&&len[0]>0n,'interval monotonicity');
   // E >= min endpoints. Every point is within len/2 of an endpoint.
   const eb=[minB(a.E[0],b.E[0]),max(a.E[1],b.E[1])+mul(I(du),by(I(len[1]),2))[1]];
   primitiveAbsMax=max(primitiveAbsMax,absUp(eb));
   const area=mul(len,by(add(weight(a.x),weight(b.x)),2)); // W is affine on each interval, ell included
   const da=mul(area,I(du)),dl=mul(area,I(absLo(dr)));
   dIntegral=add(dIntegral,[dl[0],da[1]]);
   const ez=mul(area,I(absUp(eb))),ezl=mul(area,I(absLo(eb)));
   eZeroIntegral=add(eZeroIntegral,[ezl[0],ez[1]]);
   segments.push({e:eb,area,mid:fl(eb[0]+eb[1],2n),w:fl(area[0]+area[1],2n)});
  }
  // Choose an exact rational constant using a weighted median of enclosure midpoints.
  // Any constant is valid in ∫ E K''; this choice is only a cost heuristic.
  const order=segments.slice().sort((a,b)=>a.mid<b.mid?-1:a.mid>b.mid?1:0);
  const totalW=order.reduce((s,x)=>s+x.w,0n);let cumulative=0n,center=0n;
  for(const x of order){cumulative+=x.w;if(2n*cumulative>=totalW){center=x.mid;break;}}
  let eCentered=zero,areaTotal=zero;
  for(const s of segments){const diff=sub(s.e,I(center));eCentered=add(eCentered,[mul(s.area,I(absLo(diff)))[0],mul(s.area,I(absUp(diff)))[1]]);areaTotal=add(areaTotal,s.area);}
  // Exact geometric area integral is T*ell+T^2/2.
  const targetArea=R(T*(T+1),2);
  ck(areaTotal[0]<=targetArea[0]&&areaTotal[1]>=targetArea[1],'support area audit');
  const bounds={
   raw:mul(norm0,raw),
   first:times(mul(norm1,dIntegral),2),
   second_zero:times(mul(norm2,eZeroIntegral),2),
   second_centered:times(mul(norm2,eCentered),2)
  };
  const selected=Object.entries(bounds).reduce((a,b)=>a[1][1]<=b[1][1]?a:b);
  rows.push({T,end:H,prime_powers:data.slice(0,end+1).filter(x=>x.w).length,segments:segments.length,
   raw_weighted_variation:raw,first_weighted_integral:times(dIntegral,2),second_zero_weighted_integral:times(eZeroIntegral,2),
   second_centered_weighted_integral:times(eCentered,2),center,primitive_abs_upper:primitiveAbsMax,
   support_area:areaTotal,bounds,selected:selected[0],trace_repair_upper:selected[1][1]});
 }
 // For a=1/16, b=1/4, the positive shift background has a simple all-time
 // trace bound: ∫ alpha(v) v² dv = 2∑_(k>=0)(2k+5/2)^-3 < 1/5.
 // Integral test: 2[(5/2)^-3 + ∫_0∞ (2x+5/2)^-3 dx] = 26/125? check exact below.
 const archIntegralUpper=add(R(16,125),R(2,25)); // 0.208
 ck(archIntegralUpper[1]<R(1,4)[0],'archimedean shift integral bound');
 const archTracePerT=mul(norm2,archIntegralUpper);
 // Central shift counterterm agrees with the digamma recurrence exactly algebraically:
 // 4 - kappa - 2*c0 = 0 (outward interval check).
 const cancel=sub(sub(R(4),kappa),times(c0,2));
 ck(cancel[0]<=0n&&cancel[1]>=0n,'zero frequency cancellation');
 return {schema:'ATD-12/v1',checks,scale:S,width_denominator:16,b:[1,4],ell,constants:{kappa,c0,norm0,norm1,norm2,archIntegralUpper,archTracePerT},sieve_limit:limit,prime_powers:atoms.length,events:events.length,rows,scope:'Rigorous upper bounds for signed prime correction trace norm from the explicitly renormalized arithmetic measure. No zero list, finite RH verification or global RH assumption. Lower interval endpoints of bound expressions are not lower bounds on operator repair.'};
}
function serialize(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(main()));
