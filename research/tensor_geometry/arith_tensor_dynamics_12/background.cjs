'use strict';
// ATD-12: independent positive shift-energy kernel and prime-defect check.
function backgroundMain(prev){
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
 // g monotone on [0,infty), exact cubic endpoints in x=8|u|.
 function gp(u){let x=8n*abs(u);if(x>=2n*S)return zero;let p=x>=S?(2n*S-x)**3n:4n*S**3n-6n*x*x*S+3n*x**3n;return [fl(4n*p,3n*S*S),ce(4n*p,3n*S*S)];}
 function g(a){const b=absI(a);return [gp(b[1])[0],gp(b[0])[1]];}
 function hi(r){const x=by(r,16);return power(div(sub(exp(x),exp(neg(x))),times(x,2)),4);}
 const hp=hi(R(1,2)),CE=add(exp(R(1,8)),exp(R(-1,8)));
 // w(v)=v exp(-v/2)/(1-exp(-2v))=exp(v/2)/(2*sinh(v)/v).
 // Cauchy radius 2, sup <6, degree 80, remainder <=12/2^81 for 0<=v<=1.
 const M=80,fac=[1n];for(let j=1;j<=M+1;j++)fac.push(fac[j-1]*BigInt(j));
 const den=Array.from({length:M+1},(_,j)=>j%2?zero:R(2,fac[j+1])),w=[];
 for(let j=0;j<=M;j++){let v=R(1,(2n**BigInt(j))*fac[j]);for(let k=2;k<=j;k+=2)v=sub(v,mul(den[k],w[j-k]));w.push(by(v,2));}
 const cauchyError=ce(3072n*S,2n**81n);
 function polyMul(a,b){let c=Array.from({length:a.length+b.length-1},()=>zero);for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)c[i+j]=add(c[i+j],mul(a[i],b[j]));return c;}
 function polyG(offset,mid){const u=mid+offset,sg=u<0n?-1n:1n,x=8n*abs(u);if(x>=2n*S)return [zero,zero,zero,zero];let p=[I(8n*sg*offset),R(8n*sg)];if(x>=S){p=[sub(R(2),p[0]),neg(p[1])];return polyMul(polyMul(p,p),p).map(a=>mul(a,R(4,3)));}const p2=polyMul(p,p),p3=polyMul(p2,p);return Array.from({length:4},(_,j)=>mul(sum([j===0?R(4):zero,j<p2.length?times(p2[j],-6):zero,times(p3[j],3)]),R(4,3)));}

 const b=S/4n,L=S/4n,ell=S/2n,kappa=neg(constant),c0=sub(R(2),by(kappa,2));
 const knots=[...new Set([-b,0n,b].flatMap(s=>[-L,-L/2n,0n,L/2n,L].map(x=>x+s)))].sort((a,b)=>a<b?-1:a>b?1:0);
 const gb=x=>sub(sub(mul(CE,g(x)),g(sub(x,I(b)))),g(add(x,I(b))));
 function polyGB(offset,mid){
  const p=polyG(offset,mid),q=polyG(offset-b,mid),r=polyG(offset+b,mid);
  return p.map((x,j)=>sub(sub(mul(CE,x),q[j]),r[j]));
 }
 const w5=[];
 for(let j=0;j<=M;j++){
  let v=R((-3n)**BigInt(j),(2n**BigInt(j))*fac[j]);
  for(let k=2;k<=j;k+=2)v=sub(v,mul(den[k],w5[j-k]));
  w5.push(by(v,2));
 }
 // Cauchy: sup |v alpha(v)| on |v|=2 is <42.
 // Remainder <=84/2^81 on [0,1]; numerator/v bounded by 1280.
 const err5=ce(107520n*S,2n**81n);
 function near(t){
  const end=t+ell,g0=gb(I(t)),pts=[0n,end];
  for(const k of knots)for(const p of [t+k,-t+k])if(p>0n&&p<end)pts.push(p);
  const grid=[...new Set(pts)].sort((a,b)=>a<b?-1:a>b?1:0);
  let out=zero;
  for(let i=1;i<grid.length;i++){
   const l=grid[i-1],r=grid[i],mid=(l+r)/2n,p=polyGB(-t,mid),q=polyGB(t,mid);
   const c=Array.from({length:4},(_,j)=>sub(j===0?times(g0,2):zero,add(p[j],q[j])));
   if(l===0n){ck(c[0][0]<=0n&&c[0][1]>=0n,'shift-energy origin cancellation');c[0]=zero;}
   const lp=[one],rp=[one];
   for(let j=1;j<=M+3;j++){lp.push(mul(lp[j-1],I(l)));rp.push(mul(rp[j-1],I(r)));}
   const moment=[l>0n?log(div(I(r),I(l))):zero];for(let k=1;k<=M+3;k++)moment.push(by(sub(rp[k],lp[k]),k));
   for(let j=0;j<4;j++)for(let k=0;k<=M;k++){if(j===0&&k===0&&l===0n)continue;out=add(out,mul(mul(c[j],w5[k]),moment[j+k]));}
  }
  // Outside the compact translate support, numerator is exactly 2g0.
  const ratio=exp(neg(times(I(end),2)));let E=exp(neg(mul(R(5,2),I(end)))),tail=zero,bound,k=0;
  for(;k<512;k++){
   tail=add(tail,div(E,R(4*k+5,2)));E=mul(E,ratio);
   bound=div(E,sub(one,ratio));if(bound[1]<S/10n**24n)break;
  }
  ck(k<512,'shift-energy tail bound');
  return widen(add(out,times(mul(g0,add(tail,[0n,bound[1]])),2)),err5);
 }
 function far(t){
  const D=I(t-ell),ratio=exp(neg(times(D,2))),qa=exp(R(-1,4)),qb=exp(R(-1,2));
  let E=exp(neg(mul(R(5,2),D))),A=exp(R(-5,16)),B=exp(R(-5,8)),out=zero,bound,k=0;
  for(;k<4096;k++){
   const r=R(4*k+5,2),f=div(sub(one,A),by(r,8));
   const m=sub(add(one,power(B,2)),mul(CE,B));
   out=add(out,mul(mul(E,power(f,4)),m));
   E=mul(E,ratio);A=mul(A,qa);B=mul(B,qb);
   bound=times(div(E,sub(one,ratio)),5);if(bound[1]<S/10n**24n)break;
  }
  ck(k<4096,'exterior shift-energy tail bound');
  return widen(out,bound[1]);
 }
 // Direct polynomial/Taylor integration of g_b(v) exp(|t-v|/2).
 // On the exterior the pole-filter identity gives exact zero.
 function continuous(t){
  if(t>=ell)return zero;
  const grid=[...new Set([...knots,t])].sort((a,b)=>a<b?-1:a>b?1:0);
  let total=zero;
  for(let j=1;j<grid.length;j++){
   const l=grid[j-1],r=grid[j],mid=(l+r)/2n,sg=mid<t?1n:-1n;
   const p=polyGB(0n,mid),q=Array.from({length:41},(_,k)=>R((-sg)**BigInt(k),(2n**BigInt(k))*fac[k]));
   const z=polyMul(p,q),lp=[one],rp=[one];
   for(let k=1;k<=z.length;k++){lp.push(mul(lp[k-1],I(l)));rp.push(mul(rp[k-1],I(r)));}
   let val=zero;for(let k=0;k<z.length;k++)val=add(val,mul(z[k],by(sub(rp[k+1],lp[k+1]),k+1)));
   total=add(total,mul(exp(by(I(sg*t),2)),val));
  }
  return widen(total,10n);
 }
 const limit=Number(ce(exp(R(13,2))[1],S)),flag=new Uint8Array(limit+1),pr=[];
 for(let p=2;p<=limit;p++)if(!flag[p]){
  for(let j=p*p;j<=limit;j+=p)flag[j]=1;const lp=log(R(p));
  for(let n=p,m=1;n<=limit;m++){pr.push({x:times(lp,m),w:div(lp,sqrtInt(n))});if(n>Math.floor(limit/p))break;n*=p;}
 }
 ck(prev.schema==='ATD-09/v1'&&prev.B.length===193,'pinned base');
 const rows=[];
 for(const k of [0,1,4,8,12,16,24,32,64,128,192]){
  const t=BigInt(k)*S/32n,P=t<=ell?near(t):far(t),C=continuous(t),central=times(mul(c0,gb(I(t))),-2);
  let atom=zero;for(const a of pr)atom=add(atom,mul(a.w,add(gb(sub(I(t),a.x)),gb(add(I(t),a.x)))));
  const defect=add(sub(atom,C),central),reconstructed=sub(P,defect),reference=prev.B[k].map(BigInt);
  ck(reconstructed[0]<=reference[1]&&reconstructed[1]>=reference[0],'independent geometric reconstruction overlap at '+k);
  rows.push({lag:k,positive_background:P,continuous_density:C,central_atom:central,prime_shift_sum:atom,defect,reconstructed,reference});
 }
 const P0=rows[0].positive_background;
 ck(P0[0]>0n&&P0[1]<100n*S,'positive background mass');
 ck(rows.every(r=>r.positive_background[0]<=P0[1]&&r.positive_background[1]>=-P0[1]),'positive kernel pair bound compatibility');
 return {schema:'ATD-12-background/v1',checks,scale:S,lag_denominator:32,prime_powers:pr.length,positive_background_trace_per_T:P0,rows,scope:'Independent exact interval evaluation of the shift-energy background and signed arithmetic defect; no zero list or finite RH verification.'};
}
function serializeBackground(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs');process.stdout.write(serializeBackground(backgroundMain(JSON.parse(fs.readFileSync(process.argv[2]||__dirname+'/../arith_tensor_dynamics_09/receipt.json','utf8')))));}
