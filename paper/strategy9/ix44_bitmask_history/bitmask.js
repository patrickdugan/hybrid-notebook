"use strict";
const ok=(v,m)=>{if(!v)throw Error(m)};
const low=n=>n===32?0xffffffff:(2**n-1)>>>0;
// Ranges are in chronological order, with at most two words per linear span.
function spans(s,t,W){
 const out=[];let pos=s%W,remain=t-s;
 ok(remain>0&&remain<=W,"window span");
 while(remain){const w=pos>>>5,b=pos&31,n=Math.min(remain,32-b);out.push([w,(low(b+n)&~low(b))>>>0]);remain-=n;pos=(pos+n)%W}
 return out;
}
function makeMask(d,W,initial){
 ok((W===32||W===64)&&initial.length===d,"dimensions");const words=W/32;
 const mask=new Uint32Array(d*words),old=new Int8Array(d*W),last=new Int32Array(d).fill(-1),prev=new Int32Array(d).fill(-1),next=new Int32Array(d).fill(-1),current=Int8Array.from(initial),ring=Array.from({length:W},()=>[]),memo=new Map();
 let head=-1,t=0,live=0,active=0,memoSlots=0;
 const stats={appends:0,evictions:0,linkWrites:0,queryCandidates:0,wordProbes:0,queryReads:0,rangeQueries:0,zeroNets:0,peakRecords:0,peakActive:0,peakMemo:0,typedBytes:mask.byteLength+old.byteLength+last.byteLength+prev.byteLength+next.byteLength+current.byteLength};
 ok(initial.every((x,i)=>Number.isInteger(x)&&x>=-31&&x<=31&&current[i]===x),"initial bound");
 function unlink(i){const a=prev[i],b=next[i];if(a>=0)next[a]=b;else head=b;if(b>=0)prev[b]=a;prev[i]=next[i]=-1;active--;stats.linkWrites+=4}
 function front(i){prev[i]=-1;next[i]=head;if(head>=0)prev[head]=i;head=i;active++;stats.linkWrites+=4}
 function advance(ep,delta,f){ok(ep===t+1&&ep<=0x7fffffff,"epoch");t=ep;memo.clear();memoSlots=0;const slot=(t-1)%W,w=slot>>>5,bit=(1<<(slot&31))>>>0;
  for(const i of ring[slot]){const p=i*words+w;ok(mask[p]&bit,"expire live bit");mask[p]=(mask[p]&~bit)>>>0;live--;stats.evictions++;if(!mask[i*words]&&(words===1||!mask[i*words+1])){unlink(i);last[i]=-1}}
  const touched=[];for(const [i,x] of delta){ok(Number.isInteger(i)&&i>=0&&i<d&&Number.isInteger(x)&&x!==0&&last[i]!==t,"unique nonzero update");const y=current[i]+x;ok(y>=-31&&y<=31&&y===f[i],"coefficient bound");const p=i*words+w;ok(!(mask[p]&bit),"slot free");old[i*W+slot]=current[i];mask[p]=(mask[p]|bit)>>>0;current[i]=y;if(last[i]>=0)unlink(i);front(i);last[i]=t;touched.push(i);live++;stats.appends++}
  ring[slot]=touched;stats.peakRecords=Math.max(stats.peakRecords,live);stats.peakActive=Math.max(stats.peakActive,active);ok(live<=W*d&&active<=d,"history cap");
 }
 function pending(s,f){if(memo.has(s))return memo.get(s);ok(Number.isInteger(s)&&s<t&&s>=Math.max(0,t-W),"retained epoch");const range=spans(s,t,W),net=[];
  for(let j=head;j>=0&&last[j]>s;j=next[j]){stats.queryCandidates++;let slot=-1;for(const [w,bits] of range){stats.wordProbes++;const x=(mask[j*words+w]&bits)>>>0;if(x){slot=32*w+31-Math.clz32(x&-x);break}}ok(slot>=0,"first later bit");stats.queryReads++;const x=f[j]-old[j*W+slot];if(x)net.push([j,x]);else stats.zeroNets++}
  stats.rangeQueries++;memo.set(s,net);memoSlots+=net.length;stats.peakMemo=Math.max(stats.peakMemo,memoSlots);return net;
 }
 return {advance,pending,window:W,stats};
}
function makeSnapshot(d,W,initial){
 const data=new Int8Array(d*(W+1)),memo=new Map();data.set(initial);let t=0,memoSlots=0;
 const stats={snapshotWrites:d,queryReads:0,rangeQueries:0,peakMemo:0,typedBytes:data.byteLength};
 function advance(ep,delta,f){ok(ep===t+1,"epoch");t=ep;data.set(f,(t%(W+1))*d);stats.snapshotWrites+=d;memo.clear();memoSlots=0}
 function pending(s,f){if(memo.has(s))return memo.get(s);ok(s<t&&s>=Math.max(0,t-W),"retained epoch");const net=[],start=(s%(W+1))*d;for(let i=0;i<d;i++){stats.queryReads++;const x=f[i]-data[start+i];if(x)net.push([i,x])}stats.rangeQueries++;memo.set(s,net);memoSlots+=net.length;stats.peakMemo=Math.max(stats.peakMemo,memoSlots);return net}
 return {advance,pending,window:W,stats};
}
function makeScan(d,W,initial){
 const ring=Array.from({length:W},()=>[]),memo=new Map(),sum=new Int16Array(d),seen=new Uint32Array(d);let t=0,generation=0,memoSlots=0,live=0;
 const stats={appends:0,evictions:0,queryReads:0,rangeQueries:0,rangeBlocks:0,peakRecords:0,peakMemo:0,typedBytes:sum.byteLength+seen.byteLength};
 function advance(ep,delta,f){ok(ep===t+1,"epoch");t=ep;memo.clear();memoSlots=0;const slot=(t-1)%W;live-=ring[slot].length;stats.evictions+=ring[slot].length;ring[slot]=delta;live+=delta.length;stats.appends+=delta.length;stats.peakRecords=Math.max(stats.peakRecords,live)}
 function pending(s,f){if(memo.has(s))return memo.get(s);ok(s<t&&s>=Math.max(0,t-W),"retained epoch");generation=(generation+1)>>>0;if(!generation){seen.fill(0);generation=1}const touched=[];for(let e=s+1;e<=t;e++){stats.rangeBlocks++;for(const [i,x] of ring[(e-1)%W]){stats.queryReads++;if(seen[i]!==generation){seen[i]=generation;sum[i]=0;touched.push(i)}sum[i]+=x}}const net=touched.filter(i=>sum[i]).map(i=>[i,sum[i]]);stats.rangeQueries++;memo.set(s,net);memoSlots+=net.length;stats.peakMemo=Math.max(stats.peakMemo,memoSlots);return net}
 return {advance,pending,window:W,stats};
}
module.exports={makeMask,makeSnapshot,makeScan,spans};
