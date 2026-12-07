"use strict";
// Bounded, exact per-coefficient change history. Input coefficients are integers.
function makeIndex(d, W, initial) {
  const ok=(v,m)=>{if(!v)throw Error(m)};
  ok(Number.isInteger(W)&&W>0&&initial.length===d,"dimensions");
  const q=Array.from({length:d},()=>[]), offset=new Uint32Array(d), last=new Int32Array(d).fill(-1), prev=new Int32Array(d).fill(-1), next=new Int32Array(d).fill(-1);
  const ring=Array.from({length:W},()=>[]), memo=new Map();
  const current=initial.slice(); let head=-1,t=0,live=0,allocated=0,active=0,memoSlots=0;
  const stats={appends:0,evictions:0,linkWrites:0,compactionCopies:0,queryCandidates:0,binaryProbes:0,queryReads:0,rangeQueries:0,zeroNets:0,peakRecords:0,peakAllocated:0,peakActive:0,peakMemo:0};
  function unlink(i){const a=prev[i],b=next[i];if(a>=0)next[a]=b;else head=b;if(b>=0)prev[b]=a;prev[i]=next[i]=-1;stats.linkWrites+=4;active--}
  function front(i){prev[i]=-1;next[i]=head;if(head>=0)prev[head]=i;head=i;active++;stats.linkWrites+=4}
  function advance(ep,delta,f){
    ok(ep===t+1,"consecutive epochs");t=ep;memo.clear();memoSlots=0;
    const slot=(t-1)%W, expired=ring[slot];
    for(const i of expired){const a=q[i],h=offset[i];ok(a[h][0]===t-W,"expiry order");offset[i]++;live--;stats.evictions++;
      if(offset[i]===a.length){allocated-=a.length;q[i]=[];offset[i]=0;unlink(i);last[i]=-1}
      else if(2*offset[i]>=a.length){const b=a.slice(offset[i]);allocated-=offset[i];stats.compactionCopies+=b.length;q[i]=b;offset[i]=0}
    }
    const touched=[];
    for(const [i,x] of delta){ok(Number.isInteger(i)&&i>=0&&i<d&&Number.isSafeInteger(x)&&x!==0,"valid delta");ok(last[i]!==t,"unique coefficient per transition");
      const old=current[i];ok(Number.isSafeInteger(old+x)&&old+x===f[i],"delta agrees with current value");
      if(last[i]>=0)unlink(i);front(i);q[i].push([t,old]);last[i]=t;current[i]+=x;touched.push(i);live++;allocated++;stats.appends++;
    }
    ring[slot]=touched;stats.peakRecords=Math.max(stats.peakRecords,live);stats.peakAllocated=Math.max(stats.peakAllocated,allocated);stats.peakActive=Math.max(stats.peakActive,active);
    ok(live<=W*d&&allocated<=2*live&&active<=d,"bounded history");
  }
  function pending(s,f){
    if(memo.has(s))return memo.get(s);ok(Number.isInteger(s)&&s<t&&s>=Math.max(0,t-W),"valid retained epoch");
    const net=[];let j=head;
    while(j>=0&&last[j]>s){stats.queryCandidates++;const a=q[j];let l=offset[j],r=a.length;
      while(l<r){const m=(l+r)>>1;stats.binaryProbes++;if(a[m][0]<=s)l=m+1;else r=m}
      ok(l<a.length,"first later change exists");stats.queryReads++;const x=f[j]-a[l][1];if(x)net.push([j,x]);else stats.zeroNets++;j=next[j];
    }
    stats.rangeQueries++;memo.set(s,net);memoSlots+=net.length;stats.peakMemo=Math.max(stats.peakMemo,memoSlots);return net;
  }
  return {advance,pending,window:W,stats};
}
module.exports={makeIndex};
