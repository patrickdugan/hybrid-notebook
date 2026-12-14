// Node/V8. Exact finite combinatorial and rational regressions.
// Run node check.mjs. These do not evaluate a spectral functional.
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const B=BigInt,abs=x=>x<0n?-x:x,max=(a,b)=>a>b?a:b;
const fact=n=>{let a=1n;for(let i=2n;i<=BigInt(n);i++)a*=i;return a};
function* perms(a){if(a.length===0){yield [];return}
  for(let i=0;i<a.length;i++)for(const tail of perms(a.slice(0,i).concat(a.slice(i+1))))yield [a[i],...tail]}
function* words(q,n){if(n===0){yield [];return}
  for(let x=0;x<q;x++)for(const t of words(q,n-1))yield [x,...t]}
function type(y,q){const t=Array(q).fill(0);for(const a of y)t[a]++;return t}
let orbit=0, recoding=0, pigeonhole=0, revealCone=0, leftCone=0, radicals=0, idempotent=0, coefficients=0, shift=0;
// Verify equal fibres and type-class recoding, including tuple alphabet Q=4.
for(const [q,nmax] of [[2,6],[3,5],[4,4]]){
  for(let n=1;n<=nmax;n++){
    const ps=[...perms([...Array(n).keys()])], counts=new Map();
    let largest=0n;
    for(const y of words(q,n)){
      const t=type(y,q), key=t.join(","), stabilizer=t.reduce((p,z)=>p*fact(z),1n);
      const M=fact(n)/stabilizer;
      const fibres=new Map();
      for(const p of ps){const out=p.map(i=>y[i]).join(",");
        fibres.set(out,(fibres.get(out)||0n)+1n);recoding++}
      assert(BigInt(fibres.size)===M,"orbit size");
      for(const [out,c] of fibres){
        assert(c===stabilizer,"equal stabilizer fibres");
        assert(type(out.split(",").map(Number),q).join(",")===key,"type preserved");
      }
      counts.set(key,(counts.get(key)||0n)+1n);
      largest=max(largest,M);orbit++;
    }
    assert([...counts.values()].every(x=>x<=largest),"largest orbit");
    assert(BigInt(q)**BigInt(n)<=largest*BigInt(n+1)**BigInt(q),"type loss");
    pigeonhole++;
  }
}
// K'=A_lambda K_in, common coordinate denominator 2*T;
// test the cone that can contribute to a positive horizontal reveal at a=4.
const T=16n;
for(let W=4n;W<=12n;W++)for(let T0=2n;T0<=5n;T0++)for(let L=1n;L<=T;L++){
 const K=[[0n,0n],[-2n*T*W,0n],[7n*T*W,2n*L*W],[-W*T*(2n*T0+5n),-2n*L*W]];
 for(let s=-12n;s<=12n;s++)for(let r=-12n;r<=12n;r++){
  if(s===0n&&r===0n)continue;
  const h=K.reduce((a,p)=>max(a,p[0]*s+p[1]*r),0n);
  if(8n*T*s>h){assert(s>0n&&r<0n&&5n*T*s<2n*L*(-r),"horizontal reveal cone");revealCone++}
 }
}
// Minimal relocated controller contains the transformed K_com and up tip.
for(let B0=2n;B0<=8n;B0++)for(let L=1n;L<=T;L++){
 const W=B0**30n,T0=B0**12n,H=B0**210n,X=3n*B0**10n;
 const S=[[0n,0n],[-2n*T*W,0n],[-W*T*(2n*T0+5n),-2n*L*W],
          [T*(2n*X-5n*H),-2n*L*H]];
 for(const [x,y] of S){assert(x<=0n&&T*abs(y)<=L*(-x),"left cone");leftCone++}
 for(let s=0n;s<=8n;s++)for(let r=-8n;r<=8n;r++){
   if(T*s<L*abs(r))continue;
   assert(S.every(([x,y])=>x*s+y*r<=0n),"zero support");
   assert(3n*T*s+2n*L*r>=0n,"positive output projection");
   leftCone++;
 }
}
// Square-root estimates used for finite-lane upper bound and shared deficit.
// All fractions are kept as positive integer numerators/denominators.
for(let D=1n;D<=80n;D++)for(let L=1n;L<=D;L++){
 for(const v of [3n,5n]){ // actual length v/2
   // sqrt(v^2/4 + L^2/D^2) <= v/2 + L^2/(v D^2).
   const N=v*v*D*D+2n*L*L, den=2n*v*D*D;
   assert(N*N*4n*D*D >= (v*v*D*D+4n*L*L)*den*den,"sqrt bound");
   radicals++;
 }
 // 1/sqrt(1+lambda^2) >= 1-lambda^2/2.
 assert((2n*D*D-L*L)**2n*(D*D+L*L)<=4n*D**6n,"angular mass bound");
 // analogous 1/sqrt(1+(lambda/b)^2) bound, b=5/2.
 const E=25n*D*D, F=4n*L*L;
 assert((2n*E-F)**2n*(E+F)<=4n*E**3n,"reveal integral bound");
 radicals+=2;
}
// Frobenius formal-series countermodel: truncated coefficient calculation
// for z^(p-1) at exponent p-1, p^d-scaled, plus idempotent identity.
for(const p of [2,3,5,7,11,13]){
 const reduce=e=>e===0?0:1+(e-1)%(p-1);
 assert(reduce(p)===1&&reduce(2*(p-1))===p-1,"z^p=z and eta^2=eta");idempotent++;
 for(let d=0;d<=3;d++){
  const unit=p**d,target=(p-1)*unit,powers=[];
  for(let j=0;j<=d;j++)powers.push(p**j);
  let dp=new Uint16Array(target+1);dp[0]=1;
  for(let i=0;i<p-1;i++){
   const next=new Uint16Array(target+1);
   for(let a=0;a<=target;a++)if(dp[a])for(const t of powers)if(a+t<=target)next[a+t]=(next[a+t]+dp[a])%p;
   dp=next;
  }
  assert(dp[target]===1,"nonzero spectrum coefficient");coefficients++;
 }
}
// Exact support dual equivalence for horizontal segments, one-sided case.
for(let a=1n;a<=64n;a++)for(let s=-16n;s<=16n;s++){
 const h=max(0n,a*s);
 assert(h>=a*s,"positive reach support");
 if(h<=3n)assert(a*s<=3n,"shift bound");
 if(s>0n)assert(h===a*s,"sharp shift direction");
 shift++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact combinatorial/integer/rational",
 orbit,recoding,pigeonhole,revealCone,leftCone,radicals,idempotent,coefficients,shift,
 total:orbit+recoding+pigeonhole+revealCone+leftCone+radicals+idempotent+coefficients+shift}));
