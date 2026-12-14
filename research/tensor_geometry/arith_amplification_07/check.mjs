// ARITH-AMPLIFICATION-07: exact finite regression tests.
// Node/V8, no dependencies. Does not evaluate H/J or the pressure limits.
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
let average=0, shifts=0, trim=0, intervalGrowth=0, clipping=0, weighted=0, fibres=0, exponent=0;
function cells(mask,N,scale=1,shift=0){
 const out=[];
 for(let i=0;i<N;i++)if(mask&(1<<i))out.push([i*scale+shift,(i+1)*scale+shift]);
 return out;
}
function measure(xs){
 if(!xs.length)return 0;
 const z=xs.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 let [a,b]=z[0],sum=0;
 for(let i=1;i<z.length;i++){
  const [c,d]=z[i];
  if(c>b){sum+=b-a;a=c;b=d}else b=Math.max(b,d);
 }
 return sum+b-a;
}
function growth(mask,N,num,den=1){
 const a=cells(mask,N,den),b=cells(mask,N,den,num);
 return measure(a.concat(b))-measure(a);
}
const N=10;
for(let mask=1;mask<1<<N;mask++){
 const b=measure(cells(mask,N)),g=Array.from({length:b+1},(_,t)=>growth(mask,N,t));
 let doubledIntegral=0;
 for(let h=1;h<=b;h++){
  // Integer endpoints imply piecewise-linear overlap between integer shifts.
  doubledIntegral+=g[h-1]+g[h];
  assert(doubledIntegral>=h*h,"averaged translation loss");average++;
  // Find an exact rational shift achieving target kappa=h/2, t<=h.
  let j=1;while(j<=h&&2*g[j]<h)j++;
  assert(j<=h,"exists shift");
  const den=2*(g[j]-g[j-1]),num=(j-1)*den+h-2*g[j-1];
  assert(den>0&&num>0&&num<=h*den,"shift bound");
  assert(2*growth(mask,N,num,den)===h*den,"exact shift target");
  shifts++;
 }
}
// Core subset E of L, loss delta=|L|-|E|. Check two-shift comparison.
const M=8;
for(let L=1;L<1<<M;L++)for(let E=L;E;E=(E-1)&L){
 const delta=measure(cells(L,M))-measure(cells(E,M));
 for(const [num,den] of [[1,3],[2,3],[1,1],[5,2],[7,3]]){
  assert(growth(L,M,num,den)<=growth(E,M,num,den)+delta*den,"trim comparison");
  trim++;
 }
}
for(let b=1;b<=20;b++)for(let d=1;d<=12;d++)for(let t=0;t<=3*b*d;t++){
 const z=measure([[0,b*d],[t,t+b*d]])-b*d;
 assert(z===Math.min(t,b*d),"interval growth");
 intervalGrowth++;
}
// G=3/4, all l, lmax, s_i, s, v_i use units 1/4.
// vhat=min(v_i,G*lmax/s_i). Check strict preservation of original premise.
for(let L=1;L<=12;L++)for(let l=1;l<=L;l++)
for(let f=1;f<=12;f++)for(let v=1;v<=12;v++)for(let s=1;s<=24;s++){
 if(l*s<=4*f||v*s<=12)continue;
 // vhat*s_actual = min(v*s/16,3*L*s/(16*f)).
 assert(3*L*s>12*f,"clipped reach");clipping++;
}
// Support increment convexity at w=min(tau*v,tau*G*lmax/s_i).
// Use integer support values, and generic rational shrink fraction k/K.
for(let K=1n;K<=20n;K++)for(let k=0n;k<=K;k++)
for(let v=1n;v<=12n;v++)for(let h=0n;h<=16n;h++){
 const pos=x=>x>0n?x:0n;
 assert(pos(k*v-K*h)<=k*pos(v-h),"convex support increment");
 if(pos(k*v-K*h)>0n)assert(h<=2n*v,"exposure inclusion");
 weighted++;
}
// Residue fibre indexing for arbitrary nonempty finite exact alphabets.
for(const q of [2,3,5,7])for(let mask=1;mask<1<<11;mask++){
 const counts=Array(q).fill(0),pairs=new Set();let A=0;
 for(let i=0;i<11;i++)if(mask&(1<<i)){
  const r=i%q,k=counts[r]++;
  pairs.add(r+","+k);A++;
 }
 const D=Math.max(...counts);
 assert(pairs.size===A&&A<=q*D,"residue conditional code");
 if(D===1)assert(A<=q,"injective residue");
 fibres++;
}
// Source xi<10^-6. Strong squeeze lambda=m^-3/5 gives
// 1+13xi-2*(3/5)<0. Threshold eps>13xi/2.
// Test entire rational grid xi=t/10^10 in that range.
const den=10000000000n;
for(let t=1n;t<10000n;t++){
 assert(5n*(den+13n*t)<6n*den,"strong squeeze exponent");
 exponent++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact small-integer and BigInt rational",
 average,shifts,trim,intervalGrowth,clipping,weighted,fibres,exponent,
 total:average+shifts+trim+intervalGrowth+clipping+weighted+fibres+exponent}));
