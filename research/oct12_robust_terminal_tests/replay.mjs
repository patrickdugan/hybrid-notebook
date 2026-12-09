import {library} from "../oct04_instrument_tomography/tomography.mjs";
import {roots,trueModel,dist} from "../oct06_joint_precision/model.mjs";
import {tree,optimizeFixed} from "../oct10_statistical_efficiency/efficiency.mjs";
import {rng} from "../oct06_joint_precision/statistics.mjs";
import {multinomial,distLonger} from "../oct08_functional_calibration/witness.mjs";
import {readFileSync,writeFileSync} from "node:fs";
function run({library,roots,trueModel,dist,tree,optimizeFixed,rng,multinomial,distLonger,prior,alts}){
 const sum=a=>a.reduce((s,x)=>s+x,0),H=1408/15625/2,alpha=.025/24,ag=.025/96,etas=[0,1e-7,1e-6,1e-5,1e-4,1e-3],L=library(),families=[];let checks=0;
 const ck=(x,m)=>{if(!x)throw Error(m);checks++},near=(x,y,m,tol=1e-9)=>ck(Math.abs(x-y)<=tol*Math.max(1,Math.abs(x),Math.abs(y)),m);
 const lse=a=>{const m=Math.max(...a);return m+Math.log(sum(a.map(x=>Math.exp(x-m))))};
 const bets=[{d:0,t:0},...[0,1].flatMap(d=>Array.from({length:17},(_,i)=>-2+i/4).filter(t=>t!==0).map(t=>({d,t})))],dirs=[[0,1],[0,-1],[1,1],[1,-1]],cells=256,step=4/cells;
 function grid(b,N){
  const cov=[0,1].map(d=>[0,1].map(e=>sum(b.map(x=>x.p*x.u[d]*x.u[e])))),L1=[0,1].map(d=>sum(b.map(x=>x.p*Math.abs(x.u[d])))),diff=sum(b.map(x=>x.p*Math.abs(x.u[0]-x.u[1]))),mx=[0,1].map(d=>Math.max(...b.map(x=>Math.abs(x.u[d]))));
  return [0,1].flatMap(d=>Array.from({length:cells},(_,i)=>{
   const lo=-2+i*step,hi=lo+step,mid=(lo+hi)/2,den=1-Math.max(Math.abs(lo),Math.abs(hi))*mx[d];ck(den>0,"positive denominator");
   const bounds=bets.map(({d:e,t})=>{
    const norm=z=>Math.sqrt(Math.max(0,t*t*cov[e][e]+z*z*cov[d][d]-2*t*z*cov[e][d]));
    const tri=Math.max(Math.abs(t-lo),Math.abs(t-hi))*L1[d]+(e===d?0:Math.abs(t)*diff);
    const B=Math.min(Math.max(norm(lo),norm(hi)),tri)/den+1e-14;
    ck(B>=0&&Number.isFinite(B),"drift bound");return B;
   });
   return {d,lo,hi,mid,penalties:etas.map(e=>bounds.map(B=>N*Math.log1p(e*B)))};
  }));
 }
 function intervals(b,c,G,W,S){
  const ll=(d,t)=>sum(b.map((x,i)=>c[i]*Math.log1p(t*x.u[d]))),num=bets.map(j=>ll(j.d,j.t)),cut=Math.log(1/alpha),base=lse(num)-Math.log(num.length),st=etas.map(()=>({lo:Infinity,hi:-Infinity,cells:0}));
  for(const g of G){
   const m=ll(g.d,g.mid),deriv=sum(b.map((x,i)=>c[i]*x.u[g.d]/(1+g.mid*x.u[g.d]))),upper=m+Math.abs(deriv)*step/2+1e-7;
   for(let j=0;j<etas.length;j++){
    const lower=(j===0?base:lse(num.map((z,k)=>z-g.penalties[j][k]))-Math.log(num.length))-upper;
    if(lower<=cut+1e-7){const s=st[j];s.lo=Math.min(s.lo,g.lo);s.hi=Math.max(s.hi,g.hi);s.cells++}
   }
  }
  return st.map((s,i)=>{if(!s.cells)return {eta:etas[i],empty:true};const lo=W+1.05*H*s.lo-etas[i]*S,hi=W+1.05*H*s.hi+etas[i]*S;return {eta:etas[i],lo,hi,half:(hi-lo)/2,cells:s.cells,empty:false}});
 }
 function scoreCI(full,c,N,K,W0){
  const min=Math.min(0,...full.map(x=>x.U)),max=Math.max(0,...full.map(x=>x.U)),lam=Math.min(H/K,.49/Math.max(1,max-min)),cut=Math.log(2/alpha),active=full.map((x,i)=>[x.U,c[i]]).filter(x=>x[1]);
  const log=(w,sg)=>sum(active.map(([u,n])=>n*Math.log1p(sg*lam*(u-w))));
  let a=min,b=max;for(let i=0;i<45;i++){const m=(a+b)/2;if(log(m,1)>cut)a=m;else b=m;}const lo=a;
  a=min;b=max;for(let i=0;i<45;i++){const m=(a+b)/2;if(log(m,-1)>cut)b=m;else a=m;}const hi=b;
  ck(lam*(max-min)<1&&lo<=hi+1e-9,"positive bets / interval");
  return {lo:W0+lo,hi:W0+hi,half:(hi-lo)/2,mean:W0+sum(active.map(([u,n])=>u*n))/N,lambda:lam,range:[min,max]};
 }
 function guards(b,N,eta){
  return dirs.map(([d,sg])=>{
   let best=1,need=Infinity,tBest=0,cBest=0;
   for(let j=1;j<100;j++){
    const t=j/100,v=b.map(x=>Math.expm1(t*Math.log1p(sg*x.u[d]))),m=sum(b.map((x,i)=>x.p*v[i])),support=sum(b.map((x,i)=>x.p*Math.abs(v[i]))),l0=Math.log1p(m+eta*support+1e-15),l1=Math.log1p(m),rate=-(1-t)*l0-t*l1;
    if(rate>0)need=Math.min(need,Math.ceil(((1-t)*Math.log(1/ag)+t*Math.log(20))/rate));
    const c=(Math.log(1/ag)+N*l0)/t,p=Math.min(1,Math.exp(N*l1+(1-t)*c));
    if(j===1||p<best){best=p;tBest=t;cBest=c}
   }
   return {d,sg,required:Number.isFinite(need)?need:null,beta:best,t:tBest,threshold:cBest};
  })
 }
 function prefixEvent(D,Q,f){
  const prefix=s=>{const m=new Map();for(const x of s.joint){const id=x.leak?x.id:x.id.slice(0,4);m.set(id,(m.get(id)||0)+x.p);}return m};
  let p=0,q=0;for(let k=0;k<64;k++){const a=prefix(D.settings[k]),b=prefix(Q.settings[k]);for(const [id,x] of a){const y=b.get(id)||0;if(y>x){p+=f[k]*x;q+=f[k]*y}}}return {p,q};
 }
 const rootRows=[];
 for(const F of prior.families){
  const scenario=L.scenarios.find(x=>x.name===F.family),M=trueModel(scenario),pilot={maps:M.maps,read:F.cal_counts.map(c=>c.map(x=>x/F.cal_per_row))},rows=[];
  for(const R of roots(L)){
   const P=F.rows.find(x=>x.root===R.seed),A=alts[F.family].rows.find(x=>x.root===R.seed),D=dist(R,M),DP=dist(R,pilot),T=tree(D),f=optimizeFixed(T,true).f,N=P.N;
   const map=new Map(T.list.filter(x=>x.t===4).map(n=>[n.ks[0]+"|"+n.h,n])),full=[],baseMu=new Map();let prefixW=0,upstreamRange=0,rare=0,zeroPaths=0;
   for(let k=0;k<64;k++){
    const g=new Map();for(const x of DP.settings[k].joint.filter(x=>!x.leak)){const id=x.id.slice(0,4);if(!g.has(id))g.set(id,{p:0,w:0});const a=g.get(id);a.p+=x.p;a.w+=x.p*x.score;}
    for(const [id,a] of g)baseMu.set(k+"|"+id,a.p>0?a.w/a.p:0);
    const J=D.settings[k].joint,pc=new Map(),mvals=[0],groups=new Map();
    for(const x of J.filter(x=>!x.leak)){const id=x.id.slice(0,4);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(x)}
    for(const x of J){
     ck(x.p>=-1e-12,"path probability");const id=x.id.slice(0,4),n=x.leak?null:map.get(k+"|"+id),p=Math.max(0,x.p);
     let u=[0,0],r=0,mu=0,altP=p;
     if(!x.leak){
      mu=baseMu.get(k+"|"+id);if(!pc.has(id))pc.set(id,{p:0,mu});pc.get(id).p+=p;
      const y=n?.out.find(y=>y.y===x.id[4]);
      if(n&&n.p>1e-18&&y){
       if(n.var>1e-30)u=[A.fixed.epsilon*y.delta/f[k],A.adaptive.epsilon*y.delta/Math.sqrt(n.var)];
       const mx=Math.max(...n.out.map(v=>Math.abs(v.delta)));r=mx>0?(k&1?-1:1)*y.delta/mx:0;
      }
      const g=groups.get(id),chosen=g.reduce((a,b)=>b.score>a.score?b:a).id,reach=sum(g.map(y=>y.p));
      altP=.997*p+.003*reach*+(x.id===chosen);mvals.push(mu);
     }
     if(p===0)zeroPaths++;if(p>0&&p<1e-8)rare++;
     full.push({k,id:x.id,p:p*f[k],u,r,term:x.leak?0:1,U:x.leak?0:(x.score-mu)/f[k],score:x.score/f[k],altP:altP*f[k]});
    }
    prefixW+=sum([...pc.values()].map(v=>v.p*v.mu));upstreamRange+=Math.max(...mvals)-Math.min(...mvals);
   }
   near(prefixW,DP.witness,"pilot prefix center");near(sum(full.map(x=>x.p)),1,"full mass");near(sum(full.map(x=>x.altP)),1,"replacement mass");
   const pos=full.filter(x=>x.p>0),mx=[0,1].map(d=>Math.max(...pos.map(x=>Math.abs(x.u[d])))),bm=new Map();
   for(const x of pos){const key=[x.term,...x.u.map((u,d)=>Math.floor(32*u/mx[d]))].join("|");if(!bm.has(key))bm.set(key,{p:0,u:[0,0],i:bm.size});const b=bm.get(key);b.p+=x.p;for(let d=0;d<2;d++)b.u[d]+=x.p*x.u[d];x.bin=b.i;}
   const b=[...bm.values()].map(x=>({...x,u:x.u.map(u=>u/x.p)}));near(sum(b.map(x=>x.p)),1,"bin mass");for(let d=0;d<2;d++)near(sum(b.map(x=>x.p*x.u[d])),0,"centered bins",1e-12);
   const G=grid(b,N),guardRows=etas.map(e=>guards(b,N,e)),armSpecs=[["null",0,0,0],["fixed+",0,1,0],["fixed-",0,-1,0],["adaptive+",1,1,0],["adaptive-",1,-1,0],["residual100ppm",0,0,1e-4],["residual1000ppm",0,0,1e-3],["arbitrary_replacement",0,0,0]],arms=[];
   for(const [i,[name,d,t,e]] of armSpecs.entries()){
    const probs=full.map(x=>name==="arbitrary_replacement"?x.altP:x.p*(1+t*x.u[d]+e*x.r));near(sum(probs),1,"arm normalization");ck(probs.every(p=>p>=0),"arm positivity");
    const W=sum(full.map((x,j)=>probs[j]*x.score)),identity=DP.witness+sum(full.map((x,j)=>probs[j]*x.U));near(W,identity,"all-terminal witness identity");
    const seed=(R.seed^0x8f120001^(i*0x10001)^scenario.seed)>>>0,c=multinomial(N,probs,rng(seed));ck(sum(c)===N,"full count conservation");
    const coarse=Array(b.length).fill(0);let outside=0;for(let j=0;j<full.length;j++){if(full[j].bin===undefined)outside+=c[j];else coarse[full[j].bin]+=c[j]}ck(sum(coarse)+outside===N,"coarse count conservation");
    const direct=scoreCI(full,c,N,P.K,DP.witness),out={name,seed,W,identity,direct:{...direct,covers:direct.lo<=W+1e-10&&W<=direct.hi+1e-10,precision:direct.half<=H},counts:c,coarse,unobserved_rare:full.filter((x,j)=>x.p>0&&x.p/f[x.k]<1e-8&&c[j]===0).length,outside};
    if(i<7){ck(outside===0,"supported remap");out.cis=intervals(b,coarse,G,D.witness,P.S).map(z=>({...z,covers:!z.empty&&z.lo<=W+1e-10&&W<=z.hi+1e-10,precision:!z.empty&&z.half<=H}));out.guard=guardRows.map(gs=>gs.map(g=>sum(b.map((x,j)=>coarse[j]*Math.log1p(g.sg*x.u[g.d])))>=g.threshold));}
    arms.push(out);
   }
   let diag=null;
   if(F.family==="hidden_branch_memory"&&R.seed>=209061377){
    const Q=distLonger(R,M),ev=prefixEvent(D,Q,f),n=262144,ar=.025/16,rad=Math.sqrt(Math.log(2/ar)/(2*n)),draw=(p,seed)=>multinomial(n,[p,1-p],rng(seed>>>0))[0]/n;
    const h0=draw(ev.p,R.seed^0x8f1200a1),h1=draw(ev.q,R.seed^0x8f1200a2),a=0,bk=32,alt={maps:M.maps.map((m,g)=>g===0?m.map(r=>r.map(x=>.8*x)):m),read:M.read},Q2=dist(R,alt),face=(X,k)=>sum(X.settings[k].joint.filter(x=>x.id[0]==="1"&&!x.id.startsWith("1L")).map(x=>x.p)),p0=face(D,a),p1=face(D,bk),p2=face(Q2,bk);
    near(p0,p1,"common first prefix");const s0=draw(p0,R.seed^0x8f1200a3),s1=draw(p1,R.seed^0x8f1200a4),s2=draw(p2,R.seed^0x8f1200a5);
    diag={n,charged:5*n,longer:{...ev,rad,null_rate:h0,alt_rate:h1,null_reject:Math.abs(h0-ev.p)>rad,alt_reject:Math.abs(h1-ev.p)>rad,certified_power:Math.abs(ev.q-ev.p)>rad+Math.sqrt(Math.log(2/.05)/(2*n))},suffix:{p0,p1,p2,rates:[s0,s1,s2],radius:2*rad,null_reject:Math.abs(s0-s1)>2*rad,alt_reject:Math.abs(s0-s2)>2*rad,certified_power:Math.abs(p0-p2)>2*rad+2*Math.sqrt(Math.log(4/.05)/(2*n))}};
   }
   const row={root:R.seed,N,K:P.K,oracle:D.witness,pilot_center:DP.witness,upstreamRange,rare,zeroPaths,bins:b.map(x=>[x.p,...x.u]),full:full.map(x=>[x.k,x.id,x.p,x.U,x.score,x.altP,x.u[0],x.u[1],x.r,x.bin??-1]),guardRows,arms,diag};
   rows.push(row);rootRows.push(row);
  }
  families.push({family:F.family,rows});
 }
 const all=rootRows.flatMap(r=>r.arms),nom=rootRows.flatMap(r=>r.arms.slice(0,5)),byEta=etas.map((eta,i)=>({eta,nominal_coverage:nom.filter(a=>a.cis[i].covers).length,nominal_precision:nom.filter(a=>a.cis[i].precision).length,residual100_coverage:rootRows.filter(r=>r.arms[5].cis[i].covers).length,residual100_precision:rootRows.filter(r=>r.arms[5].cis[i].precision).length,residual1000_coverage:rootRows.filter(r=>r.arms[6].cis[i].covers).length,residual1000_precision:rootRows.filter(r=>r.arms[6].cis[i].precision).length,half_range:[Math.min(...nom.filter(a=>!a.cis[i].empty).map(a=>a.cis[i].half)),Math.max(...nom.filter(a=>!a.cis[i].empty).map(a=>a.cis[i].half))]}));
 const diag=rootRows.filter(r=>r.diag).map(r=>r.diag),guardSummary=etas.map((eta,i)=>{const needs=rootRows.map(r=>Math.max(...r.guardRows[i].map(g=>g.required??Infinity)));return {eta,required:needs.every(Number.isFinite)?sum(needs):null,certified_at_cap:sum(rootRows.map(r=>r.guardRows[i].filter(g=>g.beta<=.05).length)),null_reject:rootRows.filter(r=>r.arms[0].guard[i].some(Boolean)).length,alt_reject:sum(rootRows.map(r=>r.arms.slice(1,5).filter(a=>a.guard[i].some(Boolean)).length)),residual100_reject:rootRows.filter(r=>r.arms[5].guard[i].some(Boolean)).length}});
 const direct=Array.from({length:8},(_,i)=>{const a=rootRows.map(r=>r.arms[i]);return {name:a[0].name,coverage:a.filter(x=>x.direct.covers).length,precision:a.filter(x=>x.direct.precision).length,half_range:[Math.min(...a.map(x=>x.direct.half)),Math.max(...a.map(x=>x.direct.half))]}});
 const tau=[0,1e-6,1e-5,1e-4,1e-3].map(t=>({tau:t,max_slack:Math.max(...rootRows.map(r=>t*r.upstreamRange)),direct_precision:sum(rootRows.map(r=>r.arms.filter(a=>a.direct.half+t*r.upstreamRange<=H).length))}));
 return {schema:"oct12-normalized-terminal-tests/v1",summary:{target:prior.summary.target,calibration:prior.summary.cal_shots,witness_per_arm:sum(rootRows.map(r=>r.N)),byEta,direct,direct_total_coverage:all.filter(a=>a.direct.covers).length,direct_total_precision:all.filter(a=>a.direct.precision).length,guard:guardSummary,upstream_sensitivity:tau,rare_paths:sum(rootRows.map(r=>r.rare)),nominal_unobserved_rare:sum(rootRows.map(r=>r.arms[0].unobserved_rare)),replacement_outside_support:sum(rootRows.map(r=>r.arms[7].outside)),diagnostics:{roots:diag.length,longer_null_reject:diag.filter(d=>d.longer.null_reject).length,longer_alt_reject:diag.filter(d=>d.longer.alt_reject).length,longer_power:diag.filter(d=>d.longer.certified_power).length,suffix_null_reject:diag.filter(d=>d.suffix.null_reject).length,suffix_alt_reject:diag.filter(d=>d.suffix.alt_reject).length,suffix_power:diag.filter(d=>d.suffix.certified_power).length,shots:sum(diag.map(d=>d.charged))},represented_draws:8*prior.summary.remaining+sum(diag.map(d=>d.charged)),checks,qpu_seconds:0},families};
}
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const prior=read("../oct11_restricted_model_efficiency/receipt.json");
const alts=Object.fromEntries(prior.families.map(f=>[f.family,read("../oct10_statistical_efficiency/alternatives_"+f.family+".json")]));
const result=run({library,roots,trueModel,dist,tree,optimizeFixed,rng,multinomial,distLonger,prior,alts});
writeFileSync(process.argv[2]||"actual.json",JSON.stringify(result)+"\n");
console.log(JSON.stringify(result.summary,null,2));
