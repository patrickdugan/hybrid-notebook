// ECDSAFAIL-01: generic signed-basis / ideal instrument audit.
// Run: node audit.mjs. No dependencies, network, or cryptographic circuit execution.
function check(p, msg) { if (!p) throw Error(msg); }
const X=t=>["X",t], CX=(c,t)=>["CX",c,t], CCX=(a,b,t)=>["CCX",a,b,t];
const Z=t=>["Z",t], CZ=(a,b)=>["CZ",a,b], M=(t,z=[],o=[])=>["M",t,z,o];
const bit=(x,t)=>(x>>t)&1;
const meas=p=>p.filter(i=>i[0]==="M").length;
const records=p=>Array.from({length:2**meas(p)},(_,h)=>
  Array.from({length:meas(p)},(_,j)=>bit(h,j)));
const basis=(d,x)=>Array.from({length:d},(_,j)=>+(j===x));
const dot=(a,b)=>a.reduce((s,x,j)=>s+x*b[j],0);

// Mirrors the upstream Boolean run. Phase 0 denotes +, 1 denotes -.
function signed(n,p,h,x,phase=0) {
  let b=Array.from({length:n},(_,t)=>bit(x,t)), k=0;
  for(const i of p) {
    const [op,a,c,d]=i;
    if(op==="X") b[a]^=1;
    else if(op==="CX") b[c]^=b[a];
    else if(op==="CCX") b[d]^=b[a]&b[c];
    else if(op==="M") {
      const m=h[k++]??0;
      phase^=m&b[a]; b[a]=0;
      for(const [q,u,v] of (m?d:c))
        phase^=q==="Z"?b[u]:(b[u]&b[v]);
    } else throw Error("unknown instruction");
  }
  return [b.reduce((x,v,t)=>x+v*2**t,0),phase];
}

// Independent vector implementation. Each M removes a common factor 1/sqrt(2).
// Thus all vector entries and completeness tests can use exact integers.
function numerator(v,p,h) {
  let k=0;
  for(const [op,a,b,c] of p) {
    if(op==="M") {
      const m=h[k++], mask=2**a;
      check(m===0||m===1,"record length");
      let w=v.map((_,j)=>(j&mask)?0:v[j]+(m?-1:1)*v[j|mask]);
      for(const [q,u,s] of (m?c:b)) {
        w=w.map((amp,j)=>((q==="Z"?bit(j,u):bit(j,u)*bit(j,s))?-amp:amp));
      }
      v=w;
    } else {
      // Inverse permutation (all these gates are involutions).
      v=v.map((_,j)=>{
        if(op==="X") return v[j^(2**a)];
        if(op==="CX") return v[j^(bit(j,a)*2**b)];
        if(op==="CCX") return v[j^(bit(j,a)*bit(j,b)*2**c)];
        throw Error("unknown instruction");
      });
    }
  }
  return v;
}
const n=3, d=2**n;
const alphabet=[X(0),X(1),X(2),CX(0,1),CX(1,0),CX(0,2),CX(2,0),
  CCX(0,1,2),M(0),M(1),M(2),M(2,[],[Z(0)]),
  M(2,[],[CZ(0,1)]),M(0,[Z(1)],[Z(2)]),M(1,[CZ(0,2)],[])];
let programs=0, branchRecords=0, signedColumns=0, completenessEntries=0;
function audit(p) {
  programs++;
  const gram=Array.from({length:d},()=>Array(d).fill(0));
  const hs=records(p);
  for(const h of hs) {
    branchRecords++;
    const cols=Array.from({length:d},(_,x)=>numerator(basis(d,x),p,h));
    for(let x=0;x<d;x++) {
      for(const phase of [0,1]) {
        const [y,s]=signed(n,p,h,x,phase);
        const actual=phase?cols[x].map(v=>-v):cols[x];
        check(actual.every((v,j)=>v===(j===y?(s?-1:1):0)),"branch column");
        signedColumns++;
      }
      for(let y=0;y<d;y++) gram[x][y]+=dot(cols[x],cols[y]);
    }
  }
  for(let x=0;x<d;x++) for(let y=0;y<d;y++) {
    check(gram[x][y]===(x===y?hs.length:0),"instrument completeness");
    completenessEntries++;
  }
}
function enumerate(p,depth) {
  audit(p);
  if(depth) for(const i of alphabet) enumerate([...p,i],depth-1);
}
enumerate([],3);
check(programs===3616 && branchRecords===11155,"enumeration coverage");

