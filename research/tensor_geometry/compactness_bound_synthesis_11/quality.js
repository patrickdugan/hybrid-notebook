"use strict";
// CBS-11: individually retained pairs and age-conditioned phase-noise fidelity with delayed swap reports.
function main(core){
 const {ok,R,add,sub,mul,div,cmp,fmt,parse}=core;
 const Z=R(0),O=R(1);
 function pow(x,k){let y=O;for(let i=0;i<k;i++)y=mul(y,x);return y;}
 function fidelity(S,a,b){const e=R(...S.error);return div(add(O,pow(sub(O,mul(R(2),e)),a+b+S.report)),R(2));}
 function binom(a,d,k){
   const weights=Array(k+1).fill(0),total=d**k;
   for(let w=0;w<total;w++){let x=w,j=0;for(let i=0;i<k;i++){j+=Number(x%d<a);x=Math.floor(x/d);}weights[j]++;}
   return {d:total,out:weights.flatMap((w,j)=>w?[[j,w]]:[])};
 }
 function keepOptions(xs,discard){
   if(!discard)return [xs.slice()];
   const m=new Map();for(let i=0;i<2**xs.length;i++){const v=xs.filter((_,j)=>i&(1<<j));m.set(v.join(","),v);}
   return [...m.values()];
 }
 function build(S,t=[1,2,3,2,1]){
   ok(S.life>=1&&S.life<=4&&[2,3].includes(S.capacity)&&[1,2].includes(S.channels)&&[1,2].includes(S.retained)&&S.report>=0&&S.report<=3,"spec");
   ok(S.phases.length>=1&&S.phases.length<=2&&S.phases.every(p=>p.length===2&&p.every(([a,d])=>Number.isInteger(a)&&Number.isInteger(d)&&a>=0&&a<=d&&d>=1&&d<=8)),"calendar");
   ok(S.error[0]>=0&&2*S.error[0]<=S.error[1]&&cmp(parse(S.target),R(1,2))>=0&&cmp(parse(S.target),O)<=0,"quality");
   ok(t[0]>=1&&t.every(x=>Number.isSafeInteger(x)&&x>=0),"positive tariff");
   const V=[],actions=[],ids=new Map(),P=S.phases.length;
   function insert(v){const k=JSON.stringify(v);if(!ids.has(k)){ids.set(k,V.length);V.push(v);}return ids.get(k);}
   const start=insert({phase:0,links:[[],[]]}),stats={states:0,actions:0,outcomes:0,quality_rejected:0,quality_allowed:0,report_states:0,retained_multiple_states:0,coin_checks:0,peak_pairs:0};
   for(let u=0;u<V.length;u++){
     const v=V[u],row=[];actions.push(row);
     function push(label,res,d,out){
       ok(out.reduce((s,x)=>s+x[1],0)===d&&out.every(x=>x[1]>0),"mass");
       row.push({label,resources:res,c:res.reduce((a,x,i)=>a+x*t[i],0),d,out});stats.actions++;stats.outcomes+=out.length;
     }
     if(v.report!==undefined){
       stats.report_states++;
       push("REPORT",[1,2,0,0,0],1,[[v.report===1?-1:insert({report:v.report-1}),1]]);continue;
     }
     const L=v.links,phase=v.phase,nt=(phase+1)%P,stored=L[0].length+L[1].length;
     if(L.some(x=>x.length>1))stats.retained_multiple_states++;
     const swapSeen=new Set();
     for(const a of L[0])for(const b of L[1]){
       const key=a+","+b;if(swapSeen.has(key))continue;swapSeen.add(key);
       const F=fidelity(S,a,b);
       if(cmp(F,parse(S.target))<0){stats.quality_rejected++;continue;}
       stats.quality_allowed++;
       push("SWAP("+key+")@"+fmt(F),[1,4,0,1,stored-2],1,[[S.report?insert({report:S.report}):-1,1]]);
     }
     for(const A of keepOptions(L[0],S.discard))for(const B of keepOptions(L[1],S.discard)){
       const kept=A.length+B.length;
       for(let a=0;a<=S.channels;a++)for(let b=0;b<=S.channels;b++){
         if(kept+a+b>S.capacity)continue;
         if((a&&S.phases[phase][0][0]===0)||(b&&S.phases[phase][1][0]===0))continue;
         if(S.retained===1&&((a&&A.length)||(b&&B.length)))continue;
         if(S.retained===2&&(A.length+a>2||B.length+b>2))continue;
         const f=binom(...S.phases[phase][0],a),g=binom(...S.phases[phase][1],b),M=new Map();
         stats.coin_checks+=Number(a>0)+Number(b>0);stats.peak_pairs=Math.max(stats.peak_pairs,kept+a+b);
         const age=x=>x.map(a=>a+1).filter(a=>a<S.life);
         for(const [j,w] of f.out)for(const [k,z] of g.out){
           const x=[...age(A),...Array(j).fill(0)].sort((a,b)=>a-b).slice(0,S.retained),y=[...age(B),...Array(k).fill(0)].sort((a,b)=>a-b).slice(0,S.retained);
           ok(x.length+y.length<=S.capacity,"successor capacity");
           const id=insert({phase:nt,links:[x,y]});M.set(id,(M.get(id)||0)+w*z);
         }
         push("KEEP("+A.join(",")+"|"+B.join(",")+");ATTEMPT"+a+b,[1,2*(kept+a+b),a+b,0,stored-kept],f.d*g.d,[...M]);
       }
     }
     ok(row.length>0&&V.length<=400,"graph budget");
   }
   const terminal=V.length;V.push({terminal:true});actions.push([]);
   for(const as of actions)for(const a of as)for(const x of a.out)if(x[0]<0)x[0]=terminal;
   stats.states=V.length;return {n:V.length,start,V,actions,S,tariff:t,stats};
 }
 function specs(){
   const base={phases:[[[1,2],[3,4]]],life:3,capacity:3,channels:2,retained:1,report:0,error:[0,1],target:"1",discard:true};
   return [
     {...base,name:"keep-one-ideal"},
     {...base,name:"keep-two-ideal",retained:2},
     {...base,name:"keep-one-quality",report:1,error:[1,8],target:"3/4"},
     {...base,name:"keep-two-quality",retained:2,report:1,error:[1,8],target:"3/4"},
     {...base,name:"keep-two-strict",retained:2,report:1,error:[1,8],target:"7/8"},
     {...base,name:"report-too-noisy",retained:2,report:2,error:[1,8],target:"7/8"}
   ];
 }
 function quantumAudit(){
   // Real integer amplitudes for all Bell phase labels and swap outcomes.
   function h(v,q){const w=v.slice(),m=1<<q;for(let i=0;i<v.length;i++)if(!(i&m)){w[i]=v[i]+v[i|m];w[i|m]=v[i]-v[i|m];}return w;}
   function cx(v,q,t){const w=Array(v.length).fill(0);for(let i=0;i<v.length;i++)w[i^(i&(1<<q)?1<<t:0)]=v[i];return w;}
   function z(v,q){return v.map((x,i)=>i&(1<<q)?-x:x);}
   function x(v,q){return v.map((_,i)=>v[i^(1<<q)]);}
   function project(v,q,b){return v.map((a,i)=>((i>>q)&1)===b?a:0);}
   const norm=v=>v.reduce((s,x)=>s+x*x,0);
   let swapBranches=0,parityChecks=0;
   for(let e=0;e<2;e++)for(let f=0;f<2;f++){
     let v=Array.from({length:16},(_,i)=>Number([0,3,12,15].includes(i)));
     if(e)v=z(v,0);if(f)v=z(v,3);v=h(cx(v,1,2),1);
     for(let b=0;b<2;b++)for(let c=0;c<2;c++){
       let w=project(project(v,1,b),2,c);
       ok(4*norm(w)===norm(v),"uniform report independent of errors");
       if(b){w=z(w,0);w=x(w,1);}if(c){w=x(w,3);w=x(w,2);}
       for(let delayError=0;delayError<2;delayError++){
         const a=delayError?z(w,0):w,scale=a[0];
         ok(scale!==0&&a.every((x,i)=>x===scale*(i===0?1:i===9?(-1)**(e^f^delayError):0)),"corrected output parity");
         swapBranches++;
       }
     }
   }
   for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let D=0;D<4;D++)for(const e of [[0,1],[1,8],[1,4]]){
     const k=a+b+D,[p,d]=e;let even=0n,total=0n;
     for(let mask=0;mask<2**k;mask++){
       let pop=0;for(let i=0;i<k;i++)pop+=Number(!!(mask&(1<<i)));
       const w=BigInt(p)**BigInt(pop)*BigInt(d-p)**BigInt(k-pop);total+=w;if(pop%2===0)even+=w;
     }
     ok(total===BigInt(d)**BigInt(k)&&cmp(R(even,total),fidelity({error:e,report:D},a,b))===0,"exact phase parity enumeration");parityChecks++;
   }
   return {swap_error_and_report_branches:swapBranches,phase_parity_checks:parityChecks};
 }
 return {build,specs,fidelity,quantumAudit};
}
if(typeof module!=="undefined")module.exports={main};
