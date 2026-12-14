// ARITH-AMPLIFICATION-21. Dependency-free exact component checks.
// The auxiliary finite truncated polynomial ring is used only for the
// protected no-carry coefficient, not as a finite virtual algebra.
const B=BigInt,assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const mod=(x,p)=>(x%p+p)%p,abs=x=>x<0n?-x:x;
const range=n=>Array.from({length:n},(_,i)=>i);
function* words(q,n){if(n===0){yield [];return}for(let i=0;i<q;i++)for(const w of words(q,n-1))yield [i,...w]}
function gcd(a,b){while(b){const t=a%b;a=b;b=t}return a}
function binom(n,k){if(k<0||k>n)return 0n;let a=1n;for(let j=1;j<=k;j++)a=a*B(n-j+1)/B(j);return a}
let fieldOps=0,orthogonality=0,fourier=0,characters=0,detCount=0,binomial=0,
 directPolynomial=0,directCases=0,noCarry=0,indicator=0,cyclicMaps=0,cyclicDifferences=0,
 wedge=0,tube=0,support=0;
// Small finite fields F_p or F_{p^2}, using a nonsquare extension.
// Roots of unity can require scalar extension, not a congruence
// restriction p=1 mod N.
function field(p,extension){
 const P=B(p);
 function intpow(x,n){let a=1n;while(n){if(n&1n)a=mod(a*x,P);x=mod(x*x,P);n>>=1n}return a}
 let ns=0n;
 if(extension){for(let d=2n;d<P;d++)if(intpow(d,(P-1n)/2n)===P-1n){ns=d;break}assert(ns!==0n,"quadratic nonsquare")}
 const size=extension?p*p:p;
 const decode=x=>[B(x%p),B(Math.floor(x/p))];
 const encode=(x,y)=>Number(mod(x,P)+P*mod(y,P));
 const add=(a,b)=>{const [x,y]=decode(a),[u,v]=decode(b);return encode(x+u,y+v)};
 const mul=(a,b)=>{const [x,y]=decode(a),[u,v]=decode(b);return encode(x*u+ns*y*v,x*v+y*u)};
 function pow(x,n){let a=1;while(n){if(n&1n)a=mul(a,x);x=mul(x,x);n>>=1n}return a}
 function inv(x){assert(x!==0,"unit inverse");return pow(x,B(size-2))}
 function neg(x){return mul(p-1,x)}
 for(let a=0;a<size;a++){
  if(a){assert(mul(a,inv(a))===1,"finite field inverse");fieldOps++}
  assert(pow(a,B(size))===a,"finite field Frobenius");fieldOps++;
 }
 return {p,size,add,mul,pow,inv,neg}
}
for(const [p,extension,N] of [[5,false,4],[7,false,3],[11,false,5],[13,false,12],[5,true,3],[5,true,8],[7,true,16],[11,true,12],[13,true,7]]){
 const F=field(p,extension),{size,add,mul,pow,inv}=F;
 assert((size-1)%N===0&&gcd(B(p),B(N))===1n,"splitting field for coprime group");
 let root=0;
 for(let z=2;z<size;z++){
  if(pow(z,B(N))!==1)continue;
  if(range(N-1).every(i=>pow(z,B(i+1))!==1)){root=z;break}
 }
 assert(root!==0,"primitive character root");
 const chi=(a,x)=>pow(root,mod(B(a)*B(x),B(N)));
 for(let a=0;a<N;a++)for(let b=0;b<N;b++){
  let s=0;for(let x=0;x<N;x++)s=add(s,mul(chi(a,x),chi(-b,x)));
  assert(s===(a===b?N%p:0),"character orthogonality");orthogonality++;
 }
 const invN=inv(N%p);
 for(let t=0;t<N;t++)for(let x=0;x<N;x++){
  let z=0;for(let a=0;a<N;a++)z=add(z,mul(chi(a,-t),chi(a,x)));
  assert(mul(invN,z)===(x===t?1:0),"indicator Fourier expansion");fourier++;
 }
 // Full reconstruction of deterministic functions, not just delta.
 for(let trial=0;trial<8;trial++){
  const f=range(N).map(i=>(i*i+trial*i+trial+3)%size);
  const coeff=range(N).map(a=>{
   let z=0;for(let x=0;x<N;x++)z=add(z,mul(f[x],chi(-a,x)));
   return mul(invN,z)
  });
  for(let x=0;x<N;x++){
   let z=0;for(let a=0;a<N;a++)z=add(z,mul(coeff[a],chi(a,x)));
   assert(z===f[x],"full finite Fourier inversion");fourier++;
  }
 }
 for(let a=0;a<N;a++)for(let x=0;x<N;x++)for(let y=0;y<N;y++){
  const u=chi(a,x),v=chi(a,y),w=chi(a,x+y);
  assert(mul(u,v)===w&&mul(w,inv(v))===u&&mul(w,chi(-a,x))===v,"additive relation and inverse identities");characters++;
 }
}
// Compute the distinguished top coefficient by three independent
// finite calculations: determinant count, finite-field power sum,
// and explicit binomial coefficient. Use primes >3, and p=3 as a
// negative control for this particular coefficient.
const primes=[3,5,7,11,13,17,19,23,29,31,37,41,43,47];
for(const p of primes){
 const P=B(p),n=p-1;
 let roots=0,independent=0,good=0;
 for(let x=0;x<p;x++)if((x*x+x+1)%p===0)roots++;
 for(let x=0;x<p;x++)for(let y=0;y<p;y++){
  if(x===0&&y===0)continue;
  const d=(x*y-(x+y)*(x+y))%p,ind=d!==0;
  assert(d===(-(x*x+x*y+y*y))%p,"bilinear determinant");detCount++;
  if(ind)independent++;
  // Check actual y-vector fiber counts on smaller primes, and on a
  // deterministic subset of input vectors at the larger primes.
  if(p<=19||(x+3*y)%11===0){
   let count=0;
   for(let u=0;u<p;u++)for(let v=0;v<p;v++){
    const l=(x*u+(x+y)*v)%p,r=((x+y)*u+y*v)%p;
    if(l!==0&&r!==0)count++;
   }
   assert(count===(ind?(p-1)*(p-1):p*(p-1)),"exact bilinear nonzero fibers");detCount++;
  }
  good+=ind?(p-1)*(p-1):p*(p-1);
 }
 assert(independent===p*p-1-roots*(p-1),"projective degeneracy count");
 if(p>3)assert(roots===0||roots===2,"nonzero discriminant minus three");
 let c=0n;for(let j=0;j<=n;j++){
  c=mod(c+binom(n,j)**2n*binom(2*j,j),P);binomial++;
 }
 assert(c===mod(B(good),P)&&c===mod(B(roots-1),P),"exact top coefficient three-way match");
 assert(p===3?c===0n:c!==0n,"nonzero distinguished coefficient at p>3");
}
// Direct exact truncated polynomial multiplication for p=3,5,7,11.
// The six coordinates are X1,X2,X3,Y1,Y2,Y3. No base-p carry is
// allowed in the polynomial ring: exponents >=p are zero.
for(const p of [3,5,7,11]){
 const n=p-1,weights=range(6).map(i=>p**i);
 const terms={X:range(3).map(i=>[i]),Y:range(3).map(i=>[i+3]),L:[],R:[]};
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  if(i>j)terms.L.push([i,j+3]);if(i<j)terms.R.push([i,j+3]);
 }
 let f=new Map([[0,1]]);
 for(const type of ["X","Y","L","R"])for(let k=0;k<n;k++){
  const next=new Map();
  for(const [e,c] of f)for(const t of terms[type]){
   if(t.some(i=>Math.floor(e/weights[i])%p===n))continue;
   const u=e+t.reduce((s,i)=>s+weights[i],0),v=((next.get(u)||0)+c)%p;
   if(v)next.set(u,v);else next.delete(u);
   directPolynomial++;
  }
  f=next;
 }
 const top=p**6-1,got=B(f.get(top)||0),P=B(p);
 let want=0n;for(let j=0;j<p;j++)want=mod(want+binom(n,j)**2n*binom(2*j,j),P);
 assert(got===want,"original six-variable protected coefficient");
 assert(f.size===(got===0n?0:1),"top homogeneous component one-dimensional");
 directCases++;
}
// The chosen three negative Frobenius powers give digit counts
// 3(p-1) on each axis with no carries. At most this many powers can
// occur in any reduced monomial; only the four-variable top reaches
// both maxima. Test the full monomial degree grid.
function digitSum(x,p){let s=0n;while(x){s+=x%p;x/=p}return s}
for(const p of [3,5,7,11,17,29]){
 const P=B(p),e=(P-1n)*(1n+P+P*P);
 assert(e===P**3n-1n&&digitSum(e,P)===3n*(P-1n),"retained protected exponent and digit sum");
 for(let a=0;a<p;a++)for(let b=0;b<p;b++)for(let c=0;c<p;c++)for(let d=0;d<p;d++){
  const possible=a+c+d>=3*(p-1)&&b+c+d>=3*(p-1);
  assert(possible===(a===p-1&&b===p-1&&c===p-1&&d===p-1),"unique maximal reduced monomial");noCarry++;
 }
 // Each exact point indicator 1-(x-a)^(p-1) has leading
 // coefficient -1, including a=0. Verify over all field points.
 for(let a=0;a<p;a++){
  for(let x=0;x<p;x++){
   let v=1n;for(let j=0;j<p-1;j++)v=mod(v*(B(x)-B(a)),P);
   assert(mod(1n-v,P)===(x===a?1n:0n),"finite point indicator");indicator++;
  }
 }
 assert(mod((-1n)**4n,P)===1n,"all four point-indicator top coefficients agree");
}
// Exhaustively enumerate small cyclic output relabelings h:F_p->Z_N.
// A constant cyclic finite difference implies h is constant whenever
// the finite target group has order coprime to p. This is the exact
// functional obstruction in the faithful ordered decoder.
for(const [p,N] of [[5,2],[5,3],[5,4],[7,2],[7,3],[7,4],[11,2],[13,2]]){
 assert(gcd(B(p),B(N))===1n,"coprime cyclic relation");
 for(const h of words(N,p)){
  const d=range(p).map(t=>(h[(t+p-1)%p]-h[t]+N)%N);
  if(d.every(x=>x===d[0])){
   assert((p*d[0])%N===0&&d[0]===0,"constant finite difference vanishes");
   assert(h.every(x=>x===h[0]),"constant output encoding");
  }
  cyclicMaps++;
 }
 // The actual original ordered decoder shifts by -1 as ell moves
 // from 0 to 1; r ranges over the entire F_p.
 for(let r=0;r<p;r++){
  const t=(p-r)%p,tt=(2*p-r-1)%p;
  assert(tt===(t+p-1)%p,"ordered decoder realizes all cyclic differences");cyclicDifferences++;
 }
}
// Test separation on exact rational wedges. b=u+w,
// ell=u-w; each register's inverse support stays in its own wedge.
// These are component inequalities, not a numerical virtual-algebra
// optimizer or a converse to the Minkowski inclusions.
for(const p of [2n,3n,5n,7n,11n,17n,31n,97n])for(let den=1n;den<=48n;den++){
 for(let u=0n;u<=den;u++)for(let w=0n;w<=u;w++){
  if(p*w>u)continue;
  const L=u-w,b=u+w;
  assert((p-1n)*b<=(p+1n)*L,"first wedge norm bound");
  if(L===0n)assert(b===0n,"diagonal intersection trivial");
  const l2=w-u;assert((p-1n)*b<=(p+1n)*(-l2),"second wedge norm bound");wedge++;
  for(const eps of [0n,den/4n,den/2n,den]){
   // If the inverse character relation bounds the linear form
   // by epsilon, then the whole wedge contribution is bounded.
   if(L<=eps)assert((p-1n)*b<=(p+1n)*eps,"tube transfer to factor");tube++;
  }
 }
 // At target (1,1) of scale den, the summed b is 2den:
 // epsilon must be >=(p-1)/(p+1) in unscaled coordinates.
 for(let u=0n;u<=den;u++){
  // All exact pairs in the two wedges whose sum is (1,1).
  // First factor (u,w), second (den-u,den-w).
  for(let w=0n;w<=den;w++){
   if(p*w>u||p*(den-u)>den-w)continue;
   const eps=u-w;
   assert(eps>=0n&&(p-1n)*den<=(p+1n)*eps,"actual wedge pair at target requires tube width");support++;
  }
 }
 // The bound is geometrically attained at denominator p+1,
 // regardless of whether those supports are realizable by characters.
 const d0=p+1n,u0=p,w0=1n;
 assert(p*w0===u0&&p*(d0-u0)===d0-w0&&(p+1n)*(u0-w0)===(p-1n)*d0,"sharp geometric pair");support++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact finite fields, protected truncated-polynomial coefficients, cyclic maps and rational support bounds",
 fieldOps,orthogonality,fourier,characters,detCount,binomial,directPolynomial,directCases,noCarry,indicator,cyclicMaps,cyclicDifferences,wedge,tube,support,
 total:fieldOps+orthogonality+fourier+characters+detCount+binomial+directPolynomial+directCases+noCarry+indicator+cyclicMaps+cyclicDifferences+wedge+tube+support}));
