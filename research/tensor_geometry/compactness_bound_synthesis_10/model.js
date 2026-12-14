"use strict";
// CBS-10: finite-lifetime delayed heralds and bounded memory-pair multiplexing.
function main(core){
 const {ok}=core;
 function empty(){return [0,0,0,0];}
 function ready(age){return [1,age,1,0];}
 function pending(age,k,phase){return [2,age,k,phase];}
 function used(c){return c[2];}
 function validateSpec(S){
   ok(Number.isInteger(S.life)&&S.life>=1&&S.life<=6&&Array.isArray(S.phases)&&S.phases.length>=1&&S.phases.length<=4,"life/calendar");
   ok(Number.isInteger(S.capacity)&&S.capacity>=2&&S.capacity<=4&&[1,2].includes(S.multiplex),"capacity");
   for(const phase of S.phases){ok(phase.length===2,"links");for(const [a,d,D] of phase)ok(Number.isInteger(a)&&Number.isInteger(d)&&a>=0&&a<=d&&[1,2,4,8].includes(d)&&Number.isInteger(D)&&D>=0&&D<=3,"probability/delay");}
   ok([false,true].includes(S.discard),"discard");
 }
 function build(S,t=[1,1,1,1,0]){
   validateSpec(S);ok(t.length===5&&t.every(Number.isSafeInteger)&&t.every(x=>x>=0)&&t[0]>=1,"tariff");
   const V=[],actions=[],index=new Map(),P=S.phases.length;
   function insert(state){const key=JSON.stringify(state);if(!index.has(key)){index.set(key,V.length);V.push(state);}return index.get(key);}
   const start=insert({phase:0,cells:[empty(),empty()]});
   const stats={states:0,actions:0,outcomes:0,coin_product_checks:0,expiry_branches:0,discard_actions:0,pending_states:0,multiplex_actions:0,peak_pairs:0};
   for(let u=0;u<V.length;u++){
     const s=V[u],phase=s.phase,nt=(phase+1)%P,row=[];actions.push(row);
     if(s.cells.some(c=>c[0]===2))stats.pending_states++;
     function finish(c,j){
       if(c[0]===0)return [{cell:c,w:1,d:1,expire:false}];
       if(c[1]>=S.life)return [{cell:empty(),w:1,d:1,expire:true}];
       if(c[0]===1)return [{cell:c,w:1,d:1,expire:false}];
       const [a,d,D]=S.phases[c[3]][j];
       ok(c[1]<=D,"report age");
       if(c[1]<D)return [{cell:c,w:1,d:1,expire:false}];
       const total=d**c[2],fail=(d-a)**c[2],success=total-fail;
       let check=0;for(let k=0;k<total;k++){let x=k,yes=false;for(let l=0;l<c[2];l++){yes ||= x%d<a;x=Math.floor(x/d);}check+=Number(yes);}
       ok(check===success,"multiplex Bernoulli product");stats.coin_product_checks++;
       return [{cell:ready(c[1]),w:success,d:total,expire:false},{cell:empty(),w:fail,d:total,expire:false}].filter(x=>x.w>0);
     }
     function push(label,res,out,d){
       const cost=res.reduce((a,x,i)=>a+x*t[i],0);ok(Number.isSafeInteger(cost)&&cost>=1,"fee");
       ok(out.reduce((a,x)=>a+x[1],0)===d&&out.every(x=>x[1]>0),"mass");
       row.push({label,c:cost,d,out,resources:res});stats.actions++;stats.outcomes+=out.length;
     }
     if(s.cells.every(c=>c[0]===1))push("SWAP",[1,4,0,1,0],[[-1,1]],1);
     for(let disc=0;disc<4;disc++){
       if((disc&&!S.discard)||s.cells.some((c,j)=>(disc&(1<<j))&&c[0]!==1))continue;
       const cs=s.cells.map((c,j)=>disc&(1<<j)?empty():c);
       for(let a=0;a<=S.multiplex;a++)for(let b=0;b<=S.multiplex;b++){
         const k=[a,b];if(cs.some((c,j)=>k[j]&&(c[0]!==0||S.phases[phase][j][0]===0)))continue;
         const pairs=cs.reduce((v,c)=>v+used(c),0)+a+b;if(pairs>S.capacity)continue;
         stats.peak_pairs=Math.max(stats.peak_pairs,pairs);
         const aged=cs.map((c,j)=>k[j]?pending(0,k[j],phase):c[0]?[c[0],c[1]+1,c[2],c[3]]:c);
         const f=finish(aged[0],0),g=finish(aged[1],1),d=f[0].d*g[0].d,M=new Map();
         for(const x of f)for(const y of g){
           const cells=[x.cell,y.cell];ok(cells.reduce((v,c)=>v+used(c),0)<=S.capacity,"successor capacity");
           if(x.expire||y.expire)stats.expiry_branches++;
           const v=insert({phase:nt,cells});M.set(v,(M.get(v)||0)+x.w*y.w);
         }
         const label=(disc?"D"+disc+";":"")+(a||b?"A"+a+b:"WAIT");
         push(label,[1,2*pairs,a+b,0,Number(!!(disc&1))+Number(!!(disc&2))],[...M],d);
         if(disc)stats.discard_actions++;if(a===2||b===2)stats.multiplex_actions++;
       }
     }
     ok(row.length>0,"nonempty actions");ok(V.length<=1000,"state budget");
   }
   const terminal=V.length;V.push({terminal:true});actions.push([]);
   for(const row of actions)for(const a of row)for(const out of a.out)if(out[0]===-1)out[0]=terminal;
   stats.states=V.length;return {n:V.length,start,V,actions,S,tariff:t,stats};
 }
 function support(g,allowed=null){
   const terminal=g.n-1,seen=new Set([terminal]),pi=Array(g.n).fill(-1);
   let change=true;while(change){change=false;for(let u=0;u<terminal;u++)if(!seen.has(u)){
     const ids=allowed?allowed[u]:g.actions[u].map((_,i)=>i);
     const a=ids.find(i=>g.actions[u][i].out.some(([v])=>seen.has(v)));
     if(a!==undefined){seen.add(u);pi[u]=a;change=true;}
   }}return {pi,proper:seen.size===g.n,seen};
 }
 function winning(g){
   let C=new Set(Array.from({length:g.n},(_,i)=>i)),layers=[];
   for(;;){
     const safe=g.actions.map((as,u)=>as.flatMap((a,i)=>C.has(u)&&a.out.every(([v])=>C.has(v))?[i]:[]));
     const reach=support(g,safe).seen,removed=[...C].filter(u=>!reach.has(u));
     if(!removed.length)return {W:[...C].sort((a,b)=>a-b),safe,layers};
     layers.push(removed);C=reach;
   }
 }
 function verifyWinning(g,w){
   const t=g.n-1;let C=new Set(Array.from({length:g.n},(_,i)=>i));
   for(const layer of w.layers){
     const B=new Set(layer);
     if(!B.size||B.size!==layer.length||B.has(t)||layer.some(u=>!C.has(u)))return false;
     const N=new Set([...C].filter(u=>!B.has(u)));
     for(const u of B)for(const a of g.actions[u])if(a.out.every(([v])=>C.has(v))&&a.out.some(([v])=>N.has(v)))return false;
     C=N;
   }
   if(JSON.stringify([...C].sort((a,b)=>a-b))!==JSON.stringify(w.W))return false;
   const safe=g.actions.map((as,u)=>as.flatMap((a,i)=>C.has(u)&&a.out.every(([v])=>C.has(v))?[i]:[]));
   return JSON.stringify(safe)===JSON.stringify(w.safe)&&support(g,safe).seen.size===C.size;
 }
 function restrict(g,w){
   ok(w.W.includes(g.start),"winning root");const ids=w.W,M=new Map(ids.map((u,i)=>[u,i]));
   return {...g,n:ids.length,start:M.get(g.start),V:ids.map(u=>g.V[u]),actions:ids.map(u=>w.safe[u].map(i=>({...g.actions[u][i],out:g.actions[u][i].out.map(([v,p])=>[M.get(v),p])}))),original:g.stats.states};
 }
 function spec(name,phases,life,capacity,multiplex,discard=true){return {name,phases,life,capacity,multiplex,discard};}
 function specs(){return [
    spec("immediate-single",[[[1,2,0],[1,2,0]]],3,2,1),
    spec("immediate-multiplex",[[[1,2,0],[1,2,0]]],3,3,2),
    spec("delayed-multiplex",[[[1,2,1],[1,2,1]]],3,3,2),
    spec("short-life",[[[1,2,1],[1,2,1]]],2,3,2),
    spec("phase-skew",[[[1,2,0],[1,4,1]],[[3,4,1],[1,2,0]]],3,3,2),
    spec("phase-skew-no-discard",[[[1,2,0],[1,4,1]],[[3,4,1],[1,2,0]]],3,3,2,false),
    spec("delay-expiry-impossible",[[[1,2,2],[1,2,0]]],2,3,2)
 ];}
 return {build,support,winning,verifyWinning,restrict,spec,specs};
}
if(typeof module!=="undefined")module.exports={main};
