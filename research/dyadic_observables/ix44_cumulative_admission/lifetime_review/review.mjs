import {readFileSync} from "node:fs";
function review(s){
 const ck=(x,msg)=>{if(!x)throw Error(msg)};
 const w=s.worker_wall_ns,n=s.service_ns,e=s.lifecycle.eager,r=s.lifecycle.repeat2;
 ck(s.interval_checks===108288&&s.timed_workers===240&&s.reference_workers===40,"receipt dimensions");
 ck(["eager","repeat2","rent","hit"].every(a=>Number.isSafeInteger(w[a])&&w[a]>=n[a]&&n[a]>0),"timing schema");
 const rows=Object.entries(s.case_reports).map(([name,x])=>({name,wall_ratio:x.median_wall_ns.repeat2/x.median_wall_ns.eager,service_ratio:x.median_service_ns.repeat2/x.median_service_ns.eager,batch_ratio:x.median_wall_ns.repeat2/x.median_wall_ns.batch,eager_builds:x.lifecycle.eager.builds,repeat2_builds:x.lifecycle.repeat2.builds,repeat2_fallback_epochs:x.lifecycle.repeat2.fallback_epochs}));
 ck(rows.reduce((a,x)=>a+x.eager_builds,0)===e.builds&&rows.reduce((a,x)=>a+x.repeat2_builds,0)===r.builds,"build totals");
 ck(rows.reduce((a,x)=>a+x.repeat2_fallback_epochs,0)===r.fallback_epochs,"fallback totals");
 const cold=s.cold_wall_ns.hit/s.cold_wall_ns.repeat2,refresh=rows.find(x=>x.name==="full-sparse-refresh");
 ck(w.repeat2/w.eager<=1.05&&cold>=1.15&&refresh.batch_ratio<=1.05&&refresh.repeat2_builds===0,"registered repeat2 gates");
 const budget=1.05*w.eager-w.rent;
 return {interval_checks:s.interval_checks,integer_center_checks:s.integer_center_checks,wall_ratio:w.repeat2/w.eager,native_service_ratio:n.repeat2/n.eager,eager_outside_service_fraction:1-n.eager/w.eager,extra_wall_ns:w.repeat2-w.eager,extra_service_ns:n.repeat2-n.eager,eager_builds:e.builds,repeat2_builds:r.builds,builds_avoided:e.builds-r.builds,build_avoidance_fraction:1-r.builds/e.builds,cold_speedup:cold,actual_quote_ns:s.calibration_wall_ns,max_quote_ns_for_rent_gate:budget,quote_fraction_of_allowance:s.calibration_wall_ns/budget,rows};
}
function roster(){
 const items=[];let id=0;
 for(const [chart,queries] of [["full",2],["mixed",4]])for(const lifetime of [1,2,3,4,5,8,16,32])for(let rep=0;rep<4;rep++){
  const seed=442701+10007*rep+101*id; // fixed, unique roster index; no adaptive choice
  const events=Array.from({length:128},(_,epoch)=>({version:Math.floor(epoch/lifetime),geometry:chart==="mixed"&&epoch%lifetime%8>=4?"dense":"sparse"}));
  items.push({id:`${chart}-life${lifetime}-r${rep}`,side:64,chart,queries,lifetime,rep,seed,events});id++;
 }
 return items;
}
const h=JSON.parse(readFileSync(new URL("../results/local/historical/confirm/summary.json",import.meta.url),"utf8")),f=JSON.parse(readFileSync(new URL("../results/local/fresh/confirm/summary.json",import.meta.url),"utf8"));
const H=review(h),F=review(f),items=roster();
const ck=(b,m)=>{if(!b)throw Error(m)};
ck(items.length===64&&new Set(items.map(x=>x.seed)).size===64,"roster");
ck(items.every(x=>x.events.length===128&&x.events.every((e,i)=>e.version===Math.floor(i/x.lifetime))),"plan consistency");
ck(items.filter(x=>x.lifetime===1).every(x=>x.events.every(e=>e.geometry==="sparse")),"refresh control");
ck(items.filter(x=>x.chart==="mixed"&&x.lifetime===5).every(x=>x.events[4].geometry==="dense"),"first dense boundary");
const checks=items.reduce((s,x)=>s+x.events.length*x.queries*4,0);
const result={source_commit:"5f7bd2782dc135909290316853ee44cb9f995fe0",historical:H,fresh:F,proposed_roster:{streams:items.length,arms:["batch","eager","hit","repeat2"],timed_workers:items.length*4,reference_workers:items.length,planned_intervals:checks,epochs_per_stream:128,seed_count:64},tests:{receipt_validations:"passed both modes",roster_checks:4,status:"passed in JS runtime"},new_benchmarks:false};
console.log(JSON.stringify(result,null,2));
