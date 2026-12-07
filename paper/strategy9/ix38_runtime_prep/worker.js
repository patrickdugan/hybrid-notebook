"use strict";
const fs=require("node:fs"),os=require("node:os"),crypto=require("node:crypto");
const {performance}=require("node:perf_hooks");
const {makeKernels}=require("./kernel");
const now=()=>process.hrtime.bigint();
const ns=(a,b)=>Number(b-a);
const ok=(v,m)=>{if(!v)throw Error(m)};
function measure(fn){const t=now(),value=fn();return {value,ns:ns(t,now())}}
function host(){return {node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model??"unknown",availableParallelism:os.availableParallelism?.()??os.cpus().length}}
function memory(){try{const m=fs.readFileSync("/proc/self/status","utf8").match(/^VmHWM:\s+(\d+)\s+kB/m);if(m)return {peakRssKiB:Number(m[1]),source:"Linux VmHWM"}}catch{}return {peakRssKiB:process.resourceUsage().maxRSS,source:"process.resourceUsage maxRSS (KiB)"}}
function run(spec,mode,quotes){
 const startupToSolveNs=Math.round(performance.now()*1e6);
 const bootstrapNs=Math.round(performance.nodeTiming.bootstrapComplete*1e6);
 const start=now(),cpu=process.cpuUsage(),K=makeKernels(),{ctx,queries}=K.fixture(spec);
 const setupNs=ns(start,now()),epoch=spec.d+":"+spec.family,rows=[],values=[],memo=new Map(),credits=new Map();
 let full=null,spent=0,lower=0,whole=0,disabled=false,quoteViolations=0,empiricalCapViolations=0,controllerNs=0,buildNs=0;
 const addValues=(r,q)=>{ok(200n*r.t<=q.denominator,"radius target");values.push([String(r.v),String(r.t),String(q.denominator)])};
 const direct=q=>K.fastForward(ctx,q.h,q.hn);
 const cached=q=>K.serve(ctx,q.hn,q.hm,j=>full?full[j]:memo.get(j));
 if(mode==="calibrate"){
  const b=measure(()=>K.buildFull(ctx));full=b.value;buildNs=b.ns;
  for(const q of queries){
   const f=measure(()=>direct(q)),g=measure(()=>cached(q)),coord=[];
   for(const j of q.J)coord.push(measure(()=>K.coordinate(ctx,j)).ns);
   ok(f.value.v===g.value.v&&g.value.t>=f.value.t,"calibration equivalence");
   rows.push({key:q.key,F:f.ns,G:g.ns,C:coord});
  }
 }else{
  if(mode==="eager"){const b=measure(()=>K.buildFull(ctx));full=b.value;buildNs=b.ns;spent+=b.ns}
  for(const q of queries){
   const capped=mode.startsWith("capped"),decision=now(),quote=capped?quotes?.queries[q.key]:null;
   let arm="forward",missing=[],planned=0,buy=false;
   if(mode==="forward_audit")arm="audit";
   else if(mode==="eager")arm="full";
   else if(mode==="lazy"){arm="lazy";missing=q.J.filter(j=>!memo.has(j))}
   else if(capped&&!disabled){
    const price=quotes?.epochs[epoch];
    if(quote&&price&&quote.Ghi<=quote.Flo){
     const slack=5*(lower+quote.Flo),safe=x=>4*(spent+x)<=slack;
     missing=full?[]:q.J.filter(j=>!memo.has(j));
     if(full){if(safe(quote.Ghi))arm="full"}
     else if(!missing.length){if(safe(quote.Ghi))arm="lazy"}
     else{
      const cost=missing.length*price.Chi,delta=quote.Flo-quote.Ghi;
      let readyL=true,readyB=true;
      if(mode==="capped_patient"){
       whole=Math.min(price.Bhi,whole+delta);let budget=delta;
       for(const j of missing){const old=credits.get(j)||0,t=Math.min(budget,price.Chi-old);credits.set(j,old+t);budget-=t}
       readyL=missing.every(j=>(credits.get(j)||0)>=price.Chi);readyB=whole>=price.Bhi;
      }
      const b=readyB&&safe(price.Bhi+quote.Ghi),l=readyL&&safe(cost+quote.Ghi);
      if(b&&(!l||mode==="capped_patient"||price.Bhi<=cost)){arm="full";buy=true;planned=price.Bhi}
      else if(l){arm="lazy";planned=cost}
     }
    }
   }
   if(capped)controllerNs+=ns(decision,now());
   let purchaseNs=0;
   if(buy){const b=measure(()=>K.buildFull(ctx));full=b.value;purchaseNs=b.ns}
   if(arm==="lazy"&&missing.length){const b=measure(()=>{for(const j of missing)memo.set(j,K.coordinate(ctx,j))});purchaseNs=b.ns}
   const action=measure(()=>arm==="audit"?K.forward(ctx,q.h,q.hn):arm==="forward"?direct(q):cached(q));
   spent+=purchaseNs+action.ns;buildNs+=purchaseNs;
   const check=now(),violations=[];
   let capViolation=false;
   if(capped){
    if(arm==="forward"){
     lower+=action.ns;
     if(quote&&action.ns<quote.Flo)violations.push("forward_below_lower");
     if(quote&&action.ns>quote.Fhi)violations.push("forward_above_upper");
    }
    else{
     ok(quote,"cached service requires a quote");lower+=quote.Flo;
     if(purchaseNs>planned)violations.push("purchase_above_upper");
     if(action.ns>quote.Ghi)violations.push("cache_service_above_upper");
     if(violations.length)disabled=true;
    }
    if(violations.length)quoteViolations++;
    capViolation=4*spent>5*lower;
    if(capViolation){empiricalCapViolations++;disabled=true}
    controllerNs+=ns(check,now());
   }
   addValues(action.value,q);
   rows.push({key:q.key,arm,serviceNs:action.ns,purchaseNs,plannedPurchaseNs:planned,spentNs:spent,forwardLowerNs:capped?lower:null,disabled,violations,capViolation,wallPrefixNs:ns(start,now())});
  }
 }
 const wallNs=ns(start,now()),usage=process.cpuUsage(cpu);
 // Serialization/hashing excluded from the timed region; process wall is measured by driver.
 const digest=crypto.createHash("sha256").update(JSON.stringify(values.map(x=>[x[0],x[2]]))).digest("hex");
 return {id:spec.id,mode,host:host(),startupToSolveNs,bootstrapNs,setupNs,wallNs,cpuUserUs:usage.user,cpuSystemUs:usage.system,...memory(),controllerNs,buildNs,quoteViolations,empiricalCapViolations,rows,values,digest};
}
if(require.main===module){
 const plan=require("./plan.json"),spec=plan.cases.find(c=>c.id===process.argv[2]);
 ok(spec,"unknown case");const mode=process.argv[3],quotes=process.argv[4]?JSON.parse(fs.readFileSync(process.argv[4],"utf8")):null;
 ok(mode==="calibrate"||plan.modes.includes(mode),"unknown mode");
 if(mode.startsWith("capped"))ok(quotes,"quote file required");
 console.log(JSON.stringify(run(spec,mode,quotes)));
}
module.exports={host,run};
