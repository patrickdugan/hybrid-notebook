// ARITH-AMPLIFICATION-09. Exact component regressions.
// Run node check.mjs. No numerical H/J evaluation or universal tag test in software.
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const B=BigInt,mod=(x,n)=>(x%n+n)%n,abs=x=>x<0n?-x:x;
const rep=(x,Q)=>{const r=mod(x,Q);return 2n*r>=Q?r-Q:r};
const max=(...xs)=>xs.reduce((a,b)=>a>b?a:b);
const min=(...xs)=>xs.reduce((a,b)=>a<b?a:b);
const pos=x=>x>0n?x:0n;
let translation=0,factorFibres=0,precision=0,smallCarry=0,tailTarget=0,projection=0,fan=0,gap=0,aperture=0,lowHolding=0,ledger=0;
for(const q of [2n,3n,5n])for(let N=1;N<=3;N++){
 const Q=q**B(N),beta=N%2?-Q:Q;
 for(let w=-7n;w<=7n;w++)for(let z=-9n;z<=9n;z++)
 for(let a=0n;a<min(Q,9n);a++)for(let b=0n;b<min(Q,9n);b++){
  const u1=rep(a,Q),u2=rep(b,Q),u3=rep(w-u1-u2,Q);
  const C=(w-u1-u2-u3)/beta;
  assert(u1+u2+u3+beta*C===w,"initial carry");
  const v1=rep(u1+z,Q),C1=C+(z+u1-v1)/beta;
  assert(v1+u2+u3+beta*C1===w+z,"translated exact carry");
  assert(rep(v1-z,Q)===u1&&C1+(v1-z-u1)/beta===C,"inverse translation");
  translation++;
 }
 for(let z=-4n;z<=4n;z++){
  const seen=new Set();
  for(let a=0n;a<Q;a++)for(let b=0n;b<Q;b++)
   seen.add(rep(a+z,Q)+","+rep(b,Q));
  assert(B(seen.size)===Q*Q,"inactive-product fibre bijection");factorFibres++;
 }
}
for(const q of [2n,3n,5n])for(let N=2;N<=3;N++)
for(let L=1;L<N;L++){
 const Q=q**B(N),P=q**B(L),S=Q/P,beta=L%2?-P:P;
 for(const w of [-Q-3n,-P,-1n,0n,1n,P,Q+5n]){
  const seen=new Set();
  for(let a=0n;a<Q;a++)for(let b=0n;b<Q;b++){
   const U=[rep(a,Q),rep(b,Q),rep(w-a-b,Q)];
   const u=U.map(x=>rep(x,P)),v=U.map((x,i)=>rep((x-u[i])/beta,S));
   const lowSum=u.reduce((x,y)=>x+y,0n),highSum=v.reduce((x,y)=>x+y,0n);
   assert(mod(w-lowSum,P)===0n,"prefix condition");
   const carry=(w-lowSum)/beta;
   assert(mod(highSum-carry,S)===0n,"conditional high condition");
   assert(U.every((x,i)=>rep(u[i]+beta*v[i],Q)===x),"inverse precision split");
   seen.add(u.join(",")+"|"+v.join(","));
   precision++;
   const r=rep(w,P),c0=(r-lowSum)/beta;
   assert(abs(c0)<=2n,"bounded prefix carry");
   const high=rep((rep(w,Q)-r)/beta,S);
   assert(mod(high+c0-carry,S)===0n,"high target = high(w)+small carry");
   tailTarget++;
   if(abs(w)<=P){assert(abs(carry)<=2n,"height-bounded full carry");smallCarry++;}
  }
  assert(B(seen.size)===Q*Q,"bijection of all share tuples");factorFibres++;
 }
}
for(let den=4n;den<=160n;den+=4n)
for(let num=9n*den/4n;num<=11n*den/4n;num++){
 assert(den*den+num*num<9n*den*den,"bounded projection norm/density");
 const S=den,R=num,hs=[];
 for(const i of [-1n,1n])for(const j of [-1n,1n])
   hs.push(max(pos(-i*16n*S+2n*abs(R)),pos(-j*16n*R+2n*abs(S))));
 assert(hs.filter(x=>x<S).length<=1,"local repair of fan at D");
 for(let a=-3n;a<=3n;a++)for(let b=-3n;b<=3n;b++){
  const packets=[a,b,a-b,2n*b-a],sum=packets.reduce((x,y)=>x+y,0n);
  for(let k=0;k<packets.length;k++){
   assert(sum-packets.filter((_,i)=>i!==k).reduce((x,y)=>x+y,0n)===packets[k],"fan exact repair");fan++;
  }
 }
 for(const a of [1n,3n,7n]){
  assert(max(pos(3n*a*S-16n*R),pos(3n*a*S+16n*R))>=S,"gap split at D");gap++;
 }
 for(let m=2n;m<=16n;m++){
  const W=100n*m,T0=3n;
  const h=W*max(0n,S+R,-T0*S-R);
  assert(h>=20n*m*S,"projection contains residue point");lowHolding++;
 }
 projection++;
}
for(let b=225n;b<=275n;b++)for(let lam=1n;lam<=10n;lam++)
for(let z=19n;z<=31n;z++){
 const old=10n*b+lam*z;
 assert(1900n<=old&&old<=3100n,"transported aperture");aperture++;
}
for(let m=1n;m<=32n;m++)for(let A=1n;A<=8n;A++)
for(let v=0n;v<=10n;v++)for(let delta=1n;delta<=8n;delta++){
 const M=m+A,hPrefix=10n*M*delta,jPrefix=(m*(10n-v)+10n*A)*delta,copy=M*v*delta;
 assert(copy+jPrefix-hPrefix===A*v*delta,"exact prefix cancellation");
 for(let tH=0n;tH<=4n;tH++)for(let tJ=0n;tJ<=4n;tJ++)
  assert(copy+jPrefix+tJ-hPrefix-tH===A*v*delta-(tH-tJ),"tail-gap ledger");
 ledger++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact BigInt and finite-ring regressions",translation,factorFibres,precision,smallCarry,tailTarget,projection,fan,gap,aperture,lowHolding,ledger,total:translation+factorFibres+precision+smallCarry+tailTarget+projection+fan+gap+aperture+lowHolding+ledger}));
