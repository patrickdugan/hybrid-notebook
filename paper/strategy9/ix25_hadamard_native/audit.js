"use strict";
function makeAudit(){
 const ok=(b,m)=>{if(!b)throw Error(m)};
 const C=(r=0,i=0)=>[r,i],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],conj=a=>[a[0],-a[1]],scale=(a,s)=>[a[0]*s,a[1]*s],abs=a=>Math.hypot(...a),ex=t=>[Math.cos(t),Math.sin(t)],arg=a=>Math.atan2(a[1],a[0]),norm=a=>Math.sqrt(a.reduce((s,x)=>s+abs(x)**2,0)),dot=(a,b)=>a.reduce((s,x,i)=>add(s,mul(conj(x),b[i])),C());
 let checks=0,maxError=0;
 function near(a,b,msg){const e=typeof a==="number"?Math.abs(a-b):norm(a.map((x,i)=>add(x,scale(b[i],-1))));checks++;maxError=Math.max(e,maxError);ok(e<2e-10,msg+" "+e)}
 const H=1/Math.sqrt(2);
 function G(g,q,theta=0,controls=[]){return {g,q,theta,controls}}
 const phase=(t,cs=[])=>G("phase",-1,t,cs);
 const attach=(gs,cs)=>gs.map(g=>({...g,controls:[...g.controls,...cs]}));
 const shift=(gs,k)=>gs.map(g=>({...g,q:g.q<0?g.q:g.q+k,controls:g.controls.map(([i,b])=>[i+k,b])}));
 function matrix(g,t){
  if(g==="h")return [[C(H),C(H)],[C(H),C(-H)]];
  if(g==="x")return [[C(),C(1)],[C(1),C()]];
  if(g==="y")return [[C(),C(0,-1)],[C(0,1),C()]];
  if(g==="ry"){const c=Math.cos(t/2),s=Math.sin(t/2);return [[C(c),C(-s)],[C(s),C(c)]]}
  if(g==="p")return [[C(1),C()],[C(),ex(t)]];
  throw Error("matrix "+g);
 }
 function run(n,gates,initial=0){
  let a=typeof initial==="number"?Array.from({length:2**n},(_,i)=>C(Number(i===initial))):initial.map(x=>x.slice());
  for(const g of gates){
   ok(new Set(g.controls.map(c=>c[0])).size===g.controls.length&&!g.controls.some(c=>c[0]===g.q),"invalid controls");
   const pass=i=>g.controls.every(([q,b])=>((i>>q)&1)===b);
   if(g.g==="phase"){a=a.map((z,i)=>pass(i)?mul(z,ex(g.theta)):z);continue}
   const m=matrix(g.g,g.theta),b=1<<g.q;
   for(let i=0;i<a.length;i++)if(!(i&b)&&pass(i)){
    const x=a[i],y=a[i|b];a[i]=add(mul(m[0][0],x),mul(m[0][1],y));a[i|b]=add(mul(m[1][0],x),mul(m[1][1],y));
   }
  }
  return a;
 }
 const inverse=gs=>gs.slice().reverse().map(g=>({...g,theta:-g.theta}));
 const measure=(a,q)=>a.reduce((s,x,i)=>s+(!(i&(1<<q))?abs(x)**2:0),0);
 const yw=q=>[G("p",q,-Math.PI/2),G("h",q)];
 const uniform=[G("h",0),G("h",1)];
 const eta=[G("ry",1,2*Math.asin(Math.sqrt(5/6))),G("ry",0,Math.PI/2),G("ry",0,Math.atan(-3)-Math.PI/4),G("x",0,0,[[1,1]]),G("ry",0,-Math.atan(-3)+Math.PI/4),G("x",0,0,[[1,1]]),phase(Math.PI)];
 const omega=t=>add(ex(t),C(-1));
 function prepPair(theta,small){
  const z=scale(add(C(3),ex(theta)),1/4),beta=scale(omega(theta),Math.sqrt(3)/4),r=abs(z),alpha=abs(beta),zp=arg(z),bp=arg(beta);
  const exact=small?[G("ry",0,2*Math.atan2(alpha,r)),G("p",0,bp-zp),phase(zp)]:[...uniform,phase(theta,[[0,1],[1,1]])];
  const proxy=small?[phase(zp)]:[...uniform,phase(zp)];
  const defect=small?[G("x",0),phase(bp)]:[...eta,phase(bp)];
  return {z,beta,r,alpha,exact,proxy,defect,n:small?1:2};
 }
 function tagged(p,which,mixture){
  const tag=p.n,sel=p.n+1,gs=[];
  if(mixture)gs.push(G("ry",sel,2*Math.atan(Math.sqrt(p.r))));
  gs.push(G("h",tag));
  if(mixture){
   gs.push(...attach(p.exact,[[tag,0],[sel,0]]),...attach(p.proxy,[[tag,0],[sel,1]]));
  }else gs.push(...attach(p[which],[[tag,0]]));
  gs.push(...attach(p.defect,[[tag,1]]),G("y",0,0,[[tag,1]]),G("h",tag));
  return {n:p.n+(mixture?2:1),flag:tag,gates:gs};
 }
 function amplified(a,k){
  const gs=a.gates.slice();
  for(let i=0;i<k;i++)gs.push(phase(Math.PI,[[a.flag,0]]),...inverse(a.gates),phase(Math.PI,Array.from({length:a.n},(_,j)=>[j,0])),...a.gates);
  return gs;
 }
 function logicalCosts(gs){
  const hist={};for(const g of gs){const key=g.g+"_"+g.controls.length;hist[key]=(hist[key]||0)+1}
  return {instructions:gs.length,controlledInstructions:gs.filter(g=>g.controls.length).length,maxControls:Math.max(0,...gs.map(g=>g.controls.length)),byGateAndControlCount:hist};
 }
 function addArm(r,name,a,expected,scaleValue,offset,theta,powers){
  near(norm(run(a.n,a.gates)),1,"unit norm "+name);
  near(measure(run(a.n,a.gates),a.flag),expected,"flag formula "+name);
  near(offset+scaleValue*expected,0.5+Math.sin(theta)/4,"reconstruction "+name);
  const columns=[];
  for(let i=0;i<2**a.n;i++){
   const col=run(a.n,a.gates,i);near(run(a.n,inverse(a.gates),col),Array.from({length:2**a.n},(_,j)=>C(Number(i===j))),"inverse all columns");
   columns.push(col);
  }
  const perPower=powers.map(k=>{
   const gs=amplified(a,k),prob=measure(run(a.n,gs),a.flag),ref=Math.sin((2*k+1)*Math.asin(Math.sqrt(Math.max(0,Math.min(1,expected)))))**2;
   near(prob,ref,"amplification law "+name);
   return {k,flagProbability:prob,preparationCalls:2*k+1,logical:logicalCosts(gs)};
  });
  r.arms.push({name,n:a.n,flag:a.flag,preparation:a.gates,columns,expectedFlag:expected,estimateOffset:offset,estimateScale:scaleValue,variancePerShot:scaleValue**2*expected*(1-expected),perPower});
 }
 function campaign(){
  const out={schema:"ix25-two-cell-residual-v1",qpuSeconds:0,scope:"Synthetic public phase-mask and Pauli observable, ideal CPU gate-list verification; no EC or native hardware claim.",cases:[],partition:[],large:[]};
  const s=1/Math.sqrt(3),U=Array.from({length:4},()=>C(1/2)),E=[-1,-1,-1,3].map(x=>C(x/(2*Math.sqrt(3))));
  near(run(2,eta),E,"IX24 defect recipe");
  const embed=v=>U.map((u,i)=>add(mul(u,v[0]),mul(E[i],v[1])));
  const Y=[G("y",0)];
  near([dot(U,run(2,Y,U)),dot(U,run(2,Y,E)),dot(E,run(2,Y,U)),dot(E,run(2,Y,E))],[C(),C(0,-s),C(0,s),C()],"compressed reflection");
  for(const [label,t] of [["zero",0],["plus_pi_over_8",Math.PI/8],["minus_pi_over_8",-Math.PI/8],["pi_over_2",Math.PI/2],["pi",Math.PI]]){
   const f=prepPair(t,false),q=prepPair(t,true),p=.5+Math.sin(t)/4,R=(1+f.r)*f.alpha/2;
   near(run(2,f.exact),embed(run(1,q.exact)),"compressed exact state");
   near(run(2,f.proxy),embed(run(1,q.proxy)),"compressed proxy");
   if(f.alpha>1e-13)near(run(2,f.defect),embed(run(1,q.defect)),"compressed defect");
   const r={label,theta:t,p,R,compressedR:R*s,arms:[]};
   const fullDirect={n:2,flag:0,gates:[...f.exact,...yw(0)]},smallDirect={n:1,flag:0,gates:[...q.exact,...yw(0)]};
   addArm(r,"direct_ambient",fullDirect,p,1,0,t,[0,1,2]);
   addArm(r,"direct_quotient",smallDirect,.5+(p-.5)/s,s,(1-s)/2,t,[0,1,2]);
   if(f.alpha>1e-13){
    const m=(p-.5)/R,hm=(1+m)/2,hq=(1+m/s)/2;
    addArm(r,"coherent_ambient",tagged(f,"",true),hm,2*R,.5-R,t,[0,1,2]);
    addArm(r,"coherent_quotient",tagged(q,"",true),hq,2*R*s,.5-R*s,t,[0,1,2]);
    const w=[1/(1+f.r),f.r/(1+f.r)];
    r.separateBranches={weights:w,arms:[]};
    for(const [name,pair,lambda] of [["ambient",f,1],["quotient",q,s]]){
     const a=tagged(pair,"exact",false),b=tagged(pair,"proxy",false);
     const h0=measure(run(a.n,a.gates),a.flag),h1=measure(run(b.n,b.gates),b.flag);
     near(.5+R*lambda*(2*(w[0]*h0+w[1]*h1)-1),p,"separate mixture");
     for(const [i,x] of [a,b].entries())r.separateBranches.arms.push({name:name+"_"+i,n:x.n,flag:x.flag,preparation:x.gates,expectedFlag:i?h1:h0,logical:logicalCosts(x.gates)});
     const v0=h0*(1-h0),v1=h1*(1-h1);
     const equalAllocationVariance=(2*R*lambda)**2*2*(w[0]**2*v0+w[1]**2*v1);
     const optimalAllocationVariance=(2*R*lambda)**2*(w[0]*Math.sqrt(v0)+w[1]*Math.sqrt(v1))**2;
     r.separateBranches[name]={equalAllocationVarianceTimesTotalShots:equalAllocationVariance,optimalAllocationVarianceTimesTotalShots:optimalAllocationVariance};
    }
    // Deliberate phase corruption on the normalized defect branch, including the quotient.
    for(const pair of [f,q]){const a=tagged({...pair,defect:[...pair.defect,phase(Math.PI)]},"",true);const bad=measure(run(a.n,a.gates),a.flag);const lam=pair.n===1?s:1;near(.5+R*lam*(2*bad-1),1-p,"dropped phase regression")}
   }
   out.cases.push(r);
  }
  // Arbitrary two-cell sets, verify the compressed Pauli-Y coefficient by independent dense sums.
  let seed=25061206;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>16};
  for(let n=1;n<=6;n++){
   const N=2**n,sets=n<=3?Array.from({length:2**N-2},(_,i)=>Array.from({length:N},(_,j)=>((i+1)>>j)&1)):Array.from({length:48},()=>{const a=Array.from({length:N},()=>rnd()&1);a[0]=0;a[N-1]=1;return a});
   let count=0,max=0,zeros=0;
   for(const bits of sets){const c=bits.reduce((a,b)=>a+b,0),u=Array.from({length:N},()=>C(1/Math.sqrt(N))),eta=bits.map(v=>C(v?Math.sqrt((N-c)/(N*c)):-Math.sqrt(c/(N*(N-c)))));
    for(let i=0;i<n;i++){
     const diff=bits.reduce((a,v,x)=>a+v*((x>>i)&1?1:-1),0),lambda=diff/Math.sqrt(c*(N-c));
     const yu=run(n,[G("y",i)],u),ye=run(n,[G("y",i)],eta);
     near([dot(u,yu),dot(u,ye),dot(eta,yu),dot(eta,ye)],[C(),C(0,-lambda),C(0,lambda),C()],"count formula");
     for(const t of [.13,-.7,Math.PI]){
      const psi=u.map((v,x)=>bits[x]?mul(v,ex(t)):v),p=.5+dot(psi,run(n,[G("y",i)],psi))[0]/2;
      near(p,.5+diff*Math.sin(t)/N,"general mask acceptance");
     }
     count++;if(!diff)zeros++;max=Math.max(max,Math.abs(lambda));
    }
   }
   out.partition.push({n,sets:sets.length,observableChecks:count,zeroCompressedObservable:zeros,maxRadius:max});
  }
  // Symbolic counts for singleton and dyadic prefix masks; no ambient allocation.
  for(const n of [8,16,32,64,128,256,512]){
   const N=1n<<BigInt(n);
   for(const k of [1,Math.min(n,4),n]){
    const c=N>>BigInt(k); // mask fixes k bits including the Y-measured bit to one
    out.large.push({n,fixedBits:k,ambientDimension:String(N),cellSize:String(c),quotientDimension:2,radiusSquaredNumerator:String(c),radiusSquaredDenominator:String(N-c),acceptanceShiftCoefficientNumerator:String(c),acceptanceShiftCoefficientDenominator:String(N)});
   }
  }
  out.summary={checks,maxError,cases:out.cases.length,arms:out.cases.reduce((a,b)=>a+b.arms.length,0),partitionObservableChecks:out.partition.reduce((a,b)=>a+b.observableChecks,0),largeSymbolicControls:out.large.length};
  return out;
 }
 return {campaign};
}
const fs=require("node:fs"),path=require("node:path");const r=makeAudit().campaign();function cmp(a,b,p="receipt"){if(typeof a==="number"){if(typeof b!=="number"||Math.abs(a-b)>1e-10*Math.max(1,Math.abs(a)))throw Error(p)}else if(a&&typeof a==="object"){if(!b||JSON.stringify(Object.keys(a))!==JSON.stringify(Object.keys(b)))throw Error(p);for(const k of Object.keys(a))cmp(a[k],b[k],p+"."+k)}else if(a!==b)throw Error(p)}if(process.argv.includes("--check"))cmp(r,JSON.parse(fs.readFileSync(path.join(__dirname,"results.json"),"utf8")));console.log(JSON.stringify(r.summary,null,2));
