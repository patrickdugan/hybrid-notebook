"use strict";
// Read-only, fixed-roster analysis of bounded measurement outcomes.
// Each independent circuit contributes its shot mean exactly once per contrast.
function need(x,m){if(!x)throw Error(m)}
const SPEC="hybrid-debugger-scored-v1",COUNTS="hybrid-debugger-scored-counts-v1";
function analyze(spec,data){
 need(spec?.schema===SPEC&&data?.schema===COUNTS,"schema mismatch");
 need(typeof spec.id==="string"&&spec.id.length>0&&data.experimentId===spec.id,"experiment identity");
 need(typeof spec.title==="string"&&spec.title.length<=200,"title");
 need(typeof spec.referenceSource==="string"&&spec.referenceSource.length>0,"reference provenance required");
 need(data.source&&["hardware","synthetic","other"].includes(data.source.kind)&&typeof data.source.label==="string","source");
 need(Number.isFinite(spec.alpha)&&spec.alpha>=1e-9&&spec.alpha<1,"alpha");
 need(Array.isArray(spec.circuits)&&spec.circuits.length>0&&spec.circuits.length<=2048,"circuit roster");
 need(Array.isArray(spec.comparisons)&&spec.comparisons.length>0&&spec.comparisons.length<=4096,"comparison roster");
 need(data.counts&&typeof data.counts==="object"&&!Array.isArray(data.counts),"counts object");
 const means=new Map(),ids=new Set();let shots=0;
 for(const c of spec.circuits){
  need(typeof c.id==="string"&&c.id.length>0&&!ids.has(c.id),"duplicate or invalid circuit");ids.add(c.id);
  need(Number.isInteger(c.bits)&&c.bits>=1&&c.bits<=15,"bit width");
  need(Number.isSafeInteger(c.shots)&&c.shots>0,"prespecified shots");
  const s=c.score;need(s&&["parity","table"].includes(s.kind),"score kind");
  if(s.kind==="table"){
   need(Array.isArray(s.values)&&s.values.length===2**c.bits,"full score table required");
   need(Number.isSafeInteger(s.denominator)&&s.denominator>0&&s.values.every(x=>Number.isSafeInteger(x)&&Math.abs(x)<=s.denominator),"bounded rational score table");
  }else need(typeof s.mask==="string"&&s.mask.length===c.bits&&/^[01]+$/.test(s.mask)&&s.mask.includes("1"),"parity mask");
  need(Object.hasOwn(data.counts,c.id),"missing circuit "+c.id);const a=data.counts[c.id];
  need(a&&typeof a==="object"&&!Array.isArray(a),"count map");
  let n=0,v=0,integer=0n;
  for(const [b,k] of Object.entries(a)){
   need(b.length===c.bits&&/^[01]+$/.test(b)&&Number.isSafeInteger(k)&&k>=0,"invalid raw count");
   n+=k;need(Number.isSafeInteger(n),"shot overflow");
   if(s.kind==="table")integer+=BigInt(k)*BigInt(s.values[parseInt(b,2)]);
   else{let parity=0;for(let i=0;i<b.length;i++)if(s.mask[i]==="1"&&b[i]==="1")parity^=1;v+=parity?-k:k}
  }
  need(n===c.shots,"wrong shot count for "+c.id);
  const numerator=s.kind==="table"?integer:BigInt(v),denominator=BigInt(n)*BigInt(s.kind==="table"?s.denominator:1);
  const mean=Number(numerator)/Number(denominator);
  need(Number.isFinite(mean)&&Math.abs(mean)<=1,"mean out of bounds");shots+=n;need(Number.isSafeInteger(shots),"total shot overflow");
  means.set(c.id,{id:c.id,shots:n,mean,numerator:String(numerator),denominator:String(denominator)});
 }
 need(Object.keys(data.counts).length===ids.size&&Object.keys(data.counts).every(k=>ids.has(k)),"extra circuit");
 const log=Math.log(2*spec.comparisons.length/spec.alpha),seen=new Set(),rows=[];
 for(const t of spec.comparisons){
  need(typeof t.id==="string"&&t.id.length>0&&!seen.has(t.id),"duplicate comparison");seen.add(t.id);
  need(Array.isArray(t.weights)&&t.weights.length>0&&t.weights.length<=ids.size,"weights");
  const used=new Set();let estimate=0,varianceProxy=0;
  for(const w of t.weights){need(means.has(w.circuit)&&!used.has(w.circuit)&&Number.isFinite(w.weight)&&Math.abs(w.weight)<=1e6&&w.weight!==0,"invalid or repeated weight");used.add(w.circuit);const m=means.get(w.circuit);estimate+=w.weight*m.mean;varianceProxy+=w.weight*w.weight/m.shots}
  const a=t.allowance??0,ref=t.reference;
  need(Number.isFinite(a)&&a>=0&&a<=1e6,"allowance");need(ref&&typeof ref.kind==="string"&&Number.isFinite(ref.lo)&&Number.isFinite(ref.hi)&&ref.lo<=ref.hi,"reference interval");
  const halfwidth=Math.sqrt(2*log*varianceProxy)+a,interval=[estimate-halfwidth,estimate+halfwidth];
  rows.push({id:t.id,estimate,halfwidth,interval,reference:ref,residual:estimate-(ref.lo+ref.hi)/2,intersects:interval[0]<=ref.hi&&interval[1]>=ref.lo,allowance:a,zeroIntersects:interval[0]<=0&&interval[1]>=0});
 }
 return {schema:"hybrid-debugger-scored-report-v1",id:spec.id,title:spec.title,source:data.source,referenceSource:spec.referenceSource,alpha:spec.alpha,totalShots:shots,circuitCount:means.size,comparisonCount:rows.length,intersections:rows.filter(x=>x.intersects).length,rows,means:[...means.values()],method:"Fixed family two-sided Hoeffding union bound, independent shots and circuit batches, optional deterministic bias allowance. Reference intervals are supplied, not calculated by the Pauli journal. No across-family confidence guarantee. Historical prediction uncertainty, device drift, and correlated or reused shots are outside the model."};
}
module.exports={SPEC,COUNTS,analyze};
