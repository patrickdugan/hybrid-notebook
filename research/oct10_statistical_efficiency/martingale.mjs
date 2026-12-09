import {sum,ck,q,qa,qm,neg,sub,le,sqrtUp,ceilDyadic,num,combined,rng} from "../oct06_joint_precision/statistics.mjs";
import {multinomial} from "../oct08_functional_calibration/witness.mjs";
import {SCALE,HALF,action,edges,tree,integerAllocation,scoreVariance} from "./efficiency.mjs";
const D=BigInt(SCALE),UNIT=262144,PLAN=.043;
const tag=(k,t,h)=>t+"|"+action(k,t)+"|"+h;
function means(a,y){const b=a.out.get(y);return (b.p>1e-18?b.w/b.p:0)-(a.p>1e-18?a.w/a.p:0);}
export function controls(T,ns){
  const out={};let exact=0;
  for(const n of T.list){
    if(n.ks.length===1)continue;
    const N=sum(n.ks.map(k=>ns[k])),anchor=n.ks.slice().sort((a,b)=>ns[b]-ns[a]||a-b)[0],o={};
    for(const x of n.out){
      const delta=n.ks.map(k=>means(n.bySetting.get(k),x.y)),total=sum(delta),c={};let z=0;
      for(const [i,k] of n.ks.entries())if(k!==anchor){const h=Math.round(SCALE*(delta[i]-ns[k]*total/N));c[k]=h;z+=h;}
      c[anchor]=-z;
      ck(Object.values(c).every(Number.isSafeInteger)&&sum(Object.values(c))===0,"pointwise integer cancellation");exact++;o[x.y]=c;
    }
    out[n.id]=o;
  }
  return {out,exact};
}
export function score(D0,C){
  let witness=0;
  const settings=D0.settings.map((s,k)=>{
    const joint=s.joint.map(x=>{
      const z=Math.round(SCALE*x.score)-sum(edges(x.id).map(e=>C.out[tag(k,e.t,e.history)]?.[e.y]?.[k]||0));
      ck(Number.isSafeInteger(z),"integer corrected payoff");return {...x,scoreInt:z,score:z/SCALE};
    });
    const mean=sum(joint.map(x=>x.p*x.score)),variance=sum(joint.map(x=>x.p*(x.score-mean)**2)),range=Math.max(...joint.map(x=>x.score))-Math.min(...joint.map(x=>x.score));
    witness+=mean;return {joint,mean,variance,range};
  });
  ck(Math.abs(witness-D0.witness)<1e-9,"martingale expectation preserved");return {settings,witness};
}
function centers(S){return S.settings.map(s=>Math.round(s.mean*SCALE));}
function moment(S,c){
  return S.settings.map((s,k)=>{
    const a=s.joint.map(x=>(x.scoreInt-c[k])**2/SCALE**2);
    return {second:sum(s.joint.map((x,i)=>x.p*a[i])),squareRange:Math.max(...a)-Math.min(...a),range:s.range};
  });
}
function projected(m,ns){const V=sum(m.map((x,k)=>x.second/ns[k])),H=sum(m.map((x,k)=>x.squareRange**2/ns[k]**3)),b=Math.max(...m.map((x,k)=>x.range/ns[k]));return Math.sqrt(20*(V+Math.sqrt(5*H)))+20*b/3;}
export function design(T,pilot,f,cal){
  function at(k){const budget=k*UNIT,ns=integerAllocation(f,budget),C=controls(T,ns),S=score(pilot,C),c=centers(S),radius=projected(moment(S,c),ns);return {budget,ns,control:C,centers:c,radius};}
  let lo=2,hi=4;
  while(hi<=4096&&at(hi).radius+cal>PLAN)hi*=2;
  ck(hi<=4096,"budget cap");
  while(lo<hi){const m=(lo+hi)>>1;if(at(m).radius+cal<=PLAN)hi=m;else lo=m+1;}
  const p=at(lo);return p;
}
export function fullCounts(D0,ns,seed){
  const r=rng(seed);return D0.settings.map((s,k)=>{
    const c=multinomial(ns[k],s.joint.map(x=>x.p),r);
    return {setting:k,shots:ns[k],paths:Object.fromEntries(s.joint.map((x,i)=>[x.id,c[i]]))};
  });
}
export function fitTree(T,pilot,counts,pseudo=64){
  const n=new Map();
  for(const a of T.list)n.set(a.id,new Map(a.out.map(x=>[x.y,0])));
  for(const [k,s] of counts.entries()){
    ck(s.setting===k&&sum(Object.values(s.paths))===s.shots,"training counts");
    for(const [id,c] of Object.entries(s.paths))for(const e of edges(id)){
      const r=n.get(tag(k,e.t,e.history));r.set(e.y,r.get(e.y)+c);
    }
  }
  const condition=new Map();
  for(const a of T.list){
    const m=n.get(a.id),N=sum([...m.values()]);
    const prior=a.p>1e-18?a.out.map(x=>Math.max(0,x.q)):a.out.map(()=>1/a.out.length),pTotal=sum(prior);
    const p=new Map(a.out.map((x,i)=>[x.y,(m.get(x.y)+pseudo*prior[i]/pTotal)/(N+pseudo)]));condition.set(a.id,p);
  }
  let witness=0;
  const settings=pilot.settings.map((s,k)=>{
    const joint=s.joint.map(x=>{
      let p=1;for(const e of edges(x.id))p*=condition.get(tag(k,e.t,e.history)).get(e.y);
      return {...x,p};
    });
    ck(Math.abs(sum(joint.map(x=>x.p))-1)<1e-9,"pooled likelihood normalization");
    const mean=sum(joint.map(x=>x.p*x.score));witness+=mean;return {joint,mean};
  });
  return {settings,witness};
}
export function infer(D0,counts,c){
  let mean=q(0),V=q(0),H=q(0),b=q(0),draws=0,checks=0;
  for(const [k,s] of counts.entries()){
    const N=BigInt(s.shots),a=D0.settings[k].joint,center=BigInt(c[k]),z=a.map(x=>BigInt(x.scoreInt)),sq=z.map(x=>(x-center)**2n);
    const low=z.reduce((x,y)=>x<y?x:y),high=z.reduce((x,y)=>x>y?x:y),m=sq.reduce((x,y)=>x<y?x:y),M=sq.reduce((x,y)=>x>y?x:y);
    ck(s.setting===k&&Object.keys(s.paths).length===a.length&&a.every(x=>Number.isSafeInteger(s.paths[x.id])&&s.paths[x.id]>=0)&&sum(Object.values(s.paths))===s.shots,"count alphabet");checks++;
    mean=qa(mean,q(a.reduce((v,x,i)=>v+z[i]*BigInt(s.paths[x.id]),0n),D*N));
    V=qa(V,q(a.reduce((v,x,i)=>v+sq[i]*BigInt(s.paths[x.id]),0n),D*D*N*N));H=qa(H,q((M-m)**2n,D**4n*N**3n));
    const bi=q(high-low,D*N);if(le(b,bi))b=bi;draws+=s.shots;
  }
  const upper=qa(V,sqrtUp(qm(H,q(5)))),r=ceilDyadic(qa(sqrtUp(qm(upper,q(20))),qm(b,q(20,3)))),hi=ceilDyadic(mean),lo=neg(ceilDyadic(neg(mean)));
  return {draws,mean:num(hi),mean_interval:[num(lo),num(hi)],radius:num(r),mean_exact:mean.map(String),radius_exact:r.map(String),second_exact:V.map(String),checks};
}
function crossCombine(a,b){
  const read=x=>q(BigInt(x[0]),BigInt(x[1])),mean=qm(qa(read(a.mean_exact),read(b.mean_exact)),q(1,2)),radius=ceilDyadic(qm(qa(read(a.radius_exact),read(b.radius_exact)),q(1,2))),hi=ceilDyadic(mean),lo=neg(ceilDyadic(neg(mean)));
  return {draws:a.draws+b.draws,mean:num(hi),mean_interval:[num(lo),num(hi)],radius:num(radius),mean_exact:mean.map(String),radius_exact:radius.map(String)};
}
function evaluate(a,cal,oracle,center){
  const h=combined({radius:cal},a);return {...a,halfwidth:h,precision:h<=HALF,coverage:Math.abs(a.mean-oracle)<=a.radius,zero_excluded:Math.abs(a.mean-center)>h};
}
export function runSample(T,pilot,actual,P,cal,center,seed){
  // Two independent fresh folds, all shot allocations frozen. Train on
  // the opposite fold only. Both methods use the same raw observations.
  const n0=P.ns.map(n=>Math.floor(n/2)),n1=P.ns.map((n,k)=>n-n0[k]),A=fullCounts(actual,n0,seed),B=fullCounts(actual,n1,(seed^0x8f10000b)>>>0);
  const all=A.map((a,k)=>({setting:k,shots:a.shots+B[k].shots,paths:Object.fromEntries(Object.entries(a.paths).map(([id,n])=>[id,n+B[k].paths[id]]))}));
  const fixed=score(actual,P.control),f=evaluate(infer(fixed,all,P.centers),cal,actual.witness,center);
  const fitA=fitTree(T,pilot,A),fitB=fitTree(T,pilot,B);
  const CA=controls(tree(fitB),n0),CB=controls(tree(fitA),n1),SA=score(actual,CA),SB=score(actual,CB);
  const ca=centers(score(fitB,CA)),cb=centers(score(fitA,CB)),a=infer(SA,A,ca),b=infer(SB,B,cb),cross=evaluate(crossCombine(a,b),cal,actual.witness,center);
  const exactVariance=(S,ns)=>scoreVariance(S,ns)/sum(ns);
  const conditionalVariance=(exactVariance(SA,n0)+exactVariance(SB,n1))/4;
  return {fixed:f,cross,cross_folds:[a,b],cross_conditional_variance_proxy:conditionalVariance,fixed_oracle_variance:exactVariance(fixed,P.ns),cross_controls:[CA,CB],cross_centers:[ca,cb],likelihood_plugin:(fitA.witness+fitB.witness)/2,raw:[A,B]};
}
export function auditLog(){
  let n=1n,p=1n,f=1n;for(let i=1n;i<=30n;i++){p*=10n;f*=i;n=n*i+p;}
  // 24 fixed + 48 fold intervals, up to 4 stress fixed + 8 stress folds.
  // Each interval uses 1+2 tails exp(-10); <= .02 overall.
  ck(n>12600n*f,"log10 union");
}
auditLog();
