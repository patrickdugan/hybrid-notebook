// ARITH-AMPLIFICATION-11. Exact finite component regressions.
// Run node check.mjs. Two-site cardinalities are exact matrix-rank inputs.
// This does not evaluate the spectral functionals of the primary circuit.
const B=BigInt,assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const mod=(x,n)=>(x%n+n)%n,abs=x=>x<0n?-x:x;
const rep=(x,n)=>{const r=mod(x,n);return 2n*r>=n?r-n:r};
const max=(...x)=>x.reduce((a,b)=>a>b?a:b),min=(...x)=>x.reduce((a,b)=>a<b?a:b);
const pos=x=>x>0n?x:0n;
let pad=0,tail=0,carry=0,profile=0,ledger=0,aggregate=0,route=0,permute=0,uniform=0,powerCases=0,powerLabels=0,powerSeparation=0;
function* words(q,n){if(n===0){yield [];return}for(let i=0;i<q;i++)for(const w of words(q,n-1))yield [i,...w]}
function* perms(a){if(!a.length){yield [];return}for(let i=0;i<a.length;i++)for(const p of perms(a.slice(0,i).concat(a.slice(i+1))))yield [a[i],...p]}
function count(rows,fields){return B(new Set(rows.map(x=>fields.map(f=>x[f]).join("|"))).size)}
// Independent uniform y as an extra share, with arbitrary old far-side
// labels, actual z, and high-mask conditioning.
for(const q of [2n,3n,5n])for(let M=1;M<=2;M++)
for(const R of [M+1,M+2]){
 const Q=q**B(M),S=q**B(R-M),K=Q*S,beta=M%2?-Q:Q;
 for(let mode=0n;mode<8n;mode++){
  const rows=[],base=[];
  for(let p=0n;p<q;p++)for(let x=0n;x<q;x++)for(let a=0n;a<3n;a++){
   const old=mode%2n?mod(p+x+a,2n):0n;
   const z=(mode+1n)*(p+q*x)**2n+(a-1n)*(Q+2n)-3n*Q;
   const P=rep(z,Q),Z=mod((z-P)/beta,S);
   base.push({old,p,x,a,P,Z});
   for(let y0=0n;y0<Q;y0++){
    const y=rep(y0,Q)+Q*(mod(y0,3n)-1n);
    const w=y-z,u=rep(w,Q),hi=mod((w-u)/beta,S),full=mod(w,K);
    const c=(y-P-u)/beta;
    assert((y-P-u)%beta===0n&&abs(c)<=3n,"bounded conditional carry");
    assert(hi===mod(c-Z,S),"high target equals carry minus high z");carry++;
    rows.push({old,p,x,a,y,P,Z,u,hi,full,c});
   }
  }
  for(const revealPad of [false,true])for(const revealY of [false,true])for(const withHigh of [false,true]){
   const oldFields=["old",...(revealPad?["p"]:[]),...(withHigh?["Z"]:[])];
   const fields=[...oldFields,...(revealY?["y"]:[])];
   const cBase=count(base,oldFields),cNew=count(base,[...oldFields,"P"]);
   const p0=count(rows,fields),p1=count(rows,[...fields,"u"]);
   assert(p0===cBase*(revealY?Q:1n),"independent y base");
   assert(p1===Q*(revealY?cNew:cBase),"independent-pad rank identity");pad++;
  }
  for(const revealPad of [false,true])for(const revealY of [false,true]){
   const fields=["old",...(revealPad?["p"]:[]),...(revealY?["y"]:[]),"u"];
   const kW=count(rows,[...fields,"hi"]),kZ=count(rows,[...fields,"Z"]),kC=count(rows,[...fields,"c"]);
   const k0=count(rows,fields);
   assert(kC<=7n*k0,"small carry capacity");
   assert(kW<=7n*kZ&&kZ<=7n*kW,"conditional high price differs by bounded carry");tail++;
  }
  const H=count(base,["old","Z"]),J=count(base,["old","p","Z"]);
  const JP=count(base,["old","p","Z","P"]),U=q*H;
  assert(J<=U,"unused pad allowance nonnegative");
  const hFull=count(rows,["old","full"]),jFull=count(rows,["old","p","y","full"]);
  // Joint J vs H excess differs from the unmasked ledger by at most
  // the two bounded-carry factors; low allowance cancels.
  assert(jFull*U<=49n*hFull*q*JP && hFull*q*JP<=49n*jFull*U,"full excess versus two-defect ledger");ledger++;
 }
}
// Exact profile comparisons including both boundary directions and v=0,1.
for(let s=-16n;s<=16n;s++)for(let r=-64n;r<=64n;r++)for(const L of [1n,7n,100n]){
 const a=L*(2n*s-r),b=L*(-3n*s+r),h=max(0n,a,b);
 const F=min(pos(s),pos(2n*s-a),pos(2n*s-b)),g0=min(F,h);
 for(let den=1n;den<=8n;den++)for(let num=0n;num<=den;num++){
  const gv=min(den*F,max(den*h,num*pos(s)));
  assert(gv-den*g0===pos(num*s-den*h),"exact output-copy/prefix cancellation");
  if(s>0n&&2n*s<=r&&r<=3n*s)assert(g0===0n&&gv===num*F,"aperture equality");
  assert(abs(gv-num*F)<=den*F,"collar profile bound");profile++;
 }
}
// High quotient of a sum differs from the sum of individual high
// quotients by an O(A)-alphabet carry, for signed representatives.
for(const q of [2n,3n,5n])for(let M=1;M<=3;M++)for(let A=1;A<=4;A++){
 const Q=q**B(M),beta=M%2?-Q:Q;
 for(const vals of words(7,A)){
  const z=vals.map((v,i)=>(B(v)-3n)*(Q+2n)**B(i+1));
  const sum=z.reduce((x,y)=>x+y,0n);
  const c=(z.reduce((x,y)=>x+rep(y,Q),0n)-rep(sum,Q))/beta;
  assert(abs(c)<=B(A+1),"aggregate carry alphabet");
  const hi=z.reduce((x,y)=>x+(y-rep(y,Q))/beta,0n);
  assert((sum-rep(sum,Q))/beta===hi+c,"aggregate high quotient");aggregate++;
 }
}
// Binary tree routing. Residual dependence goes to a prescribed leaf
// of every subtree; the opposite child is a fresh box label.
function splitTree(x,lo,hi,residual,box,leaf){
 if(hi-lo===1){leaf[lo]=x;return}
 const mid=(lo+hi)>>1,key=lo+":"+hi,a=box[key];
 const left=residual[key]<mid;
 splitTree(left?x-a:a,lo,mid,residual,box,leaf);
 splitTree(left?a:x-a,mid,hi,residual,box,leaf);
}
function nodes(lo,hi){if(hi-lo===1)return [];let mid=(lo+hi)>>1;return [[lo,hi],...nodes(lo,mid),...nodes(mid,hi)]}
for(let n=2;n<=12;n++)for(let discard=0;discard<n;discard++){
 const ns=nodes(0,n),residual={},box={};
 for(const [a,b] of ns){residual[a+":"+b]=a<=discard&&discard<b?discard:a;box[a+":"+b]=B(a*11+b*7-23)}
 const leaf0=[],leaf1=[];splitTree(0n,0,n,residual,box,leaf0);splitTree(37n,0,n,residual,box,leaf1);
 assert(leaf1.reduce((a,b)=>a+b,0n)===37n,"exact routing sum");
 for(let j=0;j<n;j++){assert(leaf1[j]-leaf0[j]===(j===discard?37n:0n),"residual confined to one leaf");route++}
}
// Before final copies, reindex independent branch-I labels at O by pi.
for(const q of [2,3,4])for(let n=2;n<=4;n++){
 const ps=[...perms([...Array(n).keys()])],all=[...words(q,n)];
 for(const pi of ps){
  const encoded=new Set();
  for(const a of all){
   const x=pi.map(i=>a[i]);
   encoded.add(x.join(","));permute++;
  }
  assert(encoded.size===all.length,"permutation of full independent box");
 }
}
// A unit box variable gives full independent prefix/high alphabets.
for(const q of [2n,3n,5n])for(let R=2;R<=4;R++)for(let M=1;M<R;M++){
 const Q=q**B(R),P=q**B(M);
 for(const unit of [1n,-1n])for(let offset=-7n;offset<=7n;offset++){
  const fibres=new Set(),pairs=new Set();
  for(let a=0n;a<Q;a++){
   const z=unit*a+offset,r=rep(z,Q),lo=rep(r,P),hi=mod((r-lo)/P,Q/P);
   fibres.add(mod(z,Q).toString());pairs.add(lo+","+hi);uniform++;
  }
  assert(B(fibres.size)===Q&&B(pairs.size)===Q,"full independent prefix/high alphabet");
 }
}
// Unfiltered-power diagnostic. No universal tag-test claim.
// Count the full w alphabet via union of length-Q intervals, and
// (pad,z) fibres exactly without enumerating the enormous y alphabet.
function unionCount(xs,Q){
 if(!xs.length)return 0n;
 xs=xs.slice().sort((a,b)=>a<b?-1:a>b?1:0);
 let lo=xs[0],hi=lo+Q-1n,total=0n;
 for(const x of xs){if(x>hi+1n){total+=hi-lo+1n;lo=x;hi=x+Q-1n}else hi=max(hi,x+Q-1n)}
 return total+hi-lo+1n;
}
for(const [q,m,A] of [[3,81,1],[3,81,2],[3,81,3],[3,243,4],[5,625,2],[5,625,3],[7,2401,2]]){
 const Q=B(q)**B(m+A),s=q*q-q-1,weights=Array.from({length:A},(_,i)=>B(q)**B(i));
 const powers=Array.from({length:q*q},(_,i)=>B(i)**B(m));
 for(let x=q+1;x<q*q;x++){
  assert(powers[x]>2n*B(s)*B(q)**B(A)*powers[x-1],"largest-base dominance");
  assert(powers[x]>4n*Q,"dominates output window");powerSeparation++;
 }
 const values=[],padZ=new Set(),highGood=new Set(),goodZ=[];
 for(const xs of words(q*q,A)){
  const z=xs.reduce((t,x,i)=>t+weights[i]*powers[x],0n);
  values.push(-z);
  const p=xs.map(x=>x%q).join(",");
  padZ.add(p+"|"+z);
  if(xs.every(x=>x>q)){highGood.add(((z-rep(z,Q))/Q).toString());goodZ.push(z)}
  powerLabels++;
 }
 assert(B(highGood.size)===B(s)**B(A),"distinct high quotients on restricted alphabet");
 goodZ.sort((a,b)=>a<b?-1:a>b?1:0);
 for(let i=1;i<goodZ.length;i++)assert(goodZ[i]-goodZ[i-1]>=Q,"disjoint y-shift windows");
 const H=unionCount(values,Q),J=Q*B(padZ.size);
 assert(H>=Q*B(s)**B(A),"H mask cardinality lower bound");
 assert(J<=Q*B(q)**B(2*A),"J full cardinality upper bound");
 assert(J<H*B(q)**B(A),"negative excess of unfiltered-power model");
 assert(J*B(s)**B(A)<=H*B(q)**B(2*A),"quantitative negative ledger");
 powerCases++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact BigInt and finite-ring/label counts",
 pad,tail,carry,profile,ledger,aggregate,route,permute,uniform,powerCases,powerLabels,powerSeparation,
 total:pad+tail+carry+profile+ledger+aggregate+route+permute+uniform+powerCases+powerLabels+powerSeparation}));
