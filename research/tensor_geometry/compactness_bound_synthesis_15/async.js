"use strict";
// CBS-15: independent per-link pending recurrence instruments, disjoint local action composition.
function main(core,bell){
 const {ok,R,add,mul,cmp,fmt,parse,sum}=core,Z=R(0),O=R(1);
 const {dist,channel,convolve,recurrence}=bell;
 function build(S,t=[1,2,3,2,1,2]){
  ok([3,4].includes(S.capacity)&&[3,4].includes(S.life)&&S.delays.length===2&&S.delays.every(x=>x===0||x===1)&&["serial","local","full"].includes(S.mode),"grammar");
  const raw=dist(S.raw),noise=dist(S.noise),floor=parse(S.target),V=[],actions=[],ids=new Map(),memo=new Map();
  const mk=(age,depth,rho)=>({age,depth,rho:rho.map(fmt)}),fresh=()=>mk(0,0,raw),decode=p=>p.rho.map(parse);
  function tick(p){if(p.age+1>=S.life)return null;const k=JSON.stringify(p);if(!memo.has(k))memo.set(k,mk(p.age+1,p.depth,channel(decode(p),noise,1)));return memo.get(k);}
  function sort(xs){return xs.slice().sort((a,b)=>a.age-b.age||a.depth-b.depth||(a.rho.join(",")<b.rho.join(",")?-1:a.rho.join(",")>b.rho.join(",")?1:0));}
  function age(xs){return sort(xs.map(tick).filter(Boolean));}
  function keep(xs){
    const m=new Map();for(let i=0;i<2**xs.length;i++){const a=xs.filter((_,j)=>i&(1<<j));m.set(JSON.stringify(a),a);}return [...m.values()];
  }
  function binom(a,d,k){
    const w=Array(k+1).fill(0n),total=d**k;
    for(let i=0;i<total;i++){let x=i,c=0;for(let j=0;j<k;j++){c+=Number(x%d<a);x=Math.floor(x/d);}w[c]++;}
    return {d:BigInt(total),out:w.flatMap((p,j)=>p?[[j,p]]:[])};
  }
  function cell(ready=[],pending=null){return {ready:sort(ready),pending};}
  function state(cells){return {cells};}
  function insert(s){const k=JSON.stringify(s);if(!ids.has(k)){ids.set(k,V.length);V.push(s);}return ids.get(k);}
  const start=insert(state([cell(),cell()])),stats={states:0,actions:0,outcomes:0,recurrences:0,depthTwoLaunches:0,parallelRecurrences:0,recurrenceGeneration:0,launchDuringReport:0,doublePendingStates:0,pendingStates:0,simultaneousReports:0,reportGeneration:0,peakPairs:0,maxDepth:0,maxProbabilityBits:0,maxFidelity:"0",swapAllowed:0,swapRejected:0};
  const posteriors=new Set();let maxF=Z;
  // Local options are defined on the observed cell alone. Each option
  // lists the pair reservations for the entire slot and the exact end-slot law.
  function local(c,j){
    const out=[],p=c.pending,stored=c.ready.length+Number(!!p);
    ok(stored<=2&&(!p||c.ready.length===0),"pending cell shape");
    if(p){
      const q=tick(p.source),r=parse(p.success);ok(q,"pending source survives");
      for(let k=0;k<=1;k++){
        const b=binom(...S.p[j],k),outcomes=[];
        for(const [pass,w] of [[false,r[1]-r[0]],[true,r[0]]])if(w>0n)
          for(const [n,z] of b.out)outcomes.push({cell:cell([...(pass?[q]:[]),...Array.from({length:n},fresh)]),w:w*z});
        out.push({label:"REPORT"+(k?"+GEN"+k:""),kind:"report",reserve:1+k,attempts:k,discard:0,rec:0,depth:0,d:r[1]*b.d,outcomes,passive:k===0});
      }
      for(const a of out)ok(a.outcomes.reduce((s,x)=>s+x.w,0n)===a.d&&a.outcomes.every(x=>x.w>0n),"report local mass");
      return out;
    }
    for(const held of keep(c.ready))for(let k=0;k<=2-held.length;k++){
      const b=binom(...S.p[j],k);
      out.push({label:"KEEP"+JSON.stringify(held)+"+GEN"+k,kind:"ready",reserve:held.length+k,attempts:k,discard:c.ready.length-held.length,rec:0,depth:0,d:b.d,
        outcomes:b.out.map(([n,w])=>({cell:cell([...age(held),...Array.from({length:n},fresh)]),w})),passive:k===0&&held.length===c.ready.length});
    }
    if(c.ready.length===2){
      const [a,b]=c.ready,depth=1+Math.max(a.depth,b.depth);
      if(depth<=S.depth)for(const source of [0,1]){
        if(source&&JSON.stringify(a)===JSON.stringify(b))continue;
        const x=c.ready[source],y=c.ready[1-source],D=S.delays[j];
        if(x.age+1+D>=S.life)continue;
        for(const basis of ["bit","phase"]){
          const r=recurrence(decode(x),decode(y),basis);if(r.success[0]===0n)continue;
          const q=mk(x.age+1,depth,channel(r.posterior,noise,1));
          const outcomes=D?[{cell:cell([],{source:q,success:fmt(r.success)}),w:1n}]:
           [[false,r.success[1]-r.success[0]],[true,r.success[0]]].filter(([,w])=>w>0n).map(([pass,w])=>({cell:cell(pass?[q]:[]),w}));
          out.push({label:"REC:"+basis+":"+source,kind:"rec",reserve:2,attempts:0,discard:0,rec:1,depth,d:D?1n:r.success[1],outcomes,passive:false});
        }
      }
    }
    for(const a of out)ok(a.outcomes.reduce((s,x)=>s+x.w,0n)===a.d&&a.outcomes.every(x=>x.w>0n),"local mass");
    return out;
  }
  for(let u=0;u<V.length;u++){
    const s=V[u],row=[];actions.push(row);
    function push(label,res,d,out){
      ok(d>0n&&out.every(([v,w])=>w>0n)&&out.reduce((s,x)=>s+x[1],0n)===d,"joint mass");
      const c=res.reduce((s,x,i)=>s+x*t[i],0);ok(Number.isSafeInteger(c)&&c>=1,"cost");
      row.push({label,resources:res,c,d,out});stats.actions++;stats.outcomes+=out.length;stats.maxProbabilityBits=Math.max(stats.maxProbabilityBits,d.toString(2).length);
    }
    if(s.report){push("SWAP_REPORT",[1,2,0,0,0,0],1n,[[-1,1n]]);continue;}
    const [a,b]=s.cells,pending=Number(!!a.pending)+Number(!!b.pending),stored=a.ready.length+b.ready.length+pending;
    ok(stored<=S.capacity,"state capacity");
    if(pending)stats.pendingStates++;if(pending===2)stats.doublePendingStates++;
    for(const c of s.cells)for(const p of [...c.ready,...(c.pending?[c.pending.source]:[])]){posteriors.add(p.rho.join(","));stats.maxDepth=Math.max(stats.maxDepth,p.depth);}
    if(!pending){
      const seen=new Set();
      for(const p of a.ready)for(const q of b.ready){
        const k=JSON.stringify([p,q]);if(seen.has(k))continue;seen.add(k);
        const F=channel(convolve(decode(p),decode(q)),noise,S.report)[0];
        if(cmp(F,maxF)>0)maxF=F;
        if(cmp(F,floor)<0){stats.swapRejected++;continue;}
        stats.swapAllowed++;push("SWAP"+k+"@"+fmt(F),[1,4,0,1,stored-2,0],1n,[[S.report?insert({report:1}):-1,1n]]);
      }
    }
    for(const x of local(a,0))for(const y of local(b,1)){
      const reserve=x.reserve+y.reserve,rec=x.rec+y.rec,attempts=x.attempts+y.attempts;
      if(reserve>S.capacity)continue;
      // serial = CBS-14-style global recurrence gate blocking;
      // local = concurrent generation on disjoint links, <=1 instrument
      // active across launch/report; full = independent instruments.
      if(S.mode==="serial"&&rec&&(pending||rec>1||!(x.rec?y.passive:x.passive)))continue;
      if(S.mode==="local"&&rec+pending>1)continue;
      const M=new Map(),d=x.d*y.d;
      for(const f of x.outcomes)for(const g of y.outcomes){
        const cells=[f.cell,g.cell],used=cells.reduce((s,c)=>s+c.ready.length+Number(!!c.pending),0);
        ok(used<=reserve&&used<=S.capacity,"joint successor capacity");
        const id=insert(state(cells));M.set(id,(M.get(id)||0n)+f.w*g.w);
      }
      push(x.label+"|"+y.label,[1,2*reserve,attempts,0,x.discard+y.discard,rec],d,[...M]);
      stats.peakPairs=Math.max(stats.peakPairs,reserve);
      stats.recurrences+=rec;stats.depthTwoLaunches+=Number(x.depth===2)+Number(y.depth===2);
      if(rec===2)stats.parallelRecurrences++;
      if(rec&&attempts)stats.recurrenceGeneration++;
      if(rec&&pending)stats.launchDuringReport++;
      if(pending===2)stats.simultaneousReports++;
      if(pending&&attempts)stats.reportGeneration++;
    }
    ok(row.length>0&&V.length<=(S.stateBudget||2500),"graph budget");
  }
  const terminal=V.length;V.push({terminal:true});actions.push([]);
  for(const as of actions)for(const a of as)for(const x of a.out)if(x[0]===-1)x[0]=terminal;
  stats.states=V.length;stats.maxFidelity=fmt(maxF);stats.posteriorTypes=posteriors.size;
  return {n:V.length,start,V,actions,S,tariff:t,stats};
 }
 function reportAudit(g){
   const S=g.S,noise=dist(S.noise),raw=dist(S.raw),ids=new Map(g.V.map((s,i)=>[JSON.stringify(s),i]));
   let simultaneousReportActions=0,coinWords=0,parallelLaunchActions=0,posteriorChecks=0;
   const decode=p=>p.rho.map(parse),mk=(age,depth,rho)=>({age,depth,rho:rho.map(fmt)}),fresh=()=>mk(0,0,raw);
   const sort=xs=>xs.slice().sort((a,b)=>a.age-b.age||a.depth-b.depth||(a.rho.join(",")<b.rho.join(",")?-1:a.rho.join(",")>b.rho.join(",")?1:0));
   function massMap(a){const m=new Map();for(const [v,w] of a.out)m.set(v,add(m.get(v)||Z,R(w,a.d)));return m;}
   function check(a,m){const x=massMap(a);ok(x.size===m.size&&[...m].every(([v,p])=>x.has(v)&&cmp(x.get(v),p)===0),"independent joint law");}
   for(let u=0;u<g.n-1;u++){
     const s=g.V[u];if(!s.cells)continue;
     const [a,b]=s.cells;
     if(a.pending&&b.pending)for(const x of g.actions[u]){
       const ks=x.label.split("|").map(l=>{ok(l==="REPORT"||l==="REPORT+GEN1","pre-report action");return Number(l.endsWith("GEN1"));});
       ok(ks.length===2&&x.resources[1]===2*(2+ks[0]+ks[1])&&x.resources[2]===ks[0]+ks[1]&&2+ks[0]+ks[1]<=S.capacity,"reserved even on failure");
       const m=new Map(),P=s.cells.map(c=>parse(c.pending.success)),Q=s.cells.map(c=>{const p=c.pending.source;return mk(p.age+1,p.depth,channel(decode(p),noise,1));});
       for(let z=0;z<4;z++){
         const bits=[z&1,z>>1],w=mul(bits[0]?P[0]:core.sub(O,P[0]),bits[1]?P[1]:core.sub(O,P[1]));
         if(w[0]===0n)continue;
         const d0=ks[0]?S.p[0][1]:1,d1=ks[1]?S.p[1][1]:1;
         for(let i=0;i<d0;i++)for(let j=0;j<d1;j++){
           const freshBits=[!!ks[0]&&i<S.p[0][0],!!ks[1]&&j<S.p[1][0]],cells=bits.map((v,k)=>({ready:sort([...(v?[Q[k]]:[]),...(freshBits[k]?[fresh()]:[])]),pending:null}));
           const id=ids.get(JSON.stringify({cells}));ok(id!==undefined,"report state");
           m.set(id,add(m.get(id)||Z,mul(w,R(1,d0*d1))));coinWords++;
         }
       }
       check(x,m);simultaneousReportActions++;
     }
     if(S.delays.every(d=>d===1))for(const x of g.actions[u])if(x.resources[5]===2){
       ok(x.out.length===1&&x.out[0][1]===x.d&&x.resources[1]===8,"two deterministic launches");
       const next=g.V[x.out[0][0]],ls=x.label.split("|");ok(next.cells.every(c=>!!c.pending&&!c.ready.length),"two hidden reports");
       for(let j=0;j<2;j++){
         const [,basis,k]=ls[j].split(":"),src=s.cells[j].ready[Number(k)],dst=s.cells[j].ready[1-Number(k)],w=Array(4).fill(Z);
         for(let i=0;i<4;i++)for(let k=0;k<4;k++){
           let l=null;
           if(basis==="bit"&&(i&1)===(k&1))l=(i&1)+2*((i^k)>>1);
           if(basis==="phase"&&(i>>1)===(k>>1))l=((i^k)&1)+2*(i>>1);
           if(l!==null)w[l]=add(w[l],mul(decode(src)[i],decode(dst)[k]));
         }
         const p=sum(w),rho=channel(w.map(z=>core.div(z,p)),noise,1),q=next.cells[j].pending;
         ok(q.success===fmt(p)&&q.source.age===src.age+1&&q.source.depth===1+Math.max(src.depth,dst.depth)&&JSON.stringify(q.source.rho)===JSON.stringify(rho.map(fmt)),"independent launch posterior");posteriorChecks++;
       }
       parallelLaunchActions++;
     }
   }
   return {simultaneousReportActions,coinWords,parallelLaunchActions,posteriorChecks};
 }
 function specs(){
   const b={life:3,capacity:3,raw:[13,1,1,1],noise:[1,0,0,0],p:[[1,2],[3,4]],report:0,target:"18/25",delays:[1,1],depth:2};
   return [
     {...b,name:"cap3-serial",mode:"serial"},
     {...b,name:"cap3-local",mode:"local"},
     {...b,name:"cap3-full",mode:"full"},
     {...b,name:"cap4-serial",capacity:4,mode:"serial"},
     {...b,name:"cap4-local",capacity:4,mode:"local"},
     {...b,name:"cap4-full",capacity:4,mode:"full"},
     {...b,name:"cap4-strict-serial",capacity:4,mode:"serial",target:"3/4"},
     {...b,name:"cap4-strict-local",capacity:4,mode:"local",target:"3/4"},
     {...b,name:"cap4-strict-full",capacity:4,mode:"full",target:"3/4"},
     {...b,name:"cap4-skew-full",capacity:4,mode:"full",delays:[0,1]}
   ];
 }
 return {build,specs,reportAudit};
}
if(typeof module!=="undefined")module.exports={main};
