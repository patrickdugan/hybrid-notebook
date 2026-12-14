"use strict";
// CBS-16: independent per-link timers, phase-varying generation and hidden reports.
function main(core,bell){
 const {ok,R,add,mul,cmp,fmt,parse,sum}=core,Z=R(0),O=R(1);
 const {dist,channel,convolve,recurrence}=bell;
 function build(S,t=[1,2,3,2,1,2]){
  ok([3,4].includes(S.capacity)&&[3,4].includes(S.life)&&S.delays.length===2&&S.delays.every(x=>Number.isInteger(x)&&x>=0&&x<=2)&&["serial","local","full"].includes(S.mode),"grammar");
  const raw=dist(S.raw),noise=dist(S.noise),floor=parse(S.target),V=[],actions=[],ids=new Map(),memo=new Map(),phases=S.phases||[S.p],P=phases.length;
  ok(P>=1&&P<=3&&phases.every(p=>p.length===2&&p.every(([a,d])=>Number.isInteger(a)&&Number.isInteger(d)&&0<=a&&a<=d&&d>=1&&d<=8)),"calendar");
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
  function state(cells,phase=0){return {cells,phase};}
  function insert(s){const k=JSON.stringify(s);if(!ids.has(k)){ids.set(k,V.length);V.push(s);}return ids.get(k);}
  const start=insert(state([cell(),cell()])),stats={states:0,actions:0,outcomes:0,recurrences:0,depthTwoLaunches:0,parallelRecurrences:0,recurrenceGeneration:0,launchDuringReport:0,doublePendingStates:0,pendingStates:0,simultaneousReports:0,deferredActions:0,dueActions:0,maxRemaining:0,reportGeneration:0,peakPairs:0,maxDepth:0,maxProbabilityBits:0,maxFidelity:"0",swapAllowed:0,swapRejected:0};
  const posteriors=new Set();let maxF=Z;
  // Local options are defined on the observed cell alone. Each option
  // lists the pair reservations for the entire slot and the exact end-slot law.
  function local(c,j,phase){
    const out=[],p=c.pending,stored=c.ready.length+Number(!!p);
    ok(stored<=2,"pending cell shape");
    if(p){
      const q=tick(p.source),r=parse(p.success);ok(q&&p.remaining>=1,"pending source survives");
      for(const held of keep(c.ready))for(let k=0;k<=1-held.length;k++){
        if(k&&phases[phase][j][0]===0)continue;
        const b=binom(...phases[phase][j],k),outcomes=[];
        if(p.remaining>1){
          for(const [n,w] of b.out)outcomes.push({cell:cell([...age(held),...Array.from({length:n},fresh)],{source:q,success:p.success,remaining:p.remaining-1}),w});
        }else for(const [pass,w] of [[false,r[1]-r[0]],[true,r[0]]])if(w>0n)
          for(const [n,z] of b.out)outcomes.push({cell:cell([...(pass?[q]:[]),...age(held),...Array.from({length:n},fresh)]),w:w*z});
        out.push({label:"PENDING:"+JSON.stringify(held)+"+GEN"+k,kind:"report",reserve:1+held.length+k,attempts:k,discard:c.ready.length-held.length,rec:0,depth:0,d:(p.remaining>1?1n:r[1])*b.d,outcomes,passive:k===0&&held.length===c.ready.length});
      }
      for(const a of out)ok(a.outcomes.reduce((s,x)=>s+x.w,0n)===a.d&&a.outcomes.every(x=>x.w>0n),"report local mass");
      return out;
    }
    for(const held of keep(c.ready))for(let k=0;k<=2-held.length;k++){
      if(k&&phases[phase][j][0]===0)continue;
      const b=binom(...phases[phase][j],k);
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
          const outcomes=D?[{cell:cell([],{source:q,success:fmt(r.success),remaining:D}),w:1n}]:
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
    for(const c of s.cells)if(c.pending)stats.maxRemaining=Math.max(stats.maxRemaining,c.pending.remaining);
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
    for(const x of local(a,0,s.phase))for(const y of local(b,1,s.phase)){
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
        const id=insert(state(cells,(s.phase+1)%P));M.set(id,(M.get(id)||0n)+f.w*g.w);
      }
      push(x.label+"|"+y.label,[1,2*reserve,attempts,0,x.discard+y.discard,rec],d,[...M]);
      stats.peakPairs=Math.max(stats.peakPairs,reserve);
      stats.recurrences+=rec;stats.depthTwoLaunches+=Number(x.depth===2)+Number(y.depth===2);
      if(rec===2)stats.parallelRecurrences++;
      if(rec&&attempts)stats.recurrenceGeneration++;
      if(rec&&pending)stats.launchDuringReport++;
      if(s.cells.every(c=>c.pending?.remaining===1))stats.simultaneousReports++;
      if(s.cells.some(c=>c.pending?.remaining>1))stats.deferredActions++;
      if(s.cells.some(c=>c.pending?.remaining===1))stats.dueActions++;
      if(pending&&attempts)stats.reportGeneration++;
    }
    ok(row.length>0&&V.length<=(S.stateBudget||3500),"graph budget");
  }
  const terminal=V.length;V.push({terminal:true});actions.push([]);
  for(const as of actions)for(const a of as)for(const x of a.out)if(x[0]===-1)x[0]=terminal;
  stats.states=V.length;stats.maxFidelity=fmt(maxF);stats.posteriorTypes=posteriors.size;
  return {n:V.length,start,V,actions,S,tariff:t,stats};
 }
 function timerAudit(g){
   const S=g.S,phases=S.phases||[S.p],noise=dist(S.noise),raw=dist(S.raw);
   const mk=(age,depth,rho)=>({age,depth,rho:rho.map(fmt)}),fresh=()=>mk(0,0,raw),tick=p=>p.age+1<S.life?mk(p.age+1,p.depth,channel(p.rho.map(parse),noise,1)):null;
   const sort=xs=>xs.slice().sort((a,b)=>a.age-b.age||a.depth-b.depth||(a.rho.join(",")<b.rho.join(",")?-1:a.rho.join(",")>b.rho.join(",")?1:0));
   let marginals=0,jointChecks=0,deferred=0,due=0,coinWords=0,launches=0;
   function addMass(m,key,p){m.set(key,add(m.get(key)||Z,p));}
   function equalLaw(m,n){return m.size===n.size&&[...m].every(([k,v])=>n.has(k)&&cmp(v,n.get(k))===0);}
   for(let u=0;u<g.n-1;u++){
     const s=g.V[u];if(!s.cells)continue;
     for(const a of g.actions[u]){
       if(a.label.startsWith("SWAP"))continue;
       const labels=a.label.split("|"),laws=[];
       for(let j=0;j<2;j++){
         const c=s.cells[j],p=c.pending,l=labels[j];if(!p){
           if(l.startsWith("REC:")&&S.delays[j]>0){
             const [,basis,index]=l.split(":"),x=c.ready[Number(index)],y=c.ready[1-Number(index)];
             const r=recurrence(x.rho.map(parse),y.rho.map(parse),basis),q=mk(x.age+1,1+Math.max(x.depth,y.depth),channel(r.posterior,noise,1));
             const key=JSON.stringify({ready:[],pending:{source:q,success:fmt(r.success),remaining:S.delays[j]}});
             for(const [v] of a.out)ok(JSON.stringify(g.V[v].cells[j])===key,"hidden launch");
             launches++;
           }
           laws.push(null);continue;
         }
         ok(l.startsWith("PENDING:"),"pending action");
         const k=Number(l.at(-1)),held=JSON.parse(l.slice(8,l.lastIndexOf("+GEN"))),q=tick(p.source),prob=parse(p.success),aged=held.map(tick).filter(Boolean),m=new Map();
         ok(held.length+k<=1&&q,"reservation");
         const [num,den]=k?phases[s.phase][j]:[0,1];
         for(let i=0;i<den;i++){
           const ready=[...aged,...(i<num?[fresh()]:[])];
           if(p.remaining>1){
             const key=JSON.stringify({ready:sort(ready),pending:{source:q,success:p.success,remaining:p.remaining-1}});addMass(m,key,R(1,den));coinWords++;
           }else for(const [pass,w] of [[false,core.sub(O,prob)],[true,prob]])if(w[0]>0n){
             const key=JSON.stringify({ready:sort([...ready,...(pass?[q]:[])]),pending:null});addMass(m,key,mul(w,R(1,den)));coinWords++;
           }
         }
         const observed=new Map();
         for(const [v,w] of a.out){
           const z=g.V[v];ok(z.phase===(s.phase+1)%phases.length,"phase");
           addMass(observed,JSON.stringify(z.cells[j]),R(w,a.d));
         }
         ok(equalLaw(observed,m),"independent pending marginal");
         laws.push(m);marginals++;if(p.remaining>1)deferred++;else due++;
       }
       if(laws.every(Boolean)){
         const m=new Map(),actual=new Map();
         for(const [x,p] of laws[0])for(const [y,q] of laws[1])addMass(m,x+"|"+y,mul(p,q));
         for(const [v,w] of a.out)addMass(actual,g.V[v].cells.map(c=>JSON.stringify(c)).join("|"),R(w,a.d));
         ok(equalLaw(m,actual),"independent double pending law");jointChecks++;
       }
     }
   }
   return {marginals,jointChecks,deferred,due,coinWords,launches};
 }
 function specs(){
   const b={life:3,capacity:3,raw:[13,1,1,1],noise:[1,0,0,0],p:[[1,2],[3,4]],report:0,target:"18/25",delays:[1,1],depth:2,mode:"full"};
   return [
     {...b,name:"parent-timer"},
     {...b,name:"life3-two-slot",delays:[2,1]},
     {...b,name:"life4-one-slot",life:4},
     {...b,name:"life4-two-slot",life:4,delays:[2,1]},
     {...b,name:"phase-two-slot",life:4,delays:[2,1],phases:[[[1,2],[0,1]],[[0,1],[3,4]]]},
     {...b,name:"cap4-two-slot",capacity:4,life:4,delays:[2,1],target:"3/4"}
   ];
 }
 return {build,specs,timerAudit};
}
if(typeof module!=="undefined")module.exports={main};
