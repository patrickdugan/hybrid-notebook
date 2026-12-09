import {q,qa,qm,neg,sub,le,sqrtUp,ceilDyadic,num,fromDouble,ck,sum,radii} from "../oct06_joint_precision/statistics.mjs";
export const G=1n<<30n,DEN=18n*G,N0=262144,FLOOR=8192;
export const probes=[...Array.from({length:11},(_,g)=>[1,2,3].flatMap(input=>[-1,1].flatMap(sign=>[1,2,3].map(measure=>({g,input,sign,measure}))))).flat(),...Array.from({length:3},(_,j)=>({g:11,input:j}))];
ck(probes.length===201,"probe count");
// Exact exp lower bounds; calibration pilot log12, functional log9,
// witness log10, diagnostics log14. Union budget < .05.
function expLower(x){let a=1n,f=1n,p=1n;for(let i=1n;i<=30n;i++){f*=i;p*=BigInt(x);a=a*i+p;}return q(a,f);}
ck(le(q(2*555*80),expLower(12)),"pilot alpha <=.0125");
ck(le(q(2*24*80),expLower(9)),"functional alpha <=.0125");
ck(le(q(2*48*2*50),expLower(10)),"witness alpha <=.02");
ck(le(q(2*256*200),expLower(14)),"diagnostic alpha <=.005");
const abs=x=>x[0]<0n?neg(x):x,maxq=(a,b)=>le(a,b)?b:a;
export const flatten=ratios=>[...ratios.maps.flat(2),...ratios.read.flat()].map(([n,d])=>q(n,d));
export function gradient(cert,rad){
  const ints=cert.gradient_intervals.map(([lo,hi])=>Math.round((lo/2+hi/2)*Number(G)));
  ck(ints.length===185&&ints.every(Number.isSafeInteger),"fixed dyadic gradient");
  let error=q(0);
  for(let j=0;j<ints.length;j++){
    const x=q(ints[j],G),[lo,hi]=cert.gradient_intervals[j].map(fromDouble);
    error=qa(error,qm(maxq(abs(sub(x,lo)),abs(sub(x,hi))),fromDouble(rad[j])));
  }
  const remainder=ceilDyadic(qa(qa(error,fromDouble(cert.quadratic)),qa(fromDouble(cert.degree_ge_3),fromDouble(cert.center_rounding))));
  return {ints,rounding:num(ceilDyadic(error)),remainder:num(remainder),remainder_exact:remainder.map(String)};
}
export function scores(ints){
  const out=probes.map(p=>{
    if(p.g===11)return [0,1,2].map(j=>18*ints[176+p.input*3+j]);
    const g=p.g*16,i=p.input,j=p.measure,s=p.sign;
    const a=ints[g]+3*s*ints[g+i],b=3*ints[g+4*j]+9*s*ints[g+4*j+i];
    return [a+b,a-b,0];
  });
  ck(out.every(r=>r.every(Number.isSafeInteger)),"integer probe score");return out;
}
export function dotGrad(ints,ratios){
  const x=flatten(ratios);return ints.reduce((s,v,i)=>qa(s,qm(q(v,G),x[i])),q(0));
}
export function functionalMean(score,counts,ns){
  return score.reduce((s,row,i)=>qa(s,q(row.reduce((a,x,j)=>a+BigInt(x)*BigInt(counts[i][j]),0n),DEN*BigInt(ns[i]))),q(0));
}
export function directRadius(score,ns){
  const a=score.reduce((s,row,i)=>{const w=BigInt(Math.max(...row)-Math.min(...row));return qa(s,q(w*w,DEN*DEN*BigInt(ns[i])));},q(0));
  return sqrtUp(qm(q(9,2),a));
}
export function projectedRadius(score,ns){
  return Math.sqrt(4.5*sum(score.map((row,i)=>((Math.max(...row)-Math.min(...row))/Number(DEN))**2/ns[i])));
}
// Equal-weight probe means, retaining the identical linear PTM estimator
// despite unequal per-probe n. All n are powers of two; common denominator
// divides 18*max n, allowing the existing exact Choi audit.
export function ratiosFrom(counts,ns){
  const maps=Array.from({length:11},()=>Array.from({length:4},()=>Array.from({length:4},()=>q(0)))),read=[];
  for(const [k,p] of probes.entries()){
    const c=counts[k],n=ns[k];ck(c.length===3&&c.every(x=>Number.isSafeInteger(x)&&x>=0)&&sum(c)===n,"probe counts");
    if(p.g===11){read.push(c.map(x=>q(x,n)));continue;}
    const M=maps[p.g],a=q(c[0]+c[1],n),b=q(c[0]-c[1],n),i=p.input,j=p.measure,s=p.sign;
    M[0][0]=qa(M[0][0],qm(a,q(1,18)));M[0][i]=qa(M[0][i],qm(a,q(s,6)));
    M[j][0]=qa(M[j][0],qm(b,q(1,6)));M[j][i]=qa(M[j][i],qm(b,q(s,2)));
  }
  return {maps:maps.map(M=>M.map(r=>r.map(x=>x.map(Number)))),read:read.map(r=>r.map(x=>x.map(Number)))};
}
export function rawCounts(archived,conditional){
  const a=[...archived.data,...conditional.counts.map(x=>({...x,g:x.g+4}))];
  return probes.map(p=>{
    const r=p.g===11?archived.read.find(x=>x.input===p.input):a.find(x=>x.g===p.g&&x.input===p.input&&x.sign===p.sign&&x.measure===p.measure);
    ck(!!r,"pilot probe");return r.counts;
  });
}
// Compare direct linear bound to a simultaneous coordinate box for the
// same confirmation sample, not a fresh nonlinear center certificate.
export function coordinateRadii(ns){
  const v=Array.from({length:185},()=>q(0));
  function push(j,w,n){v[j]=qa(v[j],q(w*w,324n*BigInt(n)));}
  for(const [k,p] of probes.entries()){
    const n=ns[k];if(p.g===11){for(let j=0;j<3;j++)push(176+3*p.input+j,18n,n);continue;}
    const g=p.g*16,i=p.input,j=p.measure;
    push(g,1n,n);push(g+i,3n,n);push(g+4*j,6n,n);push(g+4*j+i,18n,n);
  }return v.map(x=>sqrtUp(qm(q(6),x)));
}
export function coordinateLinear(ints,ns){
  const rad=coordinateRadii(ns);return ceilDyadic(rad.reduce((s,x,i)=>qa(s,qm(x,q(Math.abs(ints[i]),G))),q(0)));
}
export function correctedCenter(pilotPrediction,ints,pilotRat,score,counts,ns){
  const c=qa(fromDouble(pilotPrediction),sub(functionalMean(score,counts,ns),dotGrad(ints,pilotRat)));
  const hi=ceilDyadic(c),lo=neg(ceilDyadic(neg(c)));
  return {value:num(hi),interval:[num(lo),num(hi)],exact:c.map(String)};
}
export function exactCalRadius(gr,score,ns,center){
  const a=directRadius(score,ns),r=q(BigInt(gr.remainder_exact[0]),BigInt(gr.remainder_exact[1])),w=sub(fromDouble(center.interval[1]),fromDouble(center.interval[0]));
  return {linear:num(a),linear_exact:a.map(String),remainder:gr.remainder,radius:num(ceilDyadic(qa(qa(a,r),w)))};
}
export function checkPilot(L,ratios,truth,rad){
  const fit=L.fitRat(ratios,(n,d)=>n/d);
  return fit.maps.every((M,g)=>M.every((row,i)=>row.every((x,j)=>Math.abs(x-truth.maps[g][i][j])<=rad[16*g+4*i+j])))&&fit.read.every((row,i)=>row.every((x,j)=>Math.abs(x-truth.read[i][j])<=rad[176+3*i+j]));
}
