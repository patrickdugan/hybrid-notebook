import {q,qa,qm,neg,sub,le,sqrtUp,ceilDyadic,num,fromDouble,combined,ck,sum} from "../oct06_joint_precision/statistics.mjs";
import {dist,roots} from "../oct06_joint_precision/model.mjs";
import {tree} from "./efficiency.mjs";
import {fitTree,controls,score} from "./martingale.mjs";
const SCALE=4096,HALF=1408/15625/2;
const abs=a=>a[0]<0n?neg(a):a;
function alphabet(S){
  const m=new Map();
  function visit(i,p,w){if(i===4){for(let j=0;j<3;j++)m.set(p+j,Math.round(SCALE*w*(1-j)));return;}
    for(let j=0;j<S.stages[i].length;j++){const f=S.stages[i][j];if(f.g>=0)m.set(p+j+"L",0);visit(i+1,p+j,w*f.w);}}
  visit(0,"",S.sign);return m;
}
function actions(k,t){
  const [p,f,c,a,b,o]=Array.from({length:6},(_,i)=>k>>i&1);
  return [p,f,...(t>=1?[c]:[]),...(t>=2?[o,o?b:a]:[]),...(t>=3?[o?a:b]:[])].join("/");
}
function transitions(k,id){
  const out=[];let prefix="";
  for(let t=0;t<5;t++){const y=id[t]+(id[t+1]==="L"?"L":""),node=t+"|"+actions(k,t)+"|"+prefix;out.push([node,y]);if(y.endsWith("L"))break;prefix+=y;}
  return out;
}
export function auditFamily(L,parent,confirmation,R,raw){
  let checks=0,paths=0,pointwise=0,draws=0,fitReplays=0;
  const check=(v,m)=>{ck(v,m);checks++;},same=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m);
  const geo=L.geometry(L.ar),pilot=L.fitRat(parent.pilotRat,(n,d)=>n/d);
  for(const row of R.rows){
    const p=parent.rows.find(x=>x.root===row.root),cal=confirmation.rows.find(x=>x.root===row.root),a=raw.find(x=>x.root===row.root),P=row.plan;
    check(!!p&&!!cal&&!!a&&a.folds.length===2,"root identity");
    const A=Array.from({length:64},(_,k)=>alphabet(geo.settings(p.params,k))),nodes=new Map();
    for(let k=0;k<64;k++)for(const id of A[k].keys())for(const [n,y] of transitions(k,id)){
      if(!nodes.has(n))nodes.set(n,new Map());const g=nodes.get(n);
      if(!g.has(y))g.set(y,new Set());g.get(y).add(k);
    }
    function auditControl(C){
      let exact=0;
      for(const [id,g] of nodes){
        const ks=[...new Set([...g.values()].flatMap(s=>[...s]))].sort((a,b)=>a-b);
        if(ks.length===1){check(!Object.hasOwn(C.out,id),"unique node control absent");continue;}
        const c=C.out[id];check(!!c&&Object.keys(c).length===g.size,"shared node control");
        for(const [y,G] of g){
          same([...G].sort((a,b)=>a-b),ks,"shared transition support");
          const v=c[y];check(!!v&&Object.keys(v).length===ks.length&&ks.every(k=>Number.isSafeInteger(v[k]))&&sum(ks.map(k=>v[k]))===0,"pointwise cancellation");exact++;pointwise++;
        }
      }
      check(Object.keys(C.out).length=== [...nodes.values()].filter(g=>[...new Set([...g.values()].flatMap(s=>[...s]))].length>1).length&&exact===C.exact,"control totals");
    }
    auditControl(P.control);for(const c of a.cross_controls)auditControl(c);
    const [f0,f1]=a.folds,ns=P.ns;
    check(ns.length===64&&sum(ns)===P.budget&&ns.every(x=>Number.isSafeInteger(x)&&x>=8192),"allocation");
    for(const [i,f] of a.folds.entries())for(const [k,s] of f.entries()){
      check(s.setting===k&&s.shots===(i===0?Math.floor(ns[k]/2):Math.ceil(ns[k]/2))&&Object.keys(s.paths).length===A[k].size&&[...A[k].keys()].every(id=>Number.isSafeInteger(s.paths[id])&&s.paths[id]>=0)&&sum(Object.values(s.paths))===s.shots,"full fold path count");paths+=A[k].size;
    }
    const B=dist(roots(L).find(x=>x.seed===row.root),pilot),T=tree(B);
    same(controls(T,ns),P.control,"pilot control replay");
    const fits=[fitTree(T,B,f0),fitTree(T,B,f1)],C0=controls(tree(fits[1]),f0.map(x=>x.shots)),C1=controls(tree(fits[0]),f1.map(x=>x.shots));
    same([C0,C1],a.cross_controls,"opposite-fold training replay");same([score(fits[1],C0).settings.map(s=>Math.round(s.mean*SCALE)),score(fits[0],C1).settings.map(s=>Math.round(s.mean*SCALE))],a.cross_centers,"cross centers replay");fitReplays+=2;
    check(Math.abs((fits[0].witness+fits[1].witness)/2-row.sample.likelihood_plugin)<1e-12,"pooled likelihood");
    function infer(counts,C,c,ref){
      let mean=q(0),V=q(0),H=q(0),b=q(0),nAll=0;
      for(const [k,s] of counts.entries()){
        let low=null,high=null,minSq=null,maxSq=null,m=0n,v=0n;
        for(const [id,w] of A[k]){
          const z=BigInt(w-sum(transitions(k,id).map(([n,y])=>C.out[n]?.[y]?.[k]||0))),sq=(z-BigInt(c[k]))**2n,count=BigInt(s.paths[id]);
          low=low===null||z<low?z:low;high=high===null||z>high?z:high;minSq=minSq===null||sq<minSq?sq:minSq;maxSq=maxSq===null||sq>maxSq?sq:maxSq;
          m+=z*count;v+=sq*count;
        }
        const N=BigInt(s.shots),D=BigInt(SCALE);
        mean=qa(mean,q(m,D*N));V=qa(V,q(v,D*D*N*N));H=qa(H,q((maxSq-minSq)**2n,D**4n*N**3n));const bi=q(high-low,D*N);if(le(b,bi))b=bi;nAll+=s.shots;
      }
      const U=qa(V,sqrtUp(qm(H,q(5)))),r=ceilDyadic(qa(sqrtUp(qm(U,q(20))),qm(b,q(20,3)))),hi=ceilDyadic(mean),lo=neg(ceilDyadic(neg(mean)));
      same(mean.map(String),ref.mean_exact,"rational mean");same(V.map(String),ref.second_exact,"rational second moment");same(r.map(String),ref.radius_exact,"rational radius");
      check(ref.draws===nAll&&ref.mean===num(hi)&&ref.radius===num(r)&&ref.mean_interval[0]===num(lo)&&ref.mean_interval[1]===num(hi),"inference receipt");return {mean,r};
    }
    const all=f0.map((x,k)=>({setting:k,shots:x.shots+f1[k].shots,paths:Object.fromEntries(Object.entries(x.paths).map(([id,n])=>[id,n+f1[k].paths[id]]))}));
    infer(all,P.control,P.centers,row.sample.fixed);
    const x=infer(f0,C0,a.cross_centers[0],row.sample.cross_folds[0]),y=infer(f1,C1,a.cross_centers[1],row.sample.cross_folds[1]);
    const m=qm(qa(x.mean,y.mean),q(1,2)),r=ceilDyadic(qm(qa(x.r,y.r),q(1,2))),hi=ceilDyadic(m),lo=neg(ceilDyadic(neg(m))),cross=row.sample.cross;
    same(m.map(String),cross.mean_exact,"cross mean");same(r.map(String),cross.radius_exact,"cross radius");check(cross.mean===num(hi)&&cross.radius===num(r)&&cross.mean_interval[0]===num(lo)&&cross.mean_interval[1]===num(hi)&&cross.draws===P.budget,"cross interval");
    for(const s of [row.sample.fixed,cross]){
      const h=combined({radius:cal.calibration.radius},s);check(h===s.halfwidth&&s.precision===(h<=HALF)&&s.coverage===(Math.abs(s.mean-row.oracle)<=s.radius)&&s.zero_excluded===!le(abs(sub(fromDouble(s.mean),fromDouble(cal.center.value))),fromDouble(h)),"combined gate");
    }
    draws+=P.budget;
  }
  return {schema:"oct10-audit/v1",scenario:R.scenario,stress:R.rows[0].stress,checks,pointwise,paths,fitReplays,draws};
}
// Exact two-setting miniature: shared Bernoulli prefix and independent
// terminal conditional laws. Verify the influence projection by exact
// enumeration with rational probabilities, scores and allocation.
export function rationalMiniature(){
  let checks=0;const check=(v,m)=>{ck(v,m);checks++;},z=q(0),one=q(1),eq=(a,b)=>a[0]===b[0]&&a[1]===b[1],div=(a,b)=>q(a[0]*b[1],a[1]*b[0]),sq=a=>qm(a,a),s=a=>a.reduce(qa,z);
  const p=[q(1,3),q(2,3)],f=[q(2,5),q(3,5)],t=[[q(1,4),q(2,3)],[q(3,5),q(1,5)]],w=[q(2),q(-3)],mu=t.map((r,k)=>r.map(x=>qm(x,w[k]))),M=mu.map(r=>s(r.map((x,j)=>qm(x,p[j])))),G=p.map((_,j)=>qa(mu[0][j],mu[1][j])),g=s(G.map((x,j)=>qm(x,p[j])));
  const shared=s(G.map((x,j)=>qm(p[j],sq(sub(x,g)))));
  const terminal=s(t.flatMap((r,k)=>r.map((x,j)=>div(qm(p[j],qm(sq(w[k]),qm(x,sub(one,x)))),f[k]))));
  const expected=qa(shared,terminal);
  let actual=z;
  for(let k=0;k<2;k++){
    let mean=z,second=z;
    for(let j=0;j<2;j++)for(let y=0;y<2;y++){
      const pr=qm(p[j],y?t[k][j]:sub(one,t[k][j])),psi=qa(sub(G[j],g),div(sub(y?w[k]:z,mu[k][j]),f[k]));
      mean=qa(mean,qm(pr,psi));second=qa(second,qm(pr,sq(psi)));
    }
    check(eq(mean,z),"exact zero mean");actual=qa(actual,qm(f[k],second));
  }
  check(eq(actual,expected),"exact efficient variance decomposition");
  const gap=q(1,10),r=[q(1,4),q(3,4)],tilt=[q(-3,4),q(1,4)],mix=q(1,8),a=r.map((x,i)=>qm(x,qa(one,qm(mix,tilt[i])))),b=r.map((x,i)=>qm(x,sub(one,qm(mix,tilt[i]))));
  check(eq(s(a),one)&&eq(s(b),one),"exact alternative probability mass");
  const chi=s(a.map((x,i)=>div(sq(sub(x,b[i])),b[i]))),bound=div(qm(q(4),qm(sq(mix),s(r.map((x,i)=>qm(x,sq(tilt[i])))))),sub(one,qm(mix,q(3,4))));
  check(le(chi,bound),"exact chi-square domination");
  return {schema:"oct10-rational-miniature/v1",checks,shared:shared.map(String),terminal:terminal.map(String),efficient:expected.map(String),enumerated:actual.map(String),chi2:chi.map(String),chi2_bound:bound.map(String),scope:"Independent rational two-setting toy check; not exact physical fixture certification."};
}
