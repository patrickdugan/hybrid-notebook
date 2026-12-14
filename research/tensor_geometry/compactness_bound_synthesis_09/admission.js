"use strict";
// CBS-09: larger exact inverse streams, matched sparse shortcuts and conservative admission.
function main(core){
 const {ok,R,add,sub,mul,cmp,fmt,sum,eqvec,eqmat,meter,ops,inverse,updateRow,rowProper,values}=core;
 function rng(seed){let s=seed>>>0;return m=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)%m;};}
 function row(n,i,kind,rnd){
   const w=Array(n).fill(0);
   // Every row has terminal leakage 1/16, even after any subset of replacements.
   if(kind==="forward"){
     w[i]+=1+rnd(5);if(i+1<n)w[i+1]+=15-w[i];else w[i]+=15-w[i];
   }else if(kind==="ring"){
     w[i]+=1+rnd(4);w[(i+1)%n]+=4+rnd(3);w[(i+2)%n]+=15-w.reduce((s,x)=>s+x,0);
   }else if(kind==="mixing"){
     let left=15;for(let j=0;j<4;j++){const p=1+rnd(left-(4-j));w[rnd(n)]+=p;left-=p;}w[rnd(n)]+=left;
   }else throw Error("kind");
   ok(w.reduce((s,x)=>s+x,0)===15,"leak");
   return w.map(x=>R(x,16));
 }
 function changed(old,next){return old.flatMap((r,i)=>eqvec(r,next[i])?[]:[i]);}
 function estimate(cache,i,next){
   const F=cache.F,n=F.length,ids=cache.rows[i].flatMap((v,j)=>cmp(v,next[j])===0?[]:[j]),support=new Set();let interactions=0,reads=n;
   for(const j of ids)for(let k=0;k<n;k++){reads++;if(F[j][k][0]!==0n){interactions++;support.add(k);}}
   let col=0;for(let j=0;j<n;j++){reads++;if(F[j][i][0]!==0n)col++;}
   // Upper bound on nontrivial rational calls in the parent's sparse row kernel.
   return {upper:n+2*interactions+1+col+2*col*support.size,reads,delta_support:ids.length,column_support:col,right_support:support.size};
 }
 function init(rows,c,m){return {rows:rows.map(r=>r.slice()),c:c.slice(),F:inverse(rows,m)};}
 function scenario(n,kind,seed){
   const rnd=rng(seed),workload=[],rows=Array.from({length:n},(_,i)=>row(n,i,kind,rnd)),c=Array.from({length:n},()=>1+rnd(9));
   workload.push({rows:rows.slice(),c:c.slice(),nominal:0});
   for(const count of [0,1,1,2,4,1,8,1]){
     const pick=new Set();while(pick.size<Math.min(count,n))pick.add(rnd(n));
     for(const i of pick)rows[i]=row(n,i,kind,rnd);
     c[rnd(n)]=1+rnd(9);
     workload.push({rows:rows.slice(),c:c.slice(),nominal:count});
   }
   const warm=meter(true),cold=meter(true),adaptive=meter(true),first=workload[0];
   let W=init(first.rows,first.c,warm),C=init(first.rows,first.c,cold),A=init(first.rows,first.c,adaptive),lastCold=ops(adaptive),oracle=ops(cold),reads=0;
   const entries=[{step:0,changed:0,cold:ops(cold),warm:ops(warm),adaptive:ops(adaptive),admission:"initial"}];
   for(let i=1;i<workload.length;i++){
     const next=workload[i],delta=changed(C.rows,next.rows),a0=ops(adaptive),w0=ops(warm),c0=ops(cold);
     ok(rowProper(next.rows),"positive terminal leakage");
     for(const j of delta)ok(!updateRow(W,j,next.rows[j],next.c[j],warm).singular,"warm row");
     W.c=next.c.slice();
     if(delta.length)C=init(next.rows,next.c,cold);else C.c=next.c.slice();
     let admission="rhs",e=null;
     if(delta.length===1){e=estimate(A,delta[0],next.rows[delta[0]]);reads+=e.reads;admission=e.upper<=lastCold?"warm":"cold";}
     else if(delta.length>1)admission="cold";
     if(admission==="warm"){ok(!updateRow(A,delta[0],next.rows[delta[0]],next.c[delta[0]],adaptive).singular,"adaptive row");ok(ops(adaptive)-a0<=e.upper,"admission bound");}
     else if(admission==="cold"){A=init(next.rows,next.c,adaptive);lastCold=ops(adaptive)-a0;}
     A.c=next.c.slice();
     ok(eqmat(W.F,C.F)&&eqmat(A.F,C.F),"exact inverse parity");
     const v=values(A,0),ref=values(C,0);
     ok(eqvec(v.U,ref.U)&&eqvec(v.W,ref.W)&&eqvec(v.d,ref.d),"RHS parity");
     const z={step:i,nominal_changes:next.nominal,changed:delta.length,cold:ops(cold)-c0,warm:ops(warm)-w0,adaptive:ops(adaptive)-a0,admission,estimate:e,root:fmt(v.U[0])};
     ok(z.adaptive===(admission==="warm"?z.warm:z.cold),"matched arm operation counts");
     oracle+=Math.min(z.warm,z.cold);entries.push(z);
   }
   return {n,kind,seed,initial_inverse_ops:entries[0].cold,updates:entries.length-1,warm_ops:ops(warm),cold_ops:ops(cold),adaptive_ops:ops(adaptive),oracle_ops:oracle,admission_reads:reads,
     warm_admissions:entries.filter(x=>x.admission==="warm").length,cold_admissions:entries.filter(x=>x.admission==="cold").length,rhs_admissions:entries.filter(x=>x.admission==="rhs").length,
     warmWins:entries.slice(1).filter(x=>x.warm<x.cold).length,rows:entries};
 }
 function audit(){
   const rows=[];for(const n of [8,16,32,48])for(const [j,k] of ["forward","ring","mixing"].entries())rows.push(scenario(n,k,0x43533900+n*17+j));
   function summarize(xs){
     const s=k=>xs.reduce((a,x)=>a+x[k],0);
     return {sequences:xs.length,updates:s("updates"),warm:s("warm_ops"),cold:s("cold_ops"),adaptive:s("adaptive_ops"),oracle:s("oracle_ops"),admission_reads:s("admission_reads"),warm_admissions:s("warm_admissions"),cold_admissions:s("cold_admissions"),rhs_admissions:s("rhs_admissions"),warm_wins:s("warmWins")};
   }
   return {status:"CBS09_ADAPTIVE_CACHE_PASS",contract:"fixed policy matrix streams with positive row leakage; sparse rational operation count, no wall-clock claim",rule:"reuse RHS if no changed transition rows; consider warm only for exactly one changed row, if conservative support-count upper bound <= last observed cold inverse work; otherwise rebuild",all:summarize(rows),by_kind:Object.fromEntries(["forward","ring","mixing"].map(k=>[k,summarize(rows.filter(x=>x.kind===k))])),by_size:Object.fromEntries([8,16,32,48].map(n=>[n,summarize(rows.filter(x=>x.n===n))])),rows};
 }
 return {scenario,estimate,audit};
}
if(typeof module!=="undefined"&&require.main===module){
 const core=require("../compactness_bound_synthesis_08/rational.js");console.log(JSON.stringify(main(core).audit()));
}
if(typeof module!=="undefined")module.exports={main};
