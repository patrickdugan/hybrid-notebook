"use strict";
// IX-65: charged layer-width checkpoints and optional growth forecast.
const NONE=0xffffffff,MAX=(1n<<63n)-1n;
function assert(x,m){if(!x)throw Error(m)}
function abs(x){return x<0n?-x:x}
function product(p,q,n){let r=0,ph=0;for(let j=0;j<n;j++){const a=(p>>>(2*j))&3,b=(q>>>(2*j))&3;let c;if(!a)c=b;else if(!b)c=a;else if(a===b)c=0;else{c=6-a-b;ph+=(a===1&&b===2||a===2&&b===3||a===3&&b===1)?1:3}r|=c<<(2*j)}return [r,ph&3]}
function zOnly(p,n){for(let j=0;j<n;j++){const x=(p>>>(2*j))&3;if(x===1||x===2)return false}return true}
function check(gates,n,labels){
 assert(Number.isInteger(n)&&n>=1&&n<=15&&gates.length>0&&labels.length>0&&new Set(labels).size===labels.length,"batch dimensions");
 assert(labels.every(x=>Number.isInteger(x)&&x>0&&x<4**n),"nonidentity roster");
 let D=1n;const den=[];
 for(const g of gates){assert(Number.isInteger(g.p)&&g.p>0&&g.p<4**n&&[g.c,g.s,g.d].every(Number.isSafeInteger)&&g.d>0,"rotation");assert(BigInt(g.c)**2n+BigInt(g.s)**2n===BigInt(g.d)**2n,"exact rotation");D*=BigInt(g.d);assert(D<=MAX,"integer range");den.push(D);Object.freeze(g)}Object.freeze(gates);
 return den;
}
function meter(limit,fee){
 assert(Number.isSafeInteger(limit)&&limit>=0&&Number.isSafeInteger(fee)&&fee>=0,"meter");
 return {limit,fee,visits:0,traffic:0,spent:0,take(v,t){const a=v+fee*t;if(this.spent+a>limit)return false;this.visits+=v;this.traffic+=t;this.spent+=a;return true}}
}
// Full exact Gaussian-integer state purchase, including interval publication.
// Same parent visit/traffic convention; publication adds one ledger slot per label.
function stateQuote(gates,n,K,fee=1){
 const L=2**n,q=gates.length*(L*(1+5*fee)+fee)+fee*(2*L+1)+K*(L*(1+4*fee)+5*fee);
 assert(Number.isSafeInteger(q),"state quote");return q;
}
function compile(gates,n,labels,budget,fee=1,opt={}){
 const den=check(gates,n,labels),m=meter(budget,fee),layers=new Array(gates.length);
 let typed=0,peakBytes=0,peakMeta=0,rows=0,edges=0,peakWidth=labels.length,depth=gates.length-1,done=false,leaf=null;
 let current=labels.slice(),next=null,index=null;
 const mode=opt.mode??'none',stateUpper=opt.stateUpper??Number.MAX_SAFE_INTEGER,widths=[labels.length];
 let ratioSum=0,ratioCount=0;
 assert(['none','lower','lower-lite','forecast'].includes(mode),'predictor mode');
 let reason='budget',checkpoints=0,checkpointWork=0,lastLower=null,lastUpper=null,lastForecast=null;
 function memory(){peakBytes=Math.max(peakBytes,typed);peakMeta=Math.max(peakMeta,current.length+(next?.length??0)+(index?.size??0))}
 function result(){return {complete:done,spent:m.spent,visits:m.visits,traffic:m.traffic,rows,edges,peakWidth,peakBytes,peakMeta,depth,leafCount:leaf?.length??0,reason,checkpoints,checkpointWork,widths,lastLower,lastUpper,lastForecast,plan:done?{gates,n,labels,den,layers,leaf,typed,peakBytes,peakMeta,rows,edges}:null}}
 if(!m.take(0,1+labels.length))return result();
 memory();
 for(;depth>=0;depth--){
  const k=current.length,g=gates[depth];
  if(mode!=="none"){
   // Pay the suffix metadata scans and checkpoint arithmetic slots. Width
   // cannot decrease at a Pauli rotation: its one/two-label blocks are disjoint.
   const cost=mode==='lower-lite'?4:depth+1+4;
   if(!m.take(0,cost))return result();
   checkpoints++;checkpointWork+=fee*cost;
   const R=depth+1,L=4**n,lowerRows=R*k;
   let upperRows=0,upperWidth=k,forecastRows=0,forecastWidth=k;
   const rho=ratioCount?ratioSum/ratioCount:1;
   if(mode!=='lower-lite')for(let j=depth;j>=0;j--){
    upperRows+=upperWidth;forecastRows+=forecastWidth;
    if(gates[j].c&&gates[j].s){upperWidth=Math.min(L,2*upperWidth);forecastWidth=Math.min(L,Math.ceil(forecastWidth*rho))}
   }
   // Row visit + 4 descriptor slots + >=3 edge slots + 3 setup slots.
   const minDiscovery=lowerRows*(1+10*fee)+2*fee*R;
   const maxDiscovery=upperRows*(1+13*fee)+2*fee*R;
   const minEval=(rows+lowerRows)*(1+5*fee)+fee*(edges+lowerRows+gates.length+3*k+1+2*labels.length);
   const estDiscovery=Math.ceil(forecastRows*(1+11.5*fee)+2*fee*R);
   lastLower={discovery:minDiscovery,evaluation:minEval};lastUpper=mode==='lower-lite'?null:{discovery:maxDiscovery,rows:upperRows,leaf:upperWidth};lastForecast=mode==='lower-lite'?null:estDiscovery;
   if(minDiscovery>budget-m.spent){reason="lower-probe";return result()}
   if(minEval>stateUpper){reason="lower-eval";return result()}
   if(mode==="forecast"&&ratioCount>=2&&estDiscovery>budget-m.spent){reason="forecast";return result()}
  }
  if(!m.take(0,3*k+1))return result();
  const a={left:new Uint32Array(k),right:new Uint32Array(k),kind:new Int8Array(k)};layers[depth]=a;typed+=9*k;next=[];index=new Map();memory();
  function id(x){let i=index.get(x);if(i===undefined){i=next.length;next.push(x);index.set(x,i);memory()}return i}
  for(let j=0;j<k;j++){
   // Preflight row visit before computing its unsigned dependencies.
   if(!m.take(1,4))return result();
   const p=current[j],[r,ph]=product(g.p,p,n),comm=ph%2===0,l=comm||g.c!==0,h=!comm&&g.s!==0,children=+l+ +h;
   if(!m.take(0,3*children))return result();
   a.left[j]=l?id(p):NONE;a.right[j]=h?id(r):NONE;a.kind[j]=comm?0:ph===1?-1:1;rows++;edges+=children;
  }
  if(!m.take(0,1))return result();
  current=next;next=null;index=null;assert(current.length>=k,'nondecreasing reachable width');widths.push(current.length);if((mode==='lower'||mode==='forecast')&&g.c&&g.s){ratioSum+=current.length/k;ratioCount++}peakWidth=Math.max(peakWidth,current.length);memory();
 }
 leaf=current;done=true;reason='complete';return result()
}
function remaining(plan,fee=1){const q=plan.rows+fee*(5*plan.rows+plan.edges+plan.gates.length+3*plan.leaf.length+1+2*plan.labels.length);assert(Number.isSafeInteger(q),"demand quote");return q}
function contract(plan,budget,fee=1){
 const quote=remaining(plan,fee);assert(quote<=budget,"unaffordable compiled plan");
 const m=meter(budget,fee);let typed=plan.typed,peakBytes=plan.peakBytes,peakMeta=plan.peakMeta;
 const pay=(v,t)=>assert(m.take(v,t),"demand execution quote");
 pay(0,3*plan.leaf.length+1);
 let prev=new BigInt64Array(plan.leaf.length);typed+=prev.byteLength;peakBytes=Math.max(peakBytes,typed);
 for(let j=0;j<prev.length;j++)prev[j]=zOnly(plan.leaf[j],plan.n)?1n:0n;
 for(let i=0;i<plan.gates.length;i++){
  const a=plan.layers[i],k=a.kind.length,g=plan.gates[i],d=BigInt(g.d),c=BigInt(g.c),s=BigInt(g.s);
  pay(0,k);const out=new BigInt64Array(k);typed+=out.byteLength;peakBytes=Math.max(peakBytes,typed);
  for(let j=0;j<k;j++){
   const l=a.left[j],r=a.right[j],kind=a.kind[j];pay(1,4+(l!==NONE?1:0)+(r!==NONE?1:0));
   const x=l===NONE?0n:prev[l],y=r===NONE?0n:prev[r],v=kind===0?d*x:c*x+(kind===1?s:-s)*y;
   assert(abs(v)<=plan.den[i],"compact norm");out[j]=v;
  }
  pay(0,1);typed-=prev.byteLength+9*k;prev=out;plan.layers[i]=null;
 }
 pay(0,2*plan.labels.length);assert(m.spent===quote,"exact plan execution quote");
 return {values:Array.from(prev,String),spent:m.spent,visits:m.visits,traffic:m.traffic,peakBytes,peakMeta,typed};
}
function state(E,gates,n,labels,budget,fee=1){
 const q=stateQuote(gates,n,labels.length,fee);assert(q<=budget,"unaffordable state");
 check(gates,n,labels);
 const v=E.createState(gates,n,labels),values=[];let spent=0;
 for(let i=0;i<labels.length;i++){const r=v.advance(i,q-spent,fee);assert(r.done,"state bound insufficient");values.push(r.value);spent+=r.spent}
 spent+=fee*labels.length;const s=v.snapshot();
 assert(spent===q&&spent===s.visits+fee*(s.graphOps+s.lookups+labels.length),"state exact quote");
 return {values,spent,visits:s.visits,traffic:s.graphOps+s.lookups+labels.length,peakBytes:s.stateBytes,peakMeta:s.statePeakMeta}
}
function offer(gates,n,K,slack,opt){
 const fee=opt.fee??1,st=stateQuote(gates,n,K,fee),policy=opt.policy;
 assert(["state","demand","select"].includes(policy)&&Number.isSafeInteger(slack)&&slack>=0,"offer");
 if(policy==="demand"){return slack>0?{upper:slack,stateUpper:st,probeCap:slack}:null}
 if(st>slack)return null;
 const fraction=opt.fraction??.25;assert(fraction>=0&&fraction<=1,"probe fraction");
 const probeCap=policy==="select"&&n>=(opt.minN??1)?Math.min(Math.floor(fraction*st),slack-st):0;
 return {upper:st+probeCap,stateUpper:st,probeCap}
}
function buy(E,gates,n,labels,ticket,opt){
 const fee=opt.fee??1;
 assert(ticket&&Number.isSafeInteger(ticket.upper)&&ticket.upper>=0&&ticket.stateUpper===stateQuote(gates,n,labels.length,fee),"batch ticket");
 let p=null,decision="state",result=null,planSpent=0,planComplete=false,planRemaining=null,planRows=0,planEdges=0,peakBytes=0,peakMeta=0;
 if(opt.policy==="demand"||ticket.probeCap>0){
  p=compile(gates,n,labels,ticket.probeCap,fee,{mode:opt.predictor??'none',stateUpper:opt.policy==='select'?ticket.stateUpper:Number.MAX_SAFE_INTEGER});planSpent=p.spent;planComplete=p.complete;planRows=p.rows;planEdges=p.edges;peakBytes=p.peakBytes;peakMeta=p.peakMeta;
  if(p.complete){planRemaining=remaining(p.plan,fee);if(planRemaining<=ticket.upper-planSpent&&(opt.policy==="demand"||planRemaining<=ticket.stateUpper)){decision="demand";result=contract(p.plan,ticket.upper-planSpent,fee)}}
 }
 if(!result&&opt.policy!=="demand"){
  // The selector explicitly reserves the complete fallback before discovery.
  assert(ticket.upper-planSpent>=ticket.stateUpper,"lost state reserve");
  if(p?.plan)p.plan=null;
  result=state(E,gates,n,labels,ticket.upper-planSpent,fee);
 }
 if(!result)decision="deferred";
 // Drop abandoned descriptors before state allocation. Report peak logical live
 // typed buffers, with actual allocator/GC memory deliberately unpriced.
 const spent=planSpent+(result?.spent??0),visits=(p?.visits??0)+(result?.visits??0),traffic=(p?.traffic??0)+(result?.traffic??0);
 assert(spent<=ticket.upper&&spent===visits+fee*traffic,"batch ledger");
 if(opt.policy==="select"&&decision!=="deferred")assert(spent<=ticket.stateUpper+ticket.probeCap,"selector regret bound");
 return {decision,values:result?.values??[],spent,visits,traffic,probeSpent:planSpent,probeCap:ticket.probeCap,planComplete:+planComplete,planRemaining,planRows,planEdges,peakBytes:Math.max(peakBytes,result?.peakBytes??0),peakMeta:Math.max(peakMeta,result?.peakMeta??0),stateUpper:ticket.stateUpper,upper:ticket.upper,probeReason:p?.reason??'skipped',checkpoints:p?.checkpoints??0,checkpointWork:p?.checkpointWork??0,widths:p?.widths??[],lastLower:p?.lastLower??null,lastUpper:p?.lastUpper??null,lastForecast:p?.lastForecast??null}
}
function floor(a,b){const q=a/b;return a<0n&&a%b!==0n?q-1n:q}
function interval(num,D,lo,hi){
 const a=BigInt(100-hi),b=BigInt(100-lo),v=[num*a,num*b],l=v[0]<v[1]?v[0]:v[1],h=v[0]>v[1]?v[0]:v[1],unit=1n<<40n,den=D*100n;
 assert(abs(num)<=D,"publication norm");
 return [Number(floor(l*unit,den))/Number(unit),Number(-floor(-h*unit,den))/Number(unit)]
}
module.exports={compile,remaining,contract,stateQuote,state,offer,buy,interval};
