import {q,qa,qm,neg,le,sqrtUp,ceilDyadic,num,combined,ck,sum} from "../oct06_joint_precision/statistics.mjs";
const SCALE=4096;
function key(id,d){const i=id.indexOf("L");return i>=0&&i<=d?id.slice(0,i+1):id.slice(0,d);}
export function countAudit(L,receipt,raw){
  let checks=0,shots=0,paths=0,pairCells=0,cancellations=0,arms=0;
  function check(v,m){ck(v,m);checks++;}
  const geo=L.geometry(L.ar);
  function controls(h){
    check(h.length===64,"control length");
    for(let d=0;d<3;d++){
      const G=new Map();
      for(let k=0;k<64;k++){
        const [p,f,c,a,b,o]=Array.from({length:6},(_,i)=>k>>i&1),g=[p,f,...(d>=1?[c]:[]),...(d>=2?[o,o?b:a]:[])].join("/");
        if(!G.has(g))G.set(g,[]);G.get(g).push(k);
      }
      for(const g of G.values()){
        const keys=Object.keys(h[g[0]][d]).sort();
        for(const k of g)check(Object.keys(h[k][d]).sort().join("|")===keys.join("|"),"control keys");
        for(const y of keys){check(g.every(k=>Number.isSafeInteger(h[k][d][y]))&&sum(g.map(k=>h[k][d][y]))===0,"control sum");cancellations++;}
      }
    }
  }
  function alphabet(S){
    const m=new Map();
    function visit(i,p,w){
      if(i===4){for(let j=0;j<3;j++)m.set(p+j,Math.round(SCALE*w*(1-j)));return;}
      for(let j=0;j<S.stages[i].length;j++){
        const f=S.stages[i][j];if(f.g>=0)m.set(p+j+"L",0);visit(i+1,p+j,w*f.w);
      }
    }visit(0,"",S.sign);return m;
  }
  for(const row of receipt.rows)controls(row.control);
  for(const arm of raw){
    const row=receipt.rows.find(x=>x.root===arm.root);check(!!row&&row.split==="fresh","fresh root");
    for(const tag of ["tenth","planned"]){
      const A=arm[tag],ref=row.sampled[tag],h=A.control;controls(h);
      check(A.settings.length===64,"settings length");
      let mean=q(0),V=q(0),H=q(0),b=q(0),nAll=0;
      for(const [k,r] of A.settings.entries()){
        const n=r.shots,m=r.labels.length,score=r.labels,ids=alphabet(geo.settings(row.params,k));
        check(r.setting===k&&n%2===0&&n>=8192,"setting and shots");
        check(score.every((x,i)=>Number.isSafeInteger(x)&&(!i||x>score[i-1])),"score alphabet");
        check(r.counts.length===m&&r.pairs.length===m*m&&r.pairs.every(x=>Number.isSafeInteger(x)&&x>=0),"pair shape");
        check(sum(r.pairs)===n/2&&sum(r.counts)===n&&r.counts.every(x=>Number.isSafeInteger(x)&&x>=0),"pair count total");
        check(Object.keys(r.paths).length===ids.size,"full path alphabet");
        const fromPaths=Array(m).fill(0),marg=Array(m).fill(0),idx=new Map(score.map((x,i)=>[x,i]));let diff=0n;
        for(const [id,w] of ids){
          const c=r.paths[id];check(Number.isSafeInteger(c)&&c>=0,"path count");
          const s=w-sum(h[k].map((t,d)=>t[key(id,d+1)])),j=idx.get(s);check(j!==undefined,"reconstructed adjusted score");fromPaths[j]+=c;paths++;
        }
        check(fromPaths.every((x,i)=>x===r.counts[i]),"path marginals");
        for(let i=0;i<m;i++)for(let j=0;j<m;j++){const c=r.pairs[i*m+j];marg[i]+=c;marg[j]+=c;diff+=BigInt(c)*BigInt(score[i]-score[j])**2n;pairCells++;}
        check(marg.every((x,i)=>x===r.counts[i]),"ordered pair marginals");
        const N=BigInt(n),D=BigInt(SCALE),rr=BigInt(score.at(-1)-score[0]);
        mean=qa(mean,q(score.reduce((a,x,i)=>a+BigInt(x)*BigInt(marg[i]),0n),D*N));V=qa(V,q(diff,D*D*N*N));H=qa(H,q(rr**4n,2n*D**4n*N**3n));const bi=q(rr,D*N);if(le(b,bi))b=bi;nAll+=n;
      }
      const U=qa(V,sqrtUp(qm(H,q(5)))),rad=ceilDyadic(qa(sqrtUp(qm(U,q(20))),qm(b,q(20,3)))),hi=ceilDyadic(mean),lo=neg(ceilDyadic(neg(mean)));
      check(JSON.stringify(mean.map(String))===JSON.stringify(ref.mean_exact)&&JSON.stringify(rad.map(String))===JSON.stringify(ref.radius_exact),"exact sampling fractions");
      check(nAll===ref.draws&&ref.mean===num(hi)&&ref.radius===num(rad)&&ref.mean_interval[0]===num(lo)&&ref.mean_interval[1]===num(hi),"reported sampling");
      const half=combined({radius:row.calibration_radius},ref);
      check(half===ref.halfwidth&&ref.precision_pass===(half<=1408/15625/2)&&ref.coverage===(Math.abs(ref.mean-row.expected_original)<=ref.radius),"precision and coverage");
      shots+=nAll;arms++;
    }
  }
  check(arms===8&&shots===receipt.summary.tenth_represented+receipt.summary.planned_represented,"family totals");
  return {schema:"oct07-count-audit/v1",scenario:receipt.scenario,checks,shots,paths,pair_cells:pairCells,pointwise_cancellations:cancellations,arms};
}
