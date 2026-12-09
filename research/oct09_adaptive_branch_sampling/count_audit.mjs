import {q,qa,qm,neg,sub,le,sqrtUp,ceilDyadic,num,fromDouble,combined,ck,sum} from "../oct06_joint_precision/statistics.mjs";
import {diagnosticTests} from "../oct08_functional_calibration/diagnostics.mjs";
const SCALE=4096,MASS=64,DIAG=262144,MIN=8192;
const key=(id,d)=>{const i=id.indexOf("L");return i>=0&&i<=d?id.slice(0,i+1):id.slice(0,d);};
const cost=id=>{const i=id.indexOf("L");return i>=0?1+i:6;};
const prefixWork=(id,d)=>{const i=id.indexOf("L");return 1+(i>=0?Math.min(d,i):d);};
const abs=a=>a[0]<0n?neg(a):a;
const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function alphabet(S){
  const m=new Map();
  function visit(i,p,w){if(i===4){for(let j=0;j<3;j++)m.set(p+j,Math.round(SCALE*w*(1-j)));return;}
    for(let j=0;j<S.stages[i].length;j++){const f=S.stages[i][j];if(f.g>=0)m.set(p+j+"L",0);visit(i+1,p+j,w*f.w);}}
  visit(0,"",S.sign);return m;
}
function grouping(d){
  const m=new Map();
  for(let k=0;k<64;k++){
    const bits=Array.from({length:6},(_,i)=>k>>i&1),[p,f,c,a,b,o]=bits;
    const id=[p,f,...(d>=2?[c]:[]),...(d>=3?[o,o?b:a]:[])].join("/");
    if(!m.has(id))m.set(id,[]);m.get(id).push(k);
  }return [...m.values()];
}
function source(A,p,k,id,mode){return A[k].get(id)-(mode==="raw"?0:sum(p.control[k].map((x,d)=>x[key(id,d+1)])));}
export function auditFamily(L,parent,confirmation,D,R,raw,trial,stress=null,stressRaw=[],stressOnly=false){
  let checks=0,scoreChecks=0,pathEntries=0,preparations=0,operations=0,stressPreparations=0,stressOperations=0,suffixPreparations=0,suffixOperations=0;
  function check(v,m){ck(v,m);checks++;}const same=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m),geo=L.geometry(L.ar);
  function parentFor(root){return parent.rows.find(x=>x.root===root);}
  function letters(root){const p=parentFor(root);return Array.from({length:64},(_,k)=>alphabet(geo.settings(p.params,k)));}
  function controlAudit(A,p,a){
    const G=grouping(a.depth);
    check(a.depth>=1&&a.depth<=3&&a.policy.length===G.length,"group depth");
    for(const [i,g] of G.entries()){
      const P=a.policy[i],ys=[...new Set([...A[g[0]].keys()].map(id=>key(id,a.depth)))].sort();
      same(P.settings,g,"physical prefix group");same(Object.keys(P.byPrefix).sort(),ys,"prefix alphabet");
      for(const y of ys){
        const c=P.byPrefix[y],m=c.m,u=c.units;
        check(m.length===g.length&&m.every(Number.isSafeInteger)&&u.length===g.length&&u.every(x=>Number.isInteger(x)&&x>0&&MASS%x===0&&Number.isInteger(Math.log2(x)))&&sum(u)===MASS,"dyadic policy");
        if(!a.adaptive)check(u.every(x=>x===MASS/g.length),"uniform suffix");
        // The constant correction cancels exactly for *every* conditional
        // distribution, because sum pi M - sum m = M - M = 0.
        const M=BigInt(sum(m));check(u.reduce((s,x,j)=>s+BigInt(x)*M-BigInt(MASS)*BigInt(m[j]),0n)===0n,"exact offset cancellation");
        for(const [j,k] of g.entries()){
          same([...new Set([...A[k].keys()].map(id=>key(id,a.depth)))].sort(),ys,"shared alphabet");
          for(const id of A[k].keys())if(key(id,a.depth)===y){
            const v=source(A,p,k,id,a.mode),z=Number(M)+MASS/u[j]*(v-m[j]);
            check(Number.isSafeInteger(z)&&BigInt(u[j])*BigInt(z)===BigInt(u[j])*M+BigInt(MASS)*BigInt(v-m[j]),"exact weighted payoff");scoreChecks++;
          }
        }
      }
    }
    return G;
  }
  function diagAudit(arm,p,A,selected,ref){
    const indexed=[],ids=arm.map(x=>x.setting);same(ids,selected,"diagnostic settings");
    let work=0;
    for(const s of arm){
      const a=A[s.setting];check(s.shots===DIAG&&Object.keys(s.paths).length===a.size&&[...a.keys()].every(id=>Number.isSafeInteger(s.paths[id])&&s.paths[id]>=0)&&sum(Object.values(s.paths))===s.shots,"diagnostic paths");
      work+=sum(Object.entries(s.paths).map(([id,n])=>n*cost(id)));indexed[s.setting]=s;
    }
    same(diagnosticTests(indexed,p.diagnostic),ref.tests,"diagnostic test");check(ref.shots===arm.length*DIAG&&ref.work===work,"diagnostic cost");
  }
  for(const d of D.rows){
    const p=parentFor(d.root),A=letters(d.root);controlAudit(A,p,d.selected);
    check(d.selected.plan.ns.length===d.selected.policy.length&&sum(d.selected.plan.ns)===d.selected.plan.shots&&d.selected.plan.ns.every(x=>Number.isSafeInteger(x)&&x>=MIN),"frozen allocation");
    check(d.summary.length===12&&d.restart_pilot.length===6,"candidate grid");
  }
  function armAudit(arm,row,stressFlag){
    const d=D.rows.find(x=>x.root===arm.root),p=parentFor(arm.root),a=d.selected,A=letters(arm.root),G=grouping(a.depth),cal=confirmation.rows.find(x=>x.root===arm.root);
    check(row.stress===stressFlag&&arm.groups.length===G.length,"arm identity");let mean=q(0),V=q(0),H=q(0),b=q(0),work=0,Nall=0;
    for(const [i,s] of arm.groups.entries()){
      const g=G[i],P=a.policy[i],n=s.shots,expected=sum(g.map(k=>A[k].size)),seen=new Set();
      check(s.group===i&&n===a.plan.ns[i]&&s.paths.length===expected,"group shape");
      let low=null,high=null,minSq=null,maxSq=null,meanNum=0n,second=0n,count=0;
      for(const [k,id,z,c] of s.paths){
        const j=g.indexOf(k),tag=k+"/"+id;check(j>=0&&A[k].has(id)&&!seen.has(tag)&&Number.isSafeInteger(c)&&c>=0,"path identity and count");seen.add(tag);
        const h=P.byPrefix[key(id,a.depth)],v=source(A,p,k,id,a.mode),z0=sum(h.m)+MASS/h.units[j]*(v-h.m[j]);
        check(z===z0,"exact adaptive score");const zz=BigInt(z),sq=(zz-BigInt(a.centers[i]))**2n;
        low=low===null||zz<low?zz:low;high=high===null||zz>high?zz:high;minSq=minSq===null||sq<minSq?sq:minSq;maxSq=maxSq===null||sq>maxSq?sq:maxSq;
        meanNum+=zz*BigInt(c);second+=sq*BigInt(c);count+=c;work+=c*cost(id);pathEntries++;
      }
      check(count===n,"all shot counts");Nall+=n;const N=BigInt(n),S=BigInt(SCALE);
      mean=qa(mean,q(meanNum,S*N));V=qa(V,q(second,S*S*N*N));H=qa(H,q((maxSq-minSq)**2n,S**4n*N**3n));const bi=q(high-low,S*N);if(le(b,bi))b=bi;
    }
    const U=qa(V,sqrtUp(qm(H,q(5)))),radius=ceilDyadic(qa(sqrtUp(qm(U,q(20))),qm(b,q(20,3)))),hi=ceilDyadic(mean),lo=neg(ceilDyadic(neg(mean))),c=row.certificate;
    same(mean.map(String),c.mean_exact,"mean exact");same(V.map(String),c.second_moment_exact,"second moment exact");same(radius.map(String),c.radius_exact,"radius exact");
    check(c.mean===num(hi)&&c.radius===num(radius)&&c.mean_interval[0]===num(lo)&&c.mean_interval[1]===num(hi)&&c.draws===Nall&&c.work===work,"reported inference");
    const h=combined({radius:cal.calibration.radius},c);check(h===c.halfwidth&&c.precision_pass===(h<=1408/15625/2)&&c.zero_excluded===!le(abs(sub(fromDouble(c.mean),fromDouble(cal.center.value))),fromDouble(h)),"combined gate");
    diagAudit(arm.diagnostic,p,A,d.diagnostic_settings,row.diagnostic);
    check(row.represented_preparations===Nall+row.diagnostic.shots&&row.operation_units===work+row.diagnostic.work,"arm ledger");
    if(stressFlag){
      stressPreparations+=row.represented_preparations;stressOperations+=row.operation_units;
      const [u,v]=arm.suffix_counts,pair=p.diagnostic.pair,f=id=>id[0]==="1"&&!id.startsWith("1L");
      check(u.setting===pair.a&&v.setting===pair.b,"suffix pair");
      for(const x of [u,v]){const a=A[x.setting];check(x.shots===DIAG&&Object.keys(x.paths).length===a.size&&[...a.keys()].every(id=>Number.isSafeInteger(x.paths[id])&&x.paths[id]>=0)&&sum(Object.values(x.paths))===x.shots,"suffix counts");suffixOperations+=sum(Object.entries(x.paths).map(([id,n])=>n*cost(id)));}
      const pa=q(sum(Object.entries(u.paths).filter(([id])=>f(id)).map(([,n])=>n)),DIAG),pb=q(sum(Object.entries(v.paths).filter(([id])=>f(id)).map(([,n])=>n)),DIAG),r=qa(sqrtUp(q(7,DIAG)),sqrtUp(q(7,DIAG)));
      same([num(pa),num(pb)],row.suffix.observed,"suffix probabilities");check(row.suffix.radius===num(r)&&row.suffix.excluded===!le(abs(sub(pa,pb)),r)&&row.suffix.shots===2*DIAG,"suffix test");suffixPreparations+=2*DIAG;
    }else{preparations+=row.represented_preparations;operations+=row.operation_units;}
  }
  for(const a of raw)armAudit(a,R.rows.find(x=>x.root===a.root),false);
  if(stress)for(const a of stressRaw)armAudit(a,stress.rows.find(x=>x.root===a.root),true);
  check((stressOnly?raw.length===0&&!!stress:raw.length===8)&&(!stress||stressRaw.length===4),"arm totals");
  // Independent restart receipt audit. Charge all prefix trials, including
  // the full prefix-frequency experiment and each rejected prefix.
  let restart=trial?{aborted:trial.aborted}:null;
  if(trial&&!trial.aborted){
    const p=parentFor(trial.root),A=letters(trial.root),G=grouping(trial.depth),m=trial.prefix_samples_per_group,n=trial.conditional_samples;
    let prep=0,work=0,accepted=0,rejected=0,mean=q(0);
    for(const [i,t] of trial.rows.entries()){
      const ks=G[i],ys=t.prefixes;check(t.group===i&&JSON.stringify(t.settings)===JSON.stringify(ks)&&t.prefix_counts.length===ys.length&&sum(t.prefix_counts)===m&&t.prefix_counts.every(x=>Number.isSafeInteger(x)&&x>=0),"restart prefixes");
      same(ys,[...new Set([...A[ks[0]].keys()].map(id=>key(id,trial.depth)))].sort(),"restart alphabet");
      prep+=m;work+=sum(t.prefix_counts.map((x,j)=>x*prefixWork(ys[j],trial.depth)));
      let gmean=q(0),seen=new Set();
      for(const y of ys){
        let v=q(0);const j=ys.indexOf(y);
        for(const k of ks){
          const tag=y+"/"+k,c=t.conditional.find(x=>x.prefix===y&&x.setting===k),ids=[...A[k].keys()].filter(id=>key(id,trial.depth)===y);
          check(!!c&&!seen.has(tag)&&ids.length>0,"conditional entry");seen.add(tag);
          if(Object.hasOwn(c,"constant")){check(ids.every(id=>source(A,p,k,id,trial.mode)===c.constant),"structurally constant branch");v=qa(v,q(c.constant,SCALE));continue;}
          check(c.accepted===n&&Number.isSafeInteger(c.rejected)&&c.rejected>=0&&c.fail_prefix_counts.length===ys.length&&c.fail_prefix_counts[j]===0&&c.fail_prefix_counts.every(x=>Number.isSafeInteger(x)&&x>=0)&&sum(c.fail_prefix_counts)===c.rejected,"rejected preparation counts");
          check(c.paths.length===ids.length&&new Set(c.paths.map(x=>x[0])).size===ids.length&&c.paths.every(([id,z,x])=>ids.includes(id)&&z===source(A,p,k,id,trial.mode)&&Number.isSafeInteger(x)&&x>=0)&&sum(c.paths.map(x=>x[2]))===n,"accepted paths");
          const cw=sum(c.fail_prefix_counts.map((x,h)=>x*prefixWork(ys[h],trial.depth)))+n*prefixWork(y,trial.depth)+sum(c.paths.map(([id,z,x])=>x*(cost(id)-prefixWork(y,trial.depth))));
          check(cw===c.work,"charged prefix and suffix work");prep+=n+c.rejected;work+=cw;accepted+=n;rejected+=c.rejected;
          v=qa(v,q(c.paths.reduce((s,[id,z,x])=>s+BigInt(z)*BigInt(x),0n),BigInt(n)*BigInt(SCALE)));
        }gmean=qa(gmean,qm(q(t.prefix_counts[j],m),v));
      }
      check(seen.size===t.conditional.length,"restart entries");mean=qa(mean,gmean);
    }
    check(trial.rows.length===G.length&&prep===trial.preparations&&work===trial.work&&accepted===trial.accepted&&rejected===trial.rejected,"restart ledger");
    same(mean.map(String),trial.mean_exact,"restart product estimate");restart={aborted:false,preparations:prep,operations:work,accepted,rejected};
  }
  return {schema:"oct09-audit/v1",scenario:D.scenario,checks,scoreChecks,pathEntries,preparations,operations,stressPreparations,stressOperations,suffixPreparations,suffixOperations,restart};
}
