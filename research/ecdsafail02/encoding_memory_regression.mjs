// ECDSAFAIL-03 independent exact encoding and linear factorization regression.
// No curve arithmetic, live keys, network or external dependencies.
const assert=(x,m)=>{if(!x)throw Error(m)};
const WIDTH=256, LIM=1n<<256n, MASK=LIM-1n;
function bits(b,f,x,y,n){
  assert(n>=514&&x>=0n&&y>=0n&&x<LIM&&y<LIM,"domain");
  return Array.from({length:n},(_,w)=>w===0?+b:w===1?+f:
    w<258?Number((x>>BigInt(w-2))&1n):
    w<514?Number((y>>BigInt(w-258))&1n):0);
}
function read(a,start){
  let z=0n;
  for(let i=WIDTH-1;i>=0;i--)z=2n*z+BigInt(a[start+i]);
  return z;
}
let state=123456789n;
function rng(){state=(state*6364136223846793005n+1442695040888963407n)&MASK;return state;}
const values=[0n,1n,2n,3n,1n<<127n,1n<<255n,MASK-1n,MASK];
for(let i=0;i<256;i++)values.push(rng());
let cases=0,bitsChecked=0;
for(let i=0;i<values.length;i++){
  for(const b of [false,true]) for(const n of [514,521,1024]){
    const x=values[i],y=values[values.length-1-i];
    for(const [f,a,c] of [[true,x,y],[false,0n,0n]]){
      const z=bits(b,f,a,c,n);
      assert(z[0]===+b&&z[1]===+f,"flags");
      assert(read(z,2)===a&&read(z,258)===c,"readback");
      assert(z.slice(514).every(w=>w===0),"workspace");
      // Independent inverse comparison of each register bit.
      for(let j=0;j<WIDTH;j++){
        assert(z[2+j]===Number(a/(2n**BigInt(j))%2n),"x bit");
        assert(z[258+j]===Number(c/(2n**BigInt(j))%2n),"y bit");
      }
      cases++;bitsChecked+=n;
    }
  }
}
// Gaussian integer exact arithmetic, so dense encodings need no rounding.
const zero=[0n,0n],one=[1n,0n],I=[0n,1n];
const add=([a,b],[c,d])=>[a+c,b+d],mul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c];
const neg=([a,b])=>[-a,-b],conj=([a,b])=>[a,-b],eq=([a,b],[c,d])=>a===c&&b===d;
const sum=v=>v.reduce(add,zero),scale=(a,k)=>mul(a,[BigInt(k),0n]);
const mm=(A,B)=>A.map(row=>B[0].map((_,j)=>sum(row.map((v,k)=>mul(v,B[k][j])))));
const adj=A=>A[0].map((_,j)=>A.map(row=>conj(row[j])));
const same=(A,B)=>A.length===B.length&&A.every((r,i)=>r.length===B[i].length&&r.every((v,j)=>eq(v,B[i][j])));
const eye=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?one:zero));
// Fraction-free elimination over Gaussian integers: nonzero pivot row scales
// and additions preserve rank over C, even without dividing by pivots.
function rank(A){
  const a=A.map(r=>r.map(v=>[...v]));let k=0;
  for(let j=0;j<a[0].length&&k<a.length;j++){
    let h=k;while(h<a.length&&eq(a[h][j],zero))h++;
    if(h===a.length)continue;
    [a[k],a[h]]=[a[h],a[k]];
    for(let i=k+1;i<a.length;i++){
      const u=a[i][j],p=a[k][j];
      if(eq(u,zero))continue;
      for(let t=j;t<a[i].length;t++)a[i][t]=add(mul(p,a[i][t]),neg(mul(u,a[k][t])));
    }
    k++;
  }
  return k;
}
let dense=0,gramEntries=0,negative=0;
const roots=[one,I,neg(one),neg(I)];
for(const d of [2,4,8]){
  // Dense complex transform using a tensor power of the 2x2 unitary numerator
  // [[1,i],[i,1]], whose Gram is 2 I.
  const E=Array.from({length:d},(_,i)=>Array.from({length:d},(_,j)=>{
    let x=i^j,k=0;while(x){k+=x&1;x>>=1;}return roots[k%4];
  }));
  const A=Array.from({length:2*d},(_,y)=>Array.from({length:d},(_,j)=>
    y===((3*j+1)%(2*d))?roots[j%4]:zero));
  assert(same(mm(adj(A),A),eye(d)),"prefix Gram");gramEntries+=d*d;
  assert(rank(A)===d&&rank(E)===d,"full ranks");
  assert(same(mm(adj(E),E),eye(d).map(r=>r.map(v=>scale(v,d)))),"dense Gram");
  const numerator=mm(A,adj(E));
  assert(same(mm(numerator,E),A.map(r=>r.map(v=>scale(v,d)))),"exact factorization");
  dense++;
  for(let m=1;m<d;m++){
    const small=E.slice(0,m),dec=numerator.map(r=>r.slice(0,m));
    const product=mm(dec,small);
    assert(rank(product)<=m&&rank(product)<rank(A),"rank obstruction");
    negative++;
  }
}
console.log(JSON.stringify({status:"EXACT_GENERIC_ENCODING_AND_LINEAR_FACTOR_REGRESSION_PASS",
  layoutCases:cases,layoutBitsChecked:bitsChecked,syntheticCoordinates:true,
  denseComplexFactorizations:dense,gramEntries,insufficientDimensionControls:negative,
  upstreamEntrantReplay:"NOT_RUN",leanProof:"SEPARATE_CI"},null,2));
