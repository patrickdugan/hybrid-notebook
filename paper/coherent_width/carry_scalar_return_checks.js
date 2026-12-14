"use strict";
// Exact scalar renewal and common-cut signed-cluster certificates.
// Node >=18; no dependencies or new stationary solves.
const ck=(v,m)=>{if(!v)throw Error(m)};
const abs=a=>a<0n?-a:a;
function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a}
function Q(a,b=1n){a=BigInt(a);b=BigInt(b);ck(b!==0n,"denominator");if(b<0n){a=-a;b=-b}let g=gcd(a,b);return [a/g,b/g]}
const Z=Q(0),I=Q(1),add=(a,b)=>Q(a[0]*b[1]+b[0]*a[1],a[1]*b[1]),neg=a=>[-a[0],a[1]],sub=(a,b)=>add(a,neg(b)),mul=(a,b)=>Q(a[0]*b[0],a[1]*b[1]),div=(a,b)=>Q(a[0]*b[1],a[1]*b[0]),pow=(a,n)=>Q(a[0]**BigInt(n),a[1]**BigInt(n)),sq=a=>mul(a,a);
const cmp=(a,b)=>a[0]*b[1]-b[0]*a[1],eq=(a,b)=>cmp(a,b)===0n,lt=(a,b)=>cmp(a,b)<0n,min=a=>a.reduce((x,y)=>lt(x,y)?x:y),max=a=>a.reduce((x,y)=>lt(x,y)?y:x),ab=a=>[abs(a[0]),a[1]],fmt=a=>a[1]===1n?String(a[0]):a[0]+"/"+a[1];
const sum=a=>a.reduce(add,Z),parse=s=>Q(...s.split("/")),floor=a=>a[0]>=0n?a[0]/a[1]:-((-a[0]+a[1]-1n)/a[1]),ceil=a=>-floor(neg(a));
const intervalMul=(a,b)=>{const v=a.flatMap(x=>b.map(y=>mul(x,y)));return [min(v),max(v)]};
const intervalSub=(a,b)=>[sub(a[0],b[1]),sub(a[1],b[0])];
const R=Q(40,39);
function choose(n,k){let x=1n;for(let i=1;i<=k;i++)x=x*BigInt(n-i+1)/BigInt(i);return x}
function ceilSqrt(n){let k=0;while(k*k<n)k++;return k}
function binTail(n,N){let a=0n;for(let j=0;j<n;j++)a+=choose(N,j);return Q(a,2n**BigInt(N))}
function initial(input){
 const P=input.bounds.map(r=>r.map(x=>Q(x,1000000)));
 for(let [n,v] of input.exact){v=parse(v);ck(!lt(v,P[n][0])&&!lt(P[n][1],v),"exact moment within pinned interval");P[n]=[v,v]}
 ck(eq(P[0][0],I),"initial moment");
 const f=[[Z,Z]],rows=[];
 for(let n=1;n<P.length;n++){
   let v=P[n].slice();
   for(let j=1;j<n;j++)v=intervalSub(v,intervalMul(f[j],P[n-j]));
   f.push(v);
   rows.push({n,lower_millionths:Number(floor(mul(v[0],Q(1000000)))),upper_millionths:Number(ceil(mul(v[1],Q(1000000))))});
 }
 ck(f.slice(1).every(v=>lt(Z,v[0])),"positive first ten coefficients");
 const prefix=sum(f.slice(1).map((v,i)=>mul(max(v.map(ab)),pow(R,i+1))));
 ck(lt(prefix,Q(545,1000)),"weighted prefix budget");
 const sqMass=sum(f.slice(1).map(v=>sq(v[0])));
 ck(lt(Q(250414,1000000),sqMass)&&lt(sqMass,Q(250415,1000000)),"first detection probability lower bound");
 // For lengths 2 and 3 each possible nonzero excursion has one parse
 // when both endpoints are nonzero. Check the actual signed cancellation.
 const e2=add(sq(Q(1,15)),sq(Q(4,15)));
 ck(eq(mul(Q(1,4),e2),f[2][0]),"actual two-time signed cluster");
 const e3=sum(input.b3.map(x=>sq(parse(x.amplitude))));
 const s3=sum(input.b3.map(x=>mul(Q(x.word.split("3").length%2===1?1:-1),sq(parse(x.amplitude)))));
 ck(eq(mul(Q(1,8),s3),f[3][0])&&lt(s3,e3),"actual three-time signed cluster");
 // At width 4n, |P_k^N-P_k|<=4 p_n(N) for k<=n.
 // Hardy coefficient bound gives |f_n^N-f_n|<=16 sqrt(n) p_n(N).
 let error=Z;
 for(let n=11;n<=40;n++)error=add(error,mul(Q(16*ceilSqrt(n)),mul(binTail(n,4*n),pow(R,n))));
 const v=mul(R,Q(16,27));
 // For n>=41, replace sqrt(n) by n and p_n(4n) by (16/27)^n.
 error=add(error,div(mul(Q(16),mul(pow(v,41),sub(Q(41),mul(Q(40),v)))),sq(sub(I,v))));
 ck(lt(error,Q(41,1000)),"entire linear-width correction");
 const c=Q(3,125),r=Q(9,10),tail=div(mul(c,pow(R,11)),sub(I,mul(R,r)));
 const total=add(add(Q(545,1000),Q(41,1000)),tail);
 ck(lt(total,I),"conditional 39/40 rate");
 return {rows,exact_phi_first_three:f.slice(1,4).map(v=>fmt(v[0])),signed_E1:fmt(s3),unsigned_E1:fmt(e3),
         weighted_prefix_upper_millionths:Number(ceil(mul(prefix,Q(1000000)))),finite_width_error_upper_millionths:Number(ceil(mul(error,Q(1000000)))),
         conditional_envelope:{start:11,width:"4n",coefficient:fmt(c),ratio:fmt(r),total_upper_millionths:Number(ceil(mul(total,Q(1000000))))},
         first_ten_detection_mass_lower_millionths:Number(floor(mul(sqMass,Q(1000000)))),infinite_tail_checked:false};
}
function words(n){if(n===0)return [""];return Array.from({length:4**n},(_,i)=>i.toString(4).padStart(n,"0"))}
function parses(w){
 if(!w.length)return [[]];
 const out=[];
 if(w[0]==="0"){for(let p of parses(w.slice(1)))out.push(["0",...p]);}
 else for(let j=2;j<=w.length;j++)if(w[j-1]!=="0")for(let p of parses(w.slice(j)))out.push([w.slice(0,j),...p]);
 return out;
}
function cuts(p){let q=0;return p.slice(0,-1).map(w=>q+=w.length)}
function chi(w){return Q(w.split("3").length%2===1?1:-1)}
function clusterChecks(){
 // Synthetic real excursion amplitudes with all endpoint constraints.
 // Chosen to contain interference and negative signed terms.
 function b(w){
   if(w.length===1)return w==="0"?I:Z;
   if(w.length>4||w[0]==="0"||w.at(-1)==="0")return Z;
   return Q([...w].reduce((s,c,i)=>s+(i+1)*Number(c),w.length)%7-3,12);
 }
 let moments=[I],clusters=[Z],rows=[],pairs=0,irreducible=0,wordsChecked=0,cross=0;
 for(let n=1;n<=6;n++){
   let M=Z,C=Z;
   for(let w of words(n)){
      const P=parses(w),amp=P.map(p=>p.reduce((s,x)=>mul(s,b(x)),I)),v=sum(amp),s=mul(chi(w),Q(1,2**n));
      M=add(M,mul(s,sq(v)));
      const cut=P.map(cuts);
      let checkSum=Z;
      for(let i=0;i<P.length;i++)for(let j=0;j<P.length;j++){
         const t=mul(s,mul(amp[i],amp[j]));
         checkSum=add(checkSum,t);pairs++;
         if(!cut[i].some(x=>cut[j].includes(x))){C=add(C,t);irreducible++;if(i!==j&&t[0])cross++}
      }
      ck(eq(checkSum,mul(s,sq(v))),"expanded signed echo");wordsChecked++;
   }
   moments.push(M);clusters.push(C);
   ck(eq(M,sum(Array.from({length:n},(_,j)=>mul(clusters[j+1],moments[n-j-1])))),"first common cut renewal");
   rows.push({n,moment:fmt(M),irreducible:fmt(C)});
 }
 ck(cross>0,"nonzero interference among distinct parses");
 return {wordsChecked,pairs,irreducible,cross,rows};
}
function unitaryChecks(){
 // Direct real orthogonal cyclic block with rational rotations.
 // Test first-detection amplitudes from Q-compressed evolution
 // independently against the formal generating-function recurrence.
 const U=[[Q(3,5),Q(-4,5),Z],[Q(12,25),Q(9,25),Q(-4,5)],[Q(16,25),Q(12,25),Q(3,5)]];
 const dot=(a,b)=>sum(a.map((x,i)=>mul(x,b[i]))),mv=x=>U.map(r=>dot(r,x));
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)ck(eq(dot(U[i],U[j]),i===j?I:Z),"orthogonal");
 let x=[I,Z,Z],y=x.slice(),P=[I],F=[Z],mass=Z;
 for(let n=1;n<=20;n++){
   x=mv(x);P.push(x[0]);const z=mv(y);F.push(z[0]);const old=dot(y,y);y=[Z,z[1],z[2]];
   ck(eq(old,add(sq(F[n]),dot(y,y))),"probability loss");
   mass=add(mass,sq(F[n]));ck(eq(add(mass,dot(y,y)),I),"total detection probability");
   ck(eq(P[n],sum(Array.from({length:n},(_,i)=>mul(F[i+1],P[n-i-1])))),"unitary renewal");
 }
 return {steps:20};
}
function run(input){
 return {status:"PASS_EXACT_SIGNED_SCALAR_RENEWAL",baseline:input.baseline,initial:initial(input),clusters:clusterChecks(),unitary:unitaryChecks(),qpu_seconds:0,native_compilations:0};
}
if(typeof module!=="undefined"&&require.main===module){
 const input=JSON.parse(require("fs").readFileSync(require("path").join(__dirname,"carry_scalar_return_inputs.json"),"utf8"));
 console.log(JSON.stringify(run(input),null,2));
}
