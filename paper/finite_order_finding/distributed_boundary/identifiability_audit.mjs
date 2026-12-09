// Generic state-fidelity identifiability audit. Node.js, no dependencies.
function run(){
 const ck=(ok,m)=>{if(!ok)throw Error(m)},sum=a=>a.reduce((s,x)=>s+x,0),tol=3e-7,fmt=x=>Number(x.toFixed(8)),threshold=.9;
 const counts={matched_fixtures:0,extra_fixtures:0,oracle_checks:0,endpoint_checks:0,endpoint_population_checks:0,endpoint_star_checks:0,endpoint_overlap_checks:0};
 const agg={old:{accept:0,reject:0,ambiguous:0,width:0,high_accept:0,low_reject:0},sharp:{accept:0,reject:0,ambiguous:0,width:0,high_accept:0,low_reject:0}};
 const rows=[];let maxErr=0;
 function err(a,b,m){const e=Math.abs(a-b);maxErr=Math.max(e,maxErr);ck(e<tol,m+": "+e)}
 function sharp(p,d,c){
  const a=p.map(Math.sqrt),R=a.length,anchor=Math.sqrt(d[0]),x=d.map((di,i)=>i===0?anchor:anchor>0?c[i-1]/(2*anchor):0);
  const r=d.map((di,i)=>{const u=di-x[i]*x[i];ck(u>=-1e-12,"valid measured data");return Math.sqrt(Math.abs(u)<1e-15?0:Math.max(0,u))});
  const b=sum(a.map((v,i)=>v*x[i])),l=a.map((v,i)=>v*r[i]),hi=sum(l),lo=Math.max(0,2*Math.max(...l)-hi);
  return {L:b*b+lo*lo,U:b*b+hi*hi,x,l,r,b,lo,hi};
 }
 function endpoint(p,d,c,o,t){
  // Construct a planar polygon with prescribed resultant norm, by choosing
  // feasible prefix lengths and reconstructing successive triangle angles.
  const l=o.l,R=l.length,hi=[0],lo=[0];let mx=0;
  for(let i=0;i<R;i++){hi.push(hi[i]+l[i]);mx=Math.max(mx,l[i]);lo.push(Math.max(0,2*mx-hi[i+1]))}
  const pref=Array(R+1).fill(0);pref[R]=t;
  for(let i=R;i>=1;i--){
   const left=Math.max(lo[i-1],Math.abs(pref[i]-l[i-1])),right=Math.min(hi[i-1],pref[i]+l[i-1]);
   ck(left<=right+tol,"triangle feasibility");
   pref[i-1]=(left+right)/2;
  }
  let vx=0,vy=0;const vectors=[];
  for(let i=0;i<R;i++){
   const h=Math.hypot(vx,vy),len=l[i];let wx=0,wy=0;
   if(len>1e-15){
    if(h<1e-12){wx=len;wy=0}
    else{
     const z=Math.max(-1,Math.min(1,(pref[i+1]**2-h*h-len*len)/(2*h*len))),w=Math.sqrt(Math.max(0,1-z*z));
     wx=len*(z*vx-w*vy)/h;wy=len*(z*vy+w*vx)/h;
    }
   }
   vx+=wx;vy+=wy;
   err(Math.hypot(vx,vy),pref[i+1],"prefix norm");
   vectors.push([o.x[i],wx/Math.sqrt(p[i]),wy/Math.sqrt(p[i])]);
  }
  const dot=(u,v)=>sum(u.map((x,i)=>x*v[i]));
  for(let i=0;i<R;i++){
   err(dot(vectors[i],vectors[i]),d[i],"population");counts.endpoint_population_checks++;
   if(i>0){err(2*dot(vectors[0],vectors[i]),c[i-1],"star");counts.endpoint_star_checks++}
  }
  let overlap=0;for(let i=0;i<R;i++)for(let j=0;j<R;j++)overlap+=Math.sqrt(p[i]*p[j])*dot(vectors[i],vectors[j]);
  err(overlap,o.b*o.b+t*t,"endpoint overlap");counts.endpoint_overlap_checks++;counts.endpoint_checks++;
  return overlap;
 }
 function record(R,profile,name,p,d,c,F,matched){
  const o=sharp(p,d,c);
  const T=sum(p.map((v,i)=>Math.sqrt(v*d[i]))),B=Math.sqrt(p[0])*d[0]+sum(c.map((v,i)=>Math.sqrt(p[i+1])*v/2));
  const oldL=d[0]>0?B*B/d[0]:0,oldU=T*T-2*sum(c.map((v,i)=>Math.sqrt(p[0]*p[i+1])*(Math.sqrt(d[0]*d[i+1])-v/2)));
  ck(o.L>=oldL-tol&&o.U<=oldU+tol&&o.L<=F+tol&&F<=o.U+tol,"sharp interval contains truth and refines old");
  counts.oracle_checks++;
  endpoint(p,d,c,o,o.lo);endpoint(p,d,c,o,o.hi);
  const decision=(L,U)=>L>=threshold-1e-12?"accept":U<threshold-1e-12?"reject":"ambiguous";
  const oldD=decision(oldL,oldU),newD=decision(o.L,o.U);
  if(matched){counts.matched_fixtures++;for(const [g,l,u,ds] of [[agg.old,oldL,oldU,oldD],[agg.sharp,o.L,o.U,newD]]){
   g[ds]++;g.width+=Math.max(0,u-l);g.high_accept+=+(ds==="accept"&&F>=threshold-1e-12);g.low_reject+=+(ds==="reject"&&F<threshold-1e-12);
  }}else counts.extra_fixtures++;
  rows.push({R,profile,fixture:name,matched,truth:F===null?null:fmt(F),old:[fmt(oldL),fmt(oldU)],sharp:[fmt(o.L),fmt(o.U)],old_decision:oldD,sharp_decision:newD});
 }
 for(const R of [4,8,16]){
  for(const [profile,a] of Object.entries({flat:Array(R).fill(1),ramp:Array.from({length:R},(_,i)=>i+1),concentrated:Array.from({length:R},(_,i)=>i===0?R:1)})){
   const A=sum(a.map(x=>x*x)),p=a.map(x=>x*x/A);
   for(const name of ["ideal","dephase25","leakage25","reversed","split_flip","missing_anchor","full_leakage"]){
    const b=name==="reversed"?a.slice().reverse():name==="missing_anchor"?a.map((v,i)=>i===0?0:v):a.slice(),B=sum(b.map(x=>x*x)),s=name==="leakage25"?.75:name==="full_leakage"?0:1;
    const d=b.map(x=>s*x*x/B);
    const C=(i,j)=>i===j?1:name==="dephase25"?.75:name==="split_flip"?((i<R/2)===(j<R/2)?1:-1):1;
    const F=sum(p.map((v,i)=>sum(p.map((w,j)=>Math.sqrt(v*w*d[i]*d[j])*C(i,j)))));
    const c=Array.from({length:R-1},(_,k)=>2*Math.sqrt(d[0]*d[k+1])*C(0,k+1));
    record(R,profile,name,p,d,c,F,true);
   }
  }
 }
 // Explicit ambiguity controls: same populations and anchor entries with
 // residual vectors that can have aligned or mutually cancelling sums.
 for(const R of [4,8,16,32,64])for(const q of [0,.25,.5,.75,1]){
   const p=Array(R).fill(1/R),d=p.slice(),c=Array(R-1).fill(2*q/R);
   const F=((1+(R-1)*q)**2+(R-1)*(1-q*q))/(R*R);
   record(R,"flat","anchor_correlation_"+q,p,d,c,F,false);
 }
 const result={scope:"Generic density-state measurement identifiability only, ideal exact expectation inputs, no device or cryptographic operations",threshold,counts,max_endpoint_error_rounded:fmt(maxErr),matched_summary:Object.fromEntries(Object.entries(agg).map(([k,g])=>[k,{...g,width:undefined,mean_width:fmt(g.width/counts.matched_fixtures)}])),rows};
 return result;
}
process.stdout.write(JSON.stringify(run(),null,2)+'\n');