const good=[CCX(0,1,2),M(2,[],[CZ(0,1)]),CX(0,2),M(2,[],[Z(0)]),CX(0,1)];
const bad=[CCX(0,1,2),M(2),CX(0,2),M(2,[],[Z(0)]),CX(0,1)];
const code=[0,1,2,3], F=x=>x^(bit(x,0)*2);
let validColumns=0, channelMatrixUnits=0, channelEntries=0, prefixGramEntries=0;
for(const h of records(good)) for(const x of code) {
  const v=numerator(basis(d,x),good,h);
  check(v.every((a,j)=>a===+(j===F(x))),"certified toy branch");
  validColumns++;
}
// Channel on all code matrix units (and hence on entangled inputs by linearity).
function channelNumerator(p,x,y) {
  const a=Array.from({length:d},()=>Array(d).fill(0));
  for(const h of records(p)) {
    const v=numerator(basis(d,x),p,h), w=numerator(basis(d,y),p,h);
    for(let j=0;j<d;j++) for(let k=0;k<d;k++) a[j][k]+=v[j]*w[k];
  }
  return a;
}
for(const x of code) for(const y of code) {
  const a=channelNumerator(good,x,y);
  channelMatrixUnits++;
  for(let j=0;j<d;j++) for(let k=0;k<d;k++) {
    check(a[j][k]===(j===F(x)&&k===F(y)?records(good).length:0),"matrix unit");
    channelEntries++;
  }
}
// Every partial history has a scaled-isometric restriction to the code.
for(let t=0;t<=good.length;t++) {
  const p=good.slice(0,t);
  for(const h of records(p)) {
    const v=code.map(x=>numerator(basis(d,x),p,h));
    for(const x of code) for(const y of code) {
      check(dot(v[x],v[y])===+(x===y),"prefix Gram");
      prefixGramEntries++;
    }
  }
}
// Negative controls: correct basis labels do not by themselves protect coherence.
for(const x of code) for(const h of records(bad))
  check(signed(n,bad,h,x)[0]===F(x),"bad basis label");
check(channelNumerator(bad,0,3)[F(0)][F(3)]===0,"missing correction dephases");
check(channelNumerator(good,0,3)[F(0)][F(3)]===4,"corrected coherence");
check(signed(n,[M(0)],[0],0)[0]===signed(n,[M(0)],[0],1)[0],"noninjective branch");
check(dot(numerator(basis(d,0),[M(0)],[0]),numerator(basis(d,1),[M(0)],[0]))===1,
  "individual branch not necessarily isometric");

// Equal Q and T do not bound elapsed memory-time. Generic identity padding.
for(const r of [0,1,2,10]) {
  const p=[CCX(0,1,2),CCX(0,1,2),...Array.from({length:2*r},()=>X(0))];
  check(p.filter(i=>i[0]==="CCX").length===2 && meas(p)===0,"same T/M");
  check(p.length===2+2*r,"padded length");
  for(let x=0;x<d;x++) check(signed(n,p,[],x).join(",")===x+",0","identity padding");
}
const base={q:1899,t:2217386,m:1557928}, record={q:1518,t:2023618,m:1514570};
base.qt=base.q*base.t; record.qt=record.q*record.t;
check(base.qt===4210816014&&record.qt===3071852124,"leaderboard arithmetic");
const drop=k=>100*(base[k]-record[k])/base[k];
const receipt={status:"SOURCE_AUDIT_AND_TOY_REGRESSION_PASS",programs,branchRecords,signedColumns,
  completenessEntries,validColumns,channelMatrixUnits,channelEntries,prefixGramEntries,
  negativeControls:"missing phase correction and noninjective measurement branch passed",
  paddingCases:4,baseline:base,record,percentDecrease:{q:drop("q"),t:drop("t"),m:drop("m"),qt:drop("qt")},
  upstreamLeanReplay:"NOT_RUN",hardware:"NOT_RUN"};
console.log(JSON.stringify(receipt,null,2));
