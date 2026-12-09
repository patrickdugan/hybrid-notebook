// Exact count arithmetic and finite-precision synthetic aggregate sampler.
export const N0=262144, unit=262144,target=1408/15625/2,planTarget=.043,floor=8192;
export const sum=a=>a.reduce((s,x)=>s+x,0),avg=a=>sum(a)/a.length;
export function ck(v,m){if(!v)throw Error(m);}
export function rng(seed){let x=seed>>>0;ck(x!==0,"seed");function word(){x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0;}return()=>((word()>>>5)*67108864+(word()>>>6))/9007199254740992;}
const abs=x=>x<0n?-x:x;
function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a;}
export function q(n,d=1n){n=BigInt(n);d=BigInt(d);if(d<0n){n=-n;d=-d;}ck(d>0n,"denominator");const g=gcd(n,d);return [n/g,d/g];}
export const qa=(a,b)=>q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),qm=(a,b)=>q(a[0]*b[0],a[1]*b[1]),neg=a=>[-a[0],a[1]],sub=(a,b)=>qa(a,neg(b)),le=(a,b)=>a[0]*b[1]<=b[0]*a[1];
function integerSqrt(n){ck(n>=0n,"sqrt domain");if(n<2n)return n;let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));while(true){const y=(x+n/x)>>1n;if(y>=x)return x;x=y;}}
const D=1n<<48n;
export function sqrtUp(a,d=D){ck(a[0]>=0n,"sqrt");const x=a[0]*d*d,y=a[1];let z=integerSqrt(x/y);if(z*z*y<x)z++;ck(z*z*y>=x&&(z===0n||(z-1n)*(z-1n)*y<x),"exact sqrt enclosure");return q(z,d);}
export function ceilDyadic(a){let n=a[0]*D;return q(n>=0n?(n+a[1]-1n)/a[1]:n/a[1],D);}
export const num=a=>Number(a[0]*D/a[1])/Number(D),encode=a=>a.map(String);
const dv=new DataView(new ArrayBuffer(8));
export function fromDouble(x){ck(Number.isFinite(x),"finite binary64");dv.setFloat64(0,x);const b=dv.getBigUint64(0),s=b>>63n?-1n:1n,e=Number((b>>52n)&2047n),m=(b&((1n<<52n)-1n))+(e?1n<<52n:0n),p=(e?e-1023:-1022)-52;return p>=0?q(s*m*(1n<<BigInt(p))):q(s*m,1n<<BigInt(-p));}
function expTaylor(x,k){let fac=1n,p=1n,n=1n;for(let j=1n;j<=BigInt(k);j++){fac*=j;p*=BigInt(x);n=n*j+p;}return q(n,fac);}
ck(le(q(2*3*185*40),expTaylor(12,20)),"calibration union <=.025");
ck(le(q(2*24*2*40),expTaylor(9,20)),"sampling log <=9");
export function radii(ns){
  const r=[];
  for(let g=0;g<11;g++)for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const a=j===0?(i===0?q(1,3*ns[g]):q(1,ns[g])):(i===0?q(4,ns[g]):q(12,ns[g]));
    r.push(num(sqrtUp(a,1n<<30n)));
  }
  for(let i=0;i<9;i++)r.push(num(sqrtUp(q(6,ns[11]),1n<<30n)));
  return r;
}
export function fitRatios(data,read,ns){
  const maps=[];
  for(let g=0;g<11;g++){
    const r=data.filter(x=>x.g===g),M=Array.from({length:4},()=>Array(4));ck(r.length===18,"cal probes");
    for(let j=0;j<4;j++){
      let tn=0,td=0;
      function obs(i,sign){const z=r.filter(x=>x.input===i&&x.sign===sign&&(j===0||x.measure===j));ck(z.length===(j===0?3:1),"probe grouping");return [sum(z.map(x=>j===0?x.counts[0]+x.counts[1]:x.counts[0]-x.counts[1])),ns[g]*z.length];}
      for(let i=1;i<4;i++){const [pn,pd]=obs(i,1),[mn,md]=obs(i,-1);ck(pd===md,"balanced probes");M[j][i]=[pn-mn,2*pd];tn+=pn+mn;td+=pd+md;}M[j][0]=[tn,td];
    }maps.push(M);
  }return {maps,read:read.map(r=>r.counts.map(c=>[c,ns[11]]))};
}
// Mode-centered binomial recurrence. Ideal omitted tail <=2 exp(-80).
function binomial(n,p,r){
  ck(Number.isSafeInteger(n)&&n>=0&&p>=0&&p<=1,"binomial args");if(!n||!p)return 0;if(p===1)return n;
  const m=Math.min(n,Math.floor((n+1)*p)),h=Math.ceil(Math.sqrt(40*n))+2,lo=Math.max(0,m-h),hi=Math.min(n,m+h),w=new Float64Array(hi-lo+1);w[m-lo]=1;
  let t=1,s=1;for(let k=m;k>lo;k--){t*=k/(n-k+1)*(1-p)/p;w[k-1-lo]=t;s+=t;}t=1;
  for(let k=m;k<hi;k++){t*=(n-k)/(k+1)*p/(1-p);w[k+1-lo]=t;s+=t;}ck(Number.isFinite(s)&&s>=1,"binomial normalization");
  let u=r()*s;for(let j=0;j<w.length;j++){u-=w[j];if(u<0)return lo+j;}return hi;
}
export function multinomial(n,prob,r){
  const p=prob.map(x=>Math.max(0,x)),total=sum(p);ck(prob.every(x=>x>=-1e-10)&&Math.abs(total-1)<1e-9,"multinomial probability");
  let left=n,mass=total;const out=[];
  for(let i=0;i<p.length-1;i++){const c=binomial(left,Math.min(1,Math.max(0,mass===0?0:p[i]/mass)),r);out.push(c);left-=c;mass-=p[i];}out.push(left);
  ck(out.every(x=>Number.isSafeInteger(x)&&x>=0)&&sum(out)===n,"count conservation");return out;
}
export function samplerAudit(){
  const r=rng(0xc7600aa),rows=[];
  for(const [n,p] of [[10,.1],[32,.5],[100,.9],[1000000,.003],[1000000,.47]]){
    const k=2048,a=Array.from({length:k},()=>binomial(n,p,r)),mean=avg(a),v=n*p*(1-p),varHat=avg(a.map(x=>(x-n*p)**2));
    ck(Math.abs(mean-n*p)<=6*Math.sqrt(v/k)&&Math.abs(varHat-v)<=.22*v,"synthetic sampler moments");
    rows.push({n,p,repetitions:k,mean,variance_about_true_mean:varHat,expected_mean:n*p,expected_variance:v});
  }return rows;
}
export function sample(actual,ns,seed){
  const r=rng(seed),settings=[];
  for(let i=0;i<64;i++){
    const b=actual.settings[i].bins,n=ns[i],p=b.map(x=>x.p),k=p.length;
    const pairs=multinomial(n/2,p.flatMap(x=>p.map(y=>x*y)),r),counts=Array(k).fill(0);
    for(let j=0;j<k;j++)for(let l=0;l<k;l++){counts[j]+=pairs[j*k+l];counts[l]+=pairs[j*k+l];}
    settings.push({setting:i,shots:n,labels:b.map(({score,leak})=>({score,leak})),counts,pairs});
  }return settings;
}
export function sampleCertificate(settings){
  let mean=q(0),V=q(0),H=q(0),b=q(0),draws=0;
  for(const s of settings){
    const n=s.shots,k=s.labels.length,sc=s.labels.map(x=>2*x.score),R=Math.max(...sc)-Math.min(...sc),m=Array(k).fill(0);
    ck(n%2===0&&n>=floor&&sc.every(Number.isInteger)&&s.pairs.length===k*k&&sum(s.pairs)===n/2,"paired shape");
    ck(s.pairs.every(x=>Number.isSafeInteger(x)&&x>=0),"pair domain");
    let diff=0n;for(let i=0;i<k;i++)for(let j=0;j<k;j++){const c=s.pairs[i*k+j];m[i]+=c;m[j]+=c;diff+=BigInt(c)*BigInt((sc[i]-sc[j])**2);}
    ck(m.every((x,i)=>x===s.counts[i])&&sum(m)===n,"pair marginal");
    mean=qa(mean,q(sum(sc.map((x,i)=>x*m[i])),2*n));V=qa(V,q(diff,4n*BigInt(n)**2n));H=qa(H,q(BigInt(R)**4n,32n*BigInt(n)**3n));
    const b1=q(R,2*n);if(le(b,b1))b=b1;draws+=n;
  }
  const upper=qa(V,sqrtUp(qm(H,q(9,2)))),radius=ceilDyadic(qa(sqrtUp(qm(upper,q(18))),qm(b,q(6))));
  const meanHi=ceilDyadic(mean),meanLo=neg(ceilDyadic(neg(mean)));
  return {draws,mean:num(meanHi),mean_interval:[num(meanLo),num(meanHi)],variance_estimate:num(V),variance_upper:num(upper),radius:num(radius),radius_exact:encode(radius),mean_exact:encode(mean)};
}
export function combined(cert,sampling){const w=q(BigInt(sampling.radius_exact[0]),BigInt(sampling.radius_exact[1]));return num(ceilDyadic(qa(qa(fromDouble(cert.radius),w),sub(fromDouble(sampling.mean_interval[1]),fromDouble(sampling.mean_interval[0])))));}
