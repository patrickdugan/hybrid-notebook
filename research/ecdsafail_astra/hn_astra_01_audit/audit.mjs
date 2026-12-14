// HN-ASTRA-01 generic exact negative controls. No dependencies.
function runAudit() {
  const check=(b,m)=>{if(!b)throw Error(m)};
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  function perms(xs) {
    if(!xs.length)return [[]];
    return xs.flatMap((x,i)=>perms(xs.filter((_,j)=>i!==j)).map(p=>[x,...p]));
  }
  const signs=(d,k)=>Array.from({length:d},(_,i)=>((k>>i)&1)?-1:1);
  const matrix=(p,s)=>Array.from({length:p.length**2},(_,i)=>p[i%p.length]===Math.floor(i/p.length)?s[i%p.length]:0);
  const equal=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
  const negate=a=>a.map(x=>-x);
  function gram(a,d) {
    return Array.from({length:d*d},(_,k)=>sum(Array.from({length:d},(_,r)=>a[r*d+Math.floor(k/d)]*a[r*d+k%d])));
  }
  function channelIdentity(a,b,id) {
    for(let i=0;i<id.length;i++)for(let j=0;j<id.length;j++)
      if(a[i]*a[j]+b[i]*b[j]!==2*id[i]*id[j])return false;
    return true;
  }
  const phase=[];
  for(const d of [2,3]){
    const labels=Array.from({length:d},(_,i)=>i), id=matrix(labels,Array(d).fill(1)), neg=negate(id);
    const mats=perms(labels).flatMap(p=>Array.from({length:2**d},(_,k)=>matrix(p,signs(d,k))));
    let pairs=0,gramPass=0,channelPass=0,strictPass=0,channelButNotStrict=0,labelPass=0,labelGramButNotChannel=0;
    for(const a of mats)for(const b of mats){
      pairs++;
      const g=equal(gram(a,d),id)&&equal(gram(b,d),id);
      const ch=channelIdentity(a,b,id);
      const strict=equal(a,id)&&equal(b,id);
      const collinear=[a,b].every(x=>equal(x,id)||equal(x,neg));
      const labelsOK=[a,b].every(x=>equal(x.map(Math.abs),id));
      check(g,"Gram identity failed");
      check(ch===collinear,"rank-one Choi criterion");
      check(!strict||ch,"strict sign must imply channel equality");
      gramPass+=Number(g);channelPass+=Number(ch);strictPass+=Number(strict);
      channelButNotStrict+=Number(ch&&!strict);
      labelPass+=Number(labelsOK);labelGramButNotChannel+=Number(labelsOK&&g&&!ch);
    }
    const expectedPairs=(d===2?8:48)**2;
    check(pairs===expectedPairs&&channelPass===4&&strictPass===1&&channelButNotStrict===3,"phase totals");
    phase.push({dimension:d,signedPermutations:mats.length,pairs,gramPass,channelPass,strictPass,channelButNotStrict,labelPass,labelGramButNotChannel});
  }
  const id=[1,0,0,1],z=[1,0,0,-1];
  check(equal(gram(z,2),id)&&!channelIdentity(id,z,id),"relative phase counterexample");
  check(channelIdentity(id,negate(id),id)&&!equal(negate(id),id),"global sign counterexample");
  let lists=0,zeroSums=0,duplicateUndetected=0;
  for(let n=1;n<=6;n++)for(let k=0;k<2**n;k++){
    const w=signs(n,k),s=sum(w),dup=w.flatMap(x=>[x,x]);
    check(sum(dup)===2*s&&dup.length===2*w.length,"signed multiplicity");
    lists++;zeroSums+=Number(s===0);duplicateUndetected+=Number(sum(dup)===s);
  }
  check(lists===126&&zeroSums===28&&duplicateUndetected===28,"witness totals");
  const w=[1,-1],both=[1,1,-1,-1],one=[1,1,-1];
  check(sum(w)===sum(both)&&w.length!==both.length&&sum(one)===1,"witness cancellation controls");
  const choices=t=>Array.from({length:t+1},(_,lo)=>Array.from({length:3-t},(_,i)=>[lo,t+i])).flat();
  let schedules=0,minPeak=Infinity,maxPeak=0,minArea=Infinity,maxArea=0;
  const trace=["A","B","C"],reserved=["R","S"],support=new Set([...trace,...reserved]).size;
  for(const a of choices(0))for(const b of choices(1))for(const c of choices(2)){
    const iv=[a,b,c];
    check(iv.every(([lo,hi],t)=>lo<=t&&t<=hi),"use not covered");
    const live=Array.from({length:3},(_,t)=>iv.filter(([lo,hi])=>lo<=t&&t<=hi).length);
    const peak=Math.max(...live),area=sum(live);
    check(new Set([...trace,...reserved]).size===support&&trace.length===3,"static ledger changed");
    schedules++;minPeak=Math.min(minPeak,peak);maxPeak=Math.max(maxPeak,peak);
    minArea=Math.min(minArea,area);maxArea=Math.max(maxArea,area);
  }
  check(schedules===36&&support===5&&minPeak===1&&maxPeak===3&&minArea===3&&maxArea===9,"interval totals");
  return {status:"PASS",scope:"generic finite signed maps and abstract resource-label intervals; no cryptographic operations",phase,witness:{lists,zeroSums,duplicateUndetected,original:[1,-1],symmetricDuplicate:[1,1,-1,-1],asymmetricDuplicate:[1,1,-1]},intervals:{schedules,staticSupport:support,slots:trace.length,temporaryLivePeak:[minPeak,maxPeak],temporaryLiveArea:[minArea,maxArea]},newLeanKernelReplay:"NOT_RUN",officialEvaluation:"NOT_RUN",candidate:"NONE"};
}
console.log(JSON.stringify(runAudit(),null,2));
