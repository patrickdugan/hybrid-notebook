// ARITH-AMPLIFICATION-12: exact finite component regressions.
// Node/V8, no dependencies. No numerical H/J evaluation for general tensors.
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const mod=(x,n)=>(x%n+n)%n,abs=x=>x<0?-x:x;
function gcd(a,b){while(b){const t=a%b;a=b;b=t}return a}
function rep(x,Q){const a=mod(x,Q);return 2*a>=Q?a-Q:a}
function hi(x,P,Q){return mod((x-rep(x,P))/P,Q/P)}
function upperB(Q,B,X){let C=B+Math.ceil(2*X/Q);while(gcd(C,Q)!==1)C++;return C}
function count(rows,fields){return new Set(rows.map(row=>fields.map(f=>row[f]).join("|"))).size}
let crt=0,decode=0,conditional=0,conditionalLabels=0,circuit=0,circuitLabels=0,homTransfer=0,hiTransfer=0,highCarry=0,leakage=0,wall=0;
for(let Q=2;Q<=14;Q++)for(let B=1;B<=17;B++)if(gcd(Q,B)===1){
 const L=Q*B,seen=new Set();
 for(let a=0;a<L;a++){
  const key=mod(a,Q)+","+mod(a,B);
  assert(!seen.has(key),"CRT injective");seen.add(key);crt++;
 }
 assert(seen.size===L,"CRT surjective");
 for(let X=0;X<=22;X++){
  const C=upperB(Q,B,X),Lp=Q*C;
  assert(Lp>=L+2*X&&gcd(C,Q)===1,"larger periodic box");
  const residuals=new Set();
  for(let v=-X-(L-1);v<=X;v++){
   const z=mod(v,Lp);
   assert(!residuals.has(z),"residual uniquely liftable");residuals.add(z);decode++;
  }
 }
}
// Two-site exact conditional prices. All far-side labels are counted
// as exact tuples, with arbitrary periodic extra copies of old data and a_Q.
for(const Q of [2,3,4,5,7,9])for(const B of [1,2,3,5,7])if(gcd(Q,B)===1)
for(const X of [1,3,8])for(let mode=0;mode<5;mode++){
 const L=Q*B,C=upperB(Q,B,X),rows=[];
 for(let x=-X;x<=X;x++)for(let a=0;a<L;a++){
  const aq=mod(a,Q),b=x-a,bq=mod(b,Q);
  const old=mode===0?0:mode===1?mod(x+aq,3):mode===2?mod(aq*aq+x,4):mode===3?x:aq;
  rows.push({old,a,b,aq,bq});conditionalLabels++;
 }
 for(const [AatD,BatD] of [[true,false],[false,true],[true,true]]){
  const ex=["old",...(AatD?["a"]:[]),...(BatD?["b"]:[])];
  const mq=["old",...(AatD?["aq"]:[]),...(BatD?["bq"]:[])];
  const e=count(rows,ex),m=count(rows,mq);
  const overlap=AatD&&BatD?1:0; // W_union=1, h_U=0.
  assert(e>=m*B,"conditional CRT lower price");
  assert(e<=m*C**(1+overlap),"conditional CRT upper price");conditional++;
 }
}
// Two-stage nonlinear circuit; future modular copies and a periodic
// external read are retained before the first exact attachment.
for(const Q of [2,3,4,5,7])for(const B1 of [1,2,3,5])if(gcd(Q,B1)===1)
for(const B2 of [1,2,3,5])if(gcd(Q,B2)===1)for(let mode=0;mode<4;mode++){
 const L1=Q*B1,L2=Q*B2,rows=[];
 let X2=0;
 for(let x=-2;x<=2;x++)for(let a1=0;a1<L1;a1++){
  const b1=x-a1,x2=(a1+2*b1)**2-x;
  X2=Math.max(X2,abs(x2));
  for(let a2=0;a2<L2;a2++){
   const b2=x2-a2,aq1=mod(a1,Q),aq2=mod(a2,Q),q1=mod(b1,Q),q2=mod(b2,Q);
   const old=mode===0?mod(aq1+aq2,Q):mode===1?mod(aq1*aq2+x,Q):mode===2?x:mod(q1+q2+aq2,3);
   rows.push({old,q1,q2,b1,b2});circuitLabels++;
  }
 }
 const mq=count(rows,["old","q1","q2"]);
 const step1=count(rows,["old","b1","q2"]);
 const ex=count(rows,["old","b1","b2"]);
 const C1=upperB(Q,B1,2),C2=upperB(Q,B2,X2);
 assert(step1>=mq*B1&&step1<=mq*C1,"first conditioned exact attachment");
 assert(ex>=step1*B2&&ex<=step1*C2,"second conditioned exact attachment");
 assert(ex>=mq*B1*B2&&ex<=mq*C1*C2,"whole modular circuit price interval");circuit++;
}
// Exact transfer of a homomorphic read, and exact high-quotient
// transfer on divisible input. All prices below are exact two-site ranks.
for(const q of [2,3,5,7])for(let M=1;M<=2;M++)
for(let R=M+1;R<=M+2;R++){
 const Q=q**R,P=q**M,H=Q/P;
 for(const divisible of [false,true])for(let mode=0;mode<4;mode++){
  const rows=[],xs=[];
  for(let x=0;x<Q;x++)if(!divisible||x%P===0){
   const old=mode===0?0:mode===1?mod(x,3):mode===2?hi(x,P,Q):mod(x*x,5);
   xs.push({old,low:mod(x,P),high:hi(x,P,Q)});
   for(let a=0;a<Q;a++){
    const b=mod(x-a,Q),ha=hi(a,P,Q),hb=hi(b,P,Q),hx=hi(x,P,Q);
    const c=(rep(a,P)+rep(b,P)-rep(x,P))/P;
    assert(Number.isInteger(c)&&abs(c)<=1,"bounded high carry");
    assert(mod(ha+hb+c,H)===hx,"high quotient sum");highCarry++;
    if(divisible&&q%2===1)assert(c===0,"odd balanced divisible carry");
    if(divisible)assert(c===(rep(b,P)+rep(-b,P))/P,"divisible carry determined by b");
    rows.push({old,b,alow:mod(a,P),ahigh:ha});
   }
  }
  assert(count(rows,["old","b","alow"])===Q*count(xs,["old","low"]),"homomorphic transfer exact");homTransfer++;
  const got=count(rows,["old","b","ahigh"]),target=Q*count(xs,["old","high"]);
  if(divisible)assert(got===target,"divisible high transfer exact");
  else assert(got<=3*target&&target<=3*got,"general carry transfer interval");
  hiTransfer++;
 }
}
// True high quotient mask at D, exact residual at D. The independent
// original pad costs log q before attachment and zero afterwards.
for(const q of [3,5,7])for(let M=1;M<=3;M++)
for(const B of [1,2,4,8,11])if(gcd(q,B)===1){
 const P=q**M,Q=P*q,L=Q*B,rows=[];
 for(let p=0;p<q;p++)for(let a=0;a<L;a++){
  const b=P*p-a,ha=hi(a,P,Q);
  assert(mod(ha+hi(b,P,Q),q)===p,"pad decoded from exact residual");
  rows.push({p,ha,b});leakage++;
 }
 assert(count(rows,["ha"])===q&&count(rows,["ha","p"])===q*q,"pre-attachment pad price log q");
 assert(count(rows,["ha","b"])===count(rows,["ha","b","p"]),"post-attachment pad price zero");
}
// Symmetric walls: I=2(sqrt(L_wall^2+4)-L_wall)<=4/L_wall.
// Use exact rational squared inequalities, and geometric/box bounds.
for(let W=2n;W<=256n;W++){
 assert((W*W+2n)**2n>=W*W*(W*W+4n),"wall overlap bound");
 for(let s=-16n;s<=16n;s++)for(let r=-16n;r<=16n;r++){
  const a=(-W*s+2n*(r<0n?-r:r)),b=W*s+2n*(r<0n?-r:r);
  const mm=a<b?a:b,formula=2n*(r<0n?-r:r)-W*(s<0n?-s:s);
  assert((mm>0n?mm:0n)===(formula>0n?formula:0n),"wall overlap profile");
  assert((b>0n?b:0n)>=(s>0n?s:0n),"right child holds D");wall++;
 }
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact integer/rational and two-site label counts",crt,decode,conditional,conditionalLabels,circuit,circuitLabels,homTransfer,hiTransfer,highCarry,leakage,wall,total:crt+decode+conditional+conditionalLabels+circuit+circuitLabels+homTransfer+hiTransfer+highCarry+leakage+wall}));
