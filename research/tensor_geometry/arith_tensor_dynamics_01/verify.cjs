'use strict';
// Exact, dependency-free finite-dimensional audit. Node.js >= 16.
function main() {
  let checks=0;
  const check=(v,msg)=>{if(!v)throw Error(msg);checks++;};
  const abs=x=>x<0n?-x:x;
  const gcd=(a,b)=>{a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a;};
  const sum=a=>a.reduce((x,y)=>x+y,0n);
  const range=n=>Array.from({length:n},(_,i)=>i);
  const ident=n=>range(n).map(i=>range(n).map(j=>i===j?1n:0n));
  const transpose=A=>A[0].map((_,i)=>A.map(r=>r[i]));
  const mul=(A,B)=>A.map(r=>transpose(B).map(c=>sum(r.map((a,i)=>a*c[i]))));
  const trace=A=>sum(A.map((r,i)=>r[i]));
  const eq=(A,B)=>JSON.stringify(A,(_,v)=>typeof v==='bigint'?String(v):v)===JSON.stringify(B,(_,v)=>typeof v==='bigint'?String(v):v);
  function det(A){
    const n=A.length;if(!n)return 1n;
    const B=A.map(r=>r.slice());let prev=1n,sign=1n;
    for(let k=0;k<n-1;k++){
      let j=k;while(j<n&&B[j][k]===0n)j++;
      if(j===n)return 0n;
      if(j!==k){[B[j],B[k]]=[B[k],B[j]];sign=-sign;}
      let p=B[k][k];
      for(let i=k+1;i<n;i++)for(let l=k+1;l<n;l++){
        let x=B[i][l]*p-B[i][k]*B[k][l];
        if(x%prev!==0n)throw Error('nonexact Bareiss');
        B[i][l]=x/prev;
      }
      for(let i=k+1;i<n;i++)B[i][k]=0n;
      prev=p;
    }
    return sign*B[n-1][n-1];
  }
  function subsets(n,k,start=0){
    if(k===0)return [[]];
    let out=[];for(let i=start;i<=n-k;i++)for(const s of subsets(n,k-1,i+1))out.push([i,...s]);
    return out;
  }
  const minor=(A,I,J)=>I.map(i=>J.map(j=>A[i][j]));
  function smith(A){
    let prev=1n,out=[];
    for(let k=1;k<=A.length;k++){
      let g=0n;const S=subsets(A.length,k);
      for(const I of S){for(const J of S){g=gcd(g,det(minor(A,I,J)));if(g===prev)break;}if(g===prev)break;}
      if(!g||g%prev)throw Error('singular or invalid Smith divisor');
      out.push(g/prev);prev=g;
    }
    return out;
  }
  function factors(n){
    n=abs(n);const f={};
    for(let p=2n;p*p<=n;p+=(p===2n?1n:2n))while(n%p===0n){f[p]=(f[p]||0)+1;n/=p;}
    if(n>1n)f[n]=(f[n]||0)+1;
    return f;
  }
  function localData(A){
    const inv=smith(A), ff=inv.map(factors);
    const primes=[...new Set(ff.flatMap(Object.keys))].sort((a,b)=>BigInt(a)<BigInt(b)?-1:1);
    return Object.fromEntries(primes.map(p=>[p,ff.map(f=>f[p]||0)]));
  }
  function fromLocal(data){
    let n=1n;for(const [p,e] of Object.entries(data))n*=BigInt(p)**BigInt(e.reduce((a,b)=>a+b,0));
    return n;
  }
  function coefficientsFromPencil(A){
    const n=A.length;
    const bound=A.map(r=>sum(r.map(abs))).reduce((a,b)=>a>b?a:b,0n);
    const ks=range(n+1).map(i=>bound+1n+BigInt(i)), y=[], samples=[];
    for(const k of ks){
      const M=A.map((r,i)=>r.map((a,j)=>(i===j?k:0n)-a));
      const local=localData(M), v=fromLocal(local);
      check(v===det(M)&&v>0n,'local reconstruction/sign');
      y.push(v);samples.push({k,local,det:v});
    }
    const V=ks.map(k=>range(n+1).map(j=>k**BigInt(j)));
    const den=det(V);
    const c=range(n+1).map(j=>{
      const num=det(V.map((r,i)=>r.map((x,l)=>j===l?y[i]:x)));
      if(num%den!==0n)throw Error('nonintegral interpolant');
      return num/den;
    });
    check(c[n]===1n,'monic');
    return {c,samples};
  }
  function powerTraces(A,n){
    let P=ident(A.length), t=[];
    for(let i=0;i<=n;i++){t.push(trace(P));P=mul(P,A);}
    return t;
  }
  function newton(c){
    let d=c.length-1,s=[BigInt(d)];
    for(let n=1;n<d;n++){
      let x=BigInt(n)*c[d-n];
      for(let j=1;j<n;j++)x+=c[d-j]*s[n-j];
      s.push(-x);
    }
    return s;
  }
  function reciprocal(c,q){
    const d=c.length-1;
    return c[0]!==0n&&c.every((x,j)=>q**BigInt(d-j)*c[d-j]===c[0]*x);
  }
  function gram(s,q){
    return s.map((_,i)=>s.map((_,j)=>q**BigInt(Math.min(i,j))*s[Math.abs(i-j)]));
  }
  // Congruence elimination: multiply each Schur complement by |pivot|.
  // All arithmetic is integral, and the multiplier is strictly positive.
  function inertia(A){
    let B=A.map(r=>r.slice()), pos=0,neg=0,zero=0;
    while(B.length){
      const n=B.length;let k=B.findIndex((r,i)=>r[i]!==0n);
      if(k<0){
        let pair=null;
        for(let i=0;i<n&&!pair;i++)for(let j=i+1;j<n;j++)if(B[i][j]!==0n){pair=[i,j];break;}
        if(!pair){zero+=n;break;}
        const [i,j]=pair;
        for(let l=0;l<n;l++)B[i][l]+=B[j][l];
        for(let l=0;l<n;l++)B[l][i]+=B[l][j];
        k=i;
      }
      if(k!==0){[B[0],B[k]]=[B[k],B[0]];for(const r of B)[r[0],r[k]]=[r[k],r[0]];}
      const p=B[0][0], sign=p>0n?1n:-1n;
      if(sign>0n)pos++;else neg++;
      B=B.slice(1).map((r,i)=>r.slice(1).map((x,j)=>abs(p)*x-sign*B[i+1][0]*B[0][j+1]));
    }
    return [pos,neg,zero];
  }
  function badMinor(K){
    for(let k=1;k<=K.length;k++)for(const I of subsets(K.length,k)){
      const value=det(minor(K,I,I));if(value<0n)return {I,value};
    }
    return null;
  }
  const companion=(t,q)=>[[0n,-q],[1n,t]];
  function block(...As){
    const n=As.reduce((a,A)=>a+A.length,0),M=range(n).map(()=>range(n).map(()=>0n));let k=0;
    for(const A of As){for(let i=0;i<A.length;i++)for(let j=0;j<A.length;j++)M[k+i][k+j]=A[i][j];k+=A.length;}
    return M;
  }
  const pointCount=p=>{
    let n=1n;for(let x=0n;x<p;x++)for(let y=0n;y<p;y++)if((y*y-x*x*x-x-1n)%p===0n)n++;
    return n;
  };
  const elliptic=[[5n,pointCount(5n)],[7n,pointCount(7n)]];
  const H=[[4n,2n],[2n,2n]], E=[[-2n,-2n],[4n,2n]], J=[[2n,1n],[0n,2n]];
  const fixtures=[
    ['stable_trace0_q4',E,4n,[2,0,0]],
    ['unstable_trace6_q4',H,4n,[1,1,0]],
    ['elliptic_F5',companion(6n-elliptic[0][1],5n),5n,[2,0,0]],
    ['elliptic_F7',companion(8n-elliptic[1][1],7n),7n,[2,0,0]],
    ['nonsquare_q_unstable',companion(4n,2n),2n,[1,1,0]],
    ['stable_quartic',block(companion(0n,4n),companion(2n,4n)),4n,[4,0,0]],
    ['unstable_quartic_lag1_passes',block(companion(5n,4n),companion(-4n,4n)),4n,[2,1,1]],
    ['two_offcircle_pairs',block(companion(5n,4n),companion(-5n,4n)),4n,[2,2,0]],
    ['Jordan_stable_spectrum',J,4n,[1,0,1]],
    ['scalar_stable_spectrum',[[2n,0n],[0n,2n]],4n,[1,0,1]]
  ];
  const results=[];
  for(const [name,A,q,expected] of fixtures){
    const {c,samples}=coefficientsFromPencil(A);
    check(reciprocal(c,q),name+' reciprocal');
    const s=newton(c);
    check(eq(s,powerTraces(A,A.length-1)),name+' Newton');
    const K=gram(s,q), inert=inertia(K), bad=badMinor(K);
    check(eq(inert,expected),name+' inertia');
    check(Boolean(bad)===(inert[1]>0),name+' independent principal-minor test');
    results.push({name,q,c,traces:s,K,inertia:inert,bad,samples});
  }
  check(eq(mul(transpose(H),H),mul(transpose(E),E)),'identical archimedean Gram');
  let P=ident(2),Q=ident(2);
  for(let n=1;n<=5;n++){P=mul(P,H);Q=mul(Q,E);check(eq(localData(P),localData(Q)),'identical finite-place power data');}
  const quart=results.find(r=>r.name==='unstable_quartic_lag1_passes');
  check(det(minor(quart.K,[0,1],[0,1]))>0n,'quartic first lag passes');
  const j=results.find(r=>r.name==='Jordan_stable_spectrum'), scalar=results.find(r=>r.name==='scalar_stable_spectrum');
  check(eq(j.c,scalar.c)&&eq(j.K,scalar.K),'Jordan trace indistinguishability');
  check(eq(inertia([[0n,1n],[1n,0n]]),[1,1,0]),'zero-diagonal pivot');
  return {schema:'ATD-01/v1',checks,elliptic,results,static_pair:{H,E,gram:mul(transpose(H),H),finite_power_checks:5},scope:'exact finite toy model; no general ATG proof, Lean, GPU or QPU'};
}
function serialize(x){return JSON.stringify(x,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n';}
if(typeof module!=='undefined' && typeof require!=='undefined' && require.main===module)process.stdout.write(serialize(main()));
