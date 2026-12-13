"use strict";
// TGB-MT03: exact rational cut bounds, rounding and three-port obstruction.
// Node >=18, no dependencies.
const min=(a,b)=>a<b?a:b;
const max=(a,b)=>a>b?a:b;
function assert(x,m){if(!x)throw Error(m)}
function gcd(a,b){while(b){[a,b]=[b,a%b]}return a}
function R(n,d=1n){n=BigInt(n);d=BigInt(d);assert(n>0n&&d>0n,"nonpositive ratio");const g=gcd(n,d);return [n/g,d/g]}
const mul=(a,b)=>R(a[0]*b[0],a[1]*b[1]);
const div=(a,b)=>R(a[0]*b[1],a[1]*b[0]);
const cmp=(a,b)=>a[0]*b[1]<b[0]*a[1]?-1:a[0]*b[1]>b[0]*a[1]?1:0;
const str=a=>a[1]===1n?String(a[0]):a[0]+"/"+a[1];
const prod=xs=>xs.reduce((p,x)=>p*x,1n);
const rprod=xs=>xs.reduce(mul,R(1));
function inst(intervals,dims,caps){
  const t=[...new Set(intervals.flat())].sort((a,b)=>a-b);
  const active=t.slice(1).map((v,j)=>intervals.map(([s,e])=>s<=t[j]&&v<=e));
  assert(dims.length===intervals.length&&caps.length===active.length,"shape");
  assert(intervals.every(([s,e])=>s<e),"interval");
  return {intervals,dims:dims.map(BigInt),caps:caps.map(BigInt),active,t};
}
// Exact upper bound on retained effective dimension: dual over cut subsets.
function cuts(I){
  let best=prod(I.dims),witness=0;
  for(let mask=0;mask<2**I.caps.length;mask++){
    let v=1n;const hit=I.dims.map(()=>false);
    for(let j=0;j<I.caps.length;j++)if(mask&(1<<j)){
      v*=I.caps[j];for(let i=0;i<hit.length;i++)hit[i]||=I.active[j][i];
    }
    for(let i=0;i<hit.length;i++)if(!hit[i])v*=I.dims[i];
    if(v<best){best=v;witness=mask}
  }
  return {best,witness};
}
// Fractional interval allocation in multiplicative rational coordinates.
// Sweep is accepted as a certificate only if it matches the independent dual.
function fractional(I){
  const x=I.dims.map(R0=>R(R0));
  for(let j=0;j<I.active.length;j++){
    const live=I.dims.map((_,i)=>i).filter(i=>I.active[j][i]).sort((a,b)=>I.intervals[b][1]-I.intervals[a][1]||b-a);
    let p=rprod(live.map(i=>x[i])),cap=R(I.caps[j]);
    for(const i of live){
      if(cmp(p,cap)<=0)break;
      const v=div(mul(x[i],cap),p),next=cmp(v,R(1))<0?R(1):v;
      p=mul(div(p,x[i]),next);x[i]=next;
    }
    assert(cmp(p,cap)<=0,"sweep overflow");
  }
  for(let j=0;j<I.active.length;j++)assert(cmp(rprod(x.filter((_,i)=>I.active[j][i])),R(I.caps[j]))<=0,"infeasible allocation");
  assert(x.every((v,i)=>cmp(v,R(1))>=0&&cmp(v,R(I.dims[i]))<=0),"allocation range");
  return x;
}
function profile(I){
  const u=cuts(I),x=fractional(I),D=prod(I.dims),round=prod(x.map(a=>a[0]/a[1]));
  assert(cmp(rprod(x),R(u.best))===0,"fractional dual gap");
  assert(round<=u.best&&round*(1n<<BigInt(x.length))>=u.best,"rounding bound");
  return {upper:str(R(u.best,D)),rounded_lower:str(R(round,D)),retained_upper:String(u.best),retained_rounded:String(round),allocation:x.map(str),dual_cut_indices:I.caps.map((_,j)=>j).filter(j=>u.witness&(1<<j))};
}
function two(I){
  assert(I.dims.length===2,"two ports");
  let [a,b]=I.dims,shared=a*b;
  for(let j=0;j<I.active.length;j++){
    const [x,y]=I.active[j],c=I.caps[j];
    if(x&&y)shared=min(shared,c);
    else if(x)a=min(a,c);
    else if(y)b=min(b,c);
  }
  return min(a*b,shared);
}
function fill(d,b,R0){
  return Array.from({length:Number(b)},(_,i)=>min(d,max(0n,R0-BigInt(i)*d)));
}
function triangle(a,b,c,U,W){
  [a,b,c,U,W]=[a,b,c,U,W].map(BigInt);
  U=min(U,a*b);W=min(W,b*c);
  const p=U/a,q=W/c,r=U%a,s=W%c;
  // Dot product of the two fill vectors without allocating b entries.
  const M=min(p,q)*a*c+(p<q?r*c:p>q?a*s:r*s);
  return {M};
}
function vectors(d,b,cap){
  const out=[];
  function rec(x,left){if(x.length===b){out.push(x);return}for(let k=0;k<=Math.min(d,left);k++)rec([...x,k],left-k)}
  rec([],cap);return out;
}
function bruteTriangle(a,b,c,U,W){
  let best=0;
  const us=vectors(a,b,U),vs=vectors(c,b,W);
  for(const u of us)for(const v of vs)best=Math.max(best,u.reduce((s,x,i)=>s+x*v[i],0));
  return BigInt(best);
}
// Verify translated diagonal instruments exactly via integer coverage.
// All complete paths have amplitudes 1/sqrt(M); each input must occur M times.
function triangleConstruction(a,b,c,U,W){
  const {M}=triangle(a,b,c,U,W),mod=(x,n)=>(x%n+n)%n;
  const u=fill(BigInt(a),BigInt(b),BigInt(U)),v=fill(BigInt(c),BigInt(b),BigInt(W));
  assert(u.reduce((z,x,i)=>z+x*v[i],0n)===M,"closed form versus explicit fill");
  const uu=u.map(Number),vv=v.map(Number),hit=Array(a*b*c).fill(0n);
  let checks=0;
  for(let x=0;x<a;x++)for(let y=0;y<b;y++){
    let s=0n;
    for(let za=0;za<a;za++)for(let zb=0;zb<b;zb++){const l=mod(y-zb,b);if(mod(x-za,a)<uu[l])s+=v[l]}
    assert(s===M,"first Kraus completeness");checks++;
  }
  for(let l=0;l<b;l++)if(uu[l]&&vv[l])for(let z=0;z<c;z++){
    let count=0;for(let zc=0;zc<c;zc++)count+=Number(mod(z-zc,c)<vv[l]);
    assert(count===vv[l],"second Kraus completeness");checks++;
  }
  for(let za=0;za<a;za++)for(let zb=0;zb<b;zb++)for(let zc=0;zc<c;zc++){
    let count=0n;const ab=new Set(),bc=new Set(),mid=new Set();
    for(let x=0;x<a;x++)for(let y=0;y<b;y++)for(let z=0;z<c;z++){
      const l=mod(y-zb,b);
      if(mod(x-za,a)<uu[l]&&mod(z-zc,c)<vv[l]){
        hit[(x*b+y)*c+z]++;count++;ab.add(x*b+y);bc.add(y*c+z);mid.add(y);
      }
    }
    assert(count===M&&ab.size<=U&&bc.size<=W&&mid.size<=b,"branch support or width");checks++;
  }
  assert(hit.every(x=>x===M),"joint completeness");return checks+hit.length;
}
function rng(seed){let x=seed>>>0;return n=>{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x%n}}
function run(){
  const rnd=rng(20261214);let twoCases=0,triCases=0,constructChecks=0,randomCases=0,copyCases=0;
  for(const intervals of [[[0,2],[1,3]],[[0,3],[1,2]],[[0,1],[2,3]],[[0,2],[0,2]],[[0,2],[0,1]],[[0,2],[1,2]]]){
    const n=new Set(intervals.flat()).size-1;
    for(let a=2;a<=5;a++)for(let b=2;b<=5;b++)for(let mask=0;mask<4**n;mask++){
      const caps=Array.from({length:n},(_,j)=>1n<<BigInt(Math.floor(mask/4**j)%4)),I=inst(intervals,[a,b],caps);
      assert(two(I)===cuts(I).best,"two-port cut formula");twoCases++;
    }
  }
  for(let a=2;a<=3;a++)for(let b=2;b<=3;b++)for(let c=2;c<=3;c++)
    for(let U=1;U<=a*b;U++)for(let W=1;W<=b*c;W++){
      const z=triangle(a,b,c,U,W);
      assert(z.M===bruteTriangle(a,b,c,U,W),"triangle optimum mismatch");triCases++;
      constructChecks+=triangleConstruction(a,b,c,U,W);
    }
  for(let t=0;t<400;t++){
    const m=1+rnd(7),ints=[],dims=[];
    for(let i=0;i<m;i++){const a=rnd(8),b=a+1+rnd(8-a);ints.push([a,b]);dims.push(2+rnd(8))}
    const n=new Set(ints.flat()).size-1,caps=Array.from({length:n},()=>1n<<BigInt(rnd(8)));
    const I=inst(ints,dims,caps),u=cuts(I);profile(I);randomCases++;
    const N=1+rnd(8),power=BigInt(N),I2=inst(ints,dims.map(d=>BigInt(d)**power),caps.map(c=>c**power)),p2=profile(I2);
    assert(BigInt(p2.retained_upper)===u.best**power,"copy scaling");copyCases++;
  }
  const intervals=[[0,2],[1,4],[3,5]],copies=[];
  for(const n of [1,2,3,4,8,16]){
    const N=BigInt(n),d=3n**N,cap=4n**N,I=inst(intervals,[d,d,d],Array(5).fill(cap)),p=profile(I),z=triangle(d,d,d,cap,cap);
    const D=d**3n,U=BigInt(p.retained_upper),low=BigInt(p.retained_rounded);
    assert(low<=z.M&&z.M<=U,"triangle sandwich");
    assert(U===12n**N,"triangle upper exponent");
    copies.push({copies:n,...p,exact:str(R(z.M,D)),exact_over_upper:str(R(z.M,U)),rounded_over_upper:str(R(low,U))});
  }
  const single=profile(inst([[0,1],[0,1]],[3,3],[8]));
  assert(single.upper==="8/9"&&single.rounded_lower==="2/3","simultaneous qutrit example");
  const order17=profile(inst([[0,1]],[289],[128]));
  assert(order17.upper==="128/289","order-17 single port");
  const t=triangle(3,3,3,4,4);
  assert(t.M===10n,"strict multicut gap");
  const base=copies[0];assert(base.upper==="4/9"&&base.exact==="10/27"&&base.rounded_lower==="1/3","triangle fractions");
  // Finite high-fidelity mean volume bounds, integer log dimensions.
  // Compare the stated all-or-nothing limit with the exact chord for D=2^N.
  const mean=[];
  for(const n of [1,2,4,8,16]){
    const D=1n<<BigInt(n),f=R(3,4);
    const rate=R(3n*D-4n,4n*(D-1n)); // cost per available full width
    assert(cmp(rate,f)<0,"finite chord approaches from below");
    mean.push({copies:n,normalized_chord:str(rate)});
  }
  return {status:"PASS",two_port_cases:twoCases,triangle_optimum_cases:triCases,construction_checks:constructChecks,fractional_dual_cases:randomCases+copyCases,copy_scaling_cases:copyCases,triangle_copies:copies,simultaneous_qutrits:single,order17_width7:order17,mean_chord_examples:mean,qpu_seconds:0};
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
