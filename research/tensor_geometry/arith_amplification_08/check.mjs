// ARITH-AMPLIFICATION-08: exact component regressions.
// Run node check.mjs. No numerical evaluation of a spectral functional.
const B=BigInt, assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const pos=x=>x>0n?x:0n, abs=x=>x<0n?-x:x;
const max=(...a)=>a.reduce((x,y)=>x>y?x:y), min=(...a)=>a.reduce((x,y)=>x<y?x:y);
const mod=(x,n)=>(x%n+n)%n;
let truncation=0,injection=0,carry=0,split=0,fan=0,convolution=0,profile=0,exposure=0,density=0,aperture=0,ledger=0;
// Fixed representatives, signed generators, arbitrary corrections, exact carry.
for(const q of [2n,3n,5n])for(let m=1;m<=3;m++)for(let A=1;A<=2;A++)
for(let extra=1;extra<=3;extra++){
 const M=m+A,N=M+extra,Q=q**B(M),R=q**B(N),beta=j=>q**B(j)*(j%2?-1n:1n),seen=new Set();
 for(let y0=0n;y0<q**B(m);y0++)for(let y1=0n;y1<q**B(A);y1++){
  const Y0=y0+q**B(m)*(mod(y0,3n)-1n),Y1=y1+q**B(A)*(mod(y1,5n)-2n);
  const y=Y0+beta(m)*Y1,key=mod(y,Q).toString();
  assert(!seen.has(key),"injective exact output");seen.add(key);injection++;
  let sumz=0n,sumc=0n,prefix=0n,tail=0n;
  for(let j=m;j<N;j++){
   const o=mod(y0*17n+y1*29n+B(j)**3n,R+11n)-3n*q;
   const c=mod(y0*31n-y1*7n+B(j)*13n,2n*R+1n)-R;
   sumz+=beta(j)*o+c;sumc+=c;
   if(j<M)prefix+=beta(j)*o;
   else {tail+=beta(j)*o;assert(mod(beta(j)*o,Q)===0n,"inactive digit");}
  }
  const w=y-sumz,U1=mod(y0*5n+y1*13n+R/2n,R),U2=mod(y0*19n-y1*11n+R/3n,R);
  const U3=mod(w-U1-U2,R),difference=w-U1-U2-U3;
  assert(difference%beta(N)===0n,"integral carry");
  assert(U1+U2+U3+beta(N)*(difference/beta(N))===w,"exact sharing");carry++;
  const wprime=mod(U1+U2+U3+sumc,R);
  assert(wprime===mod(y-prefix-tail,R),"correction identity");
  assert(mod(wprime+prefix,Q)===mod(y,Q)&&mod(tail,Q)===0n,"prefix repair");truncation++;
 }
 assert(B(seen.size)===Q,"all residues occur");
}
// Exact momentum grids after shears fixing D. Old momenta scaled by 2*den.
for(let den=1n;den<=6n;den++)for(let ln=1n;ln<=den;ln++)
for(let s=-8n;s<=8n;s++)for(let r=-8n;r<=8n;r++){
 const S=2n*den*s,R=5n*den*s+2n*ln*r,f=pos(S);
 for(const a of [1n,3n,7n]){
  const h1=pos(3n*a*S-16n*R),h2=pos(3n*a*S+16n*R);
  assert(max(h1,h2)>=f,"gap coverage");
  assert(max(h1,min(f,h2))>=f&&max(h2,min(f,h1))>=f,"gap repair");split++;
 }
 const supports=[];
 for(const i of [-1n,1n])for(const j of [-1n,1n])
  supports.push(max(pos(-i*16n*S+2n*abs(R)),pos(-j*16n*R+2n*abs(S))));
 assert(supports.filter(h=>h<f).length<=1,"fan shallow packet");
 for(let i=0;i<supports.length;i++){
  assert(max(supports[i],min(f,...supports.filter((_,k)=>k!==i)))>=f,"fan repair");fan++;
 }
 for(const L0 of [1n,7n,100n]){
  const ha=L0*(2n*S-R),hb=L0*(-3n*S+R),h=max(0n,ha,hb);
  const F=min(pos(S),pos(2n*S-ha),pos(2n*S-hb));
  assert(max(h,F)>=f,"assembly coverage");
  for(const denv of [1n,2n,100n]){
   assert(max(denv*h,min(denv*F,f))>=f,"depth repair");profile++;
  }
 }
}
for(let x=-80n;x<=80n;x++)for(let y=-80n;y<=80n;y++){
 assert(pos(x)+pos(y)>=pos(x+y),"subadditivity");
 assert(pos(x+y)+pos(0n)===pos(x+y),"convolution equality");convolution++;
}
// Negative exposure, using z/8 and v/4.
for(let W=2n;W<=10n;W++)for(let T0=2n;T0<=6n;T0++)
for(let z=-128n;z<=64n;z++)for(const v of [1n,2n,4n]){
 const h=W*max(0n,8n+z,-8n*T0-z);
 if(h<2n*v){assert(z<0n,"negative exposure");assert(h<160n,"larger budget exposure");}
 exposure++;
}
for(let z=-400n;z<=0n;z++)for(let ln=1n;ln<=8n;ln++){
 assert(64n+z*z<=ln*ln+(z-20n)**2n,"density denominator");density++;
}
// [1.9,3.1] under z -> 2.5+z/m.
for(let m=6n;m<=512n;m++)for(let z=19n;z<=31n;z++){
 const num=25n*m+z;
 assert(19n*m<=num&&num<=31n*m,"selective aperture");aperture++;
}
for(let m=2n;m<=20n;m++)for(let L=2n;L<=24n;L++)
for(let A=1n;A<=min(L,4n);A++)for(let w=0n;w<=8n;w++){
 const n=3n,den=5n,Cnum=n*L*den*m*w,Cden=8n,eNum=A*w,eDen=800n;
 assert(eNum*Cden*n*100n*L*den*m===eDen*A*Cnum,"repeated-block ledger");ledger++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact BigInt and finite-ring regressions",
 truncation,injection,carry,split,fan,convolution,profile,exposure,density,aperture,ledger,
 total:truncation+injection+carry+split+fan+convolution+profile+exposure+density+aperture+ledger}));
