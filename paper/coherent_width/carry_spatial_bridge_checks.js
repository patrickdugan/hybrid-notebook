"use strict";
// Fixed-memory reversible transducer counterexample and weighted-Gram checks.
// Node >=18. Integer calculations, no stationary solves.
const ck=(v,m)=>{if(!v)throw Error(m)};
const gcd=(a,b)=>b?gcd(b,a%b):a<0n?-a:a;
function rat(a,b=1){a=BigInt(a);b=BigInt(b);const g=gcd(a,b);return [a/g,b/g]}
const eq=(a,b)=>a[0]*b[1]===b[0]*a[1];
const fmt=a=>a[1]===1n?String(a[0]):a[0]+"/"+a[1];
const h=j=>+(j!==0);
function step(s,c,N){
  const j=s>>1,b=s&1,k=(j+1)%N,d=b^(c*h(j)),t=2*k+(b^(c*(h(j)^h(k))));
  ck(d===((t&1)^(c*h(k))),"record invariance");
  return [t,d];
}
function path(s,c,L,N){
  let d=0;for(let i=0;i<L;i++){let v;[s,v]=step(s,c>>i&1,N);d|=v<<i}return [s,d];
}
function switches(c,L){let n=0;for(let i=1;i<L;i++)n+=((c>>i)^(c>>(i-1)))&1;return n}
function purity(N,L){
  const q=Math.floor((L-1)/N),r=(L-1)%N,n=BigInt(N);
  return rat(n*n-n+BigInt(N+r)*2n**BigInt(q),n*n*2n**BigInt(L));
}
function local(){
  let paths=0,countsChecked=0,merges=0,constantPairs=0;
  let rows=[];
  for(const N of [2,4,8,16]){
    const m=2*N;
    for(let c=0;c<2;c++){
      const a=Array.from({length:m},(_,s)=>step(s,c,N));
      ck(new Set(a.map(x=>x[0])).size===m&&a.filter(x=>x[1]).length===N,"balanced permutation");
    }
    for(let L=1;L<=8;L++){
      const D=1<<L,counts=Array.from({length:N},()=>Array(D).fill(0n));
      for(let c=0;c<D;c++){
        let decrease=0;
        for(let s=0;s<m;s++){
          const [t,d]=path(s,c,L,N);paths++;
          ck(switches(d,L)<=switches(c,L),"run coarsening");
          if(switches(d,L)<switches(c,L))decrease++;
          counts[s>>1][d]++;
        }
        if(switches(c,L)){ck(decrease>=2,"merge chance");merges++}
      }
      const total=Array(D).fill(0n);
      for(let j=0;j<N;j++){
        const edges=Array.from({length:L-1},(_,i)=>i+1).filter(i=>(j+i)%N===0);
        for(let d=0;d<D;d++){
          const ok=edges.every(i=>((d>>i)&1)===((d>>(i-1))&1));
          ck(counts[j][d]===(ok?2n**BigInt(edges.length+1):0n),"phase distribution");
          total[d]+=counts[j][d];countsChecked++;
        }
      }
      const p=rat(total.reduce((s,x)=>s+x*x,0n),BigInt(m*D)**2n);
      ck(eq(p,purity(N,L)),"collision formula");
      ck(p[0]**BigInt(N)*2n**BigInt((N-1)*L)<=p[1]**BigInt(N),"uniform purity rate");
    }
    for(let L=1;L<=Math.min(17,2*N+1);L++){
      const C=[0,(1<<L)-1],a=L%N===0?1:0,b=L%N===0?N-1:N-2;
      const M=Array.from({length:4},()=>Array(4).fill(0));
      for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(let s=0;s<m;s++){
        const [t,d]=path(s,C[i],L,N),[u,e]=path(s,C[j],L,N);constantPairs++;
        ck(C.includes(d)&&C.includes(e),"constant output");
        if(t===u)M[2*C.indexOf(d)+C.indexOf(e)][2*i+j]++;
      }
      for(let k=0;k<4;k++){
        ck(M[k][0]===(k===0||k===3?N:0)&&M[k][3]===M[k][0],"diagonal block");
        ck(M[k][1]===(k===0||k===3?a:b)&&M[k][2]===M[k][1],"cross block");
      }
    }
    rows.push({N,physical_dimension:m,purity_L16:fmt(purity(N,16)),purity_L64:fmt(purity(N,64))});
  }
  ck(2n**7n*5549n**8n>10000n**8n,"N=8 exponent");
  return {paths,countsChecked,merges,constantPairs,rows};
}
function decode(i,m,n){return Array.from({length:n},()=>{const s=i%m;i=Math.floor(i/m);return s})}
function encode(a,m){let x=0;for(let i=a.length-1;i>=0;i--)x=x*m+a[i];return x}
function reg(a,c,N){return a.map(s=>{const [t,d]=step(s,c,N);c=d;return t})}
function repeat(a,c,L,N){for(let i=0;i<L;i++)a=reg(a,c,N);return a}
function collapse(a,c,L,N){let out=a.map(s=>{const [t,d]=path(s,c?(1<<L)-1:0,L,N);c=d&1;return t});return [out,c]}
function spatial(){
  let fixtures=0,columns=0,upperColumns=0;
  for(const N of [2,4,8]){
    const m=2*N;
    for(const L of [...new Set([1,N-1,N,N+1,2*N])])for(const [t,u] of [[1,1],[1,2],[2,1]]){
      const dl=m**t,du=m**u,R=[[],[]],low=[],seen=new Set(),cnt=[0,0];
      for(let i=0;i<du;i++)for(let c=0;c<2;c++){
        const x=decode(i,m,u),z=encode(repeat(x,c,L,N),m);
        ck(z===encode(collapse(x,c,L,N)[0],m),"upper collapse");R[c][i]=z;upperColumns++;
      }
      let overlap=R[0].filter((x,i)=>x===R[1][i]).length;
      ck(L%N===0?overlap===du:overlap*N**u===du*(N-2)**u,"upper overlap");
      for(let i=0;i<dl;i++){
        const x=decode(i,m,t),[y,c]=collapse(x,0,L,N),z=encode(y,m);
        ck(z===encode(repeat(x,0,L,N),m),"lower collapse");
        low[i]=[z,c];cnt[c]++;
      }
      ck(cnt[0]===dl/2&&cnt[1]===dl/2,"lower equal masses");
      for(let i=0;i<dl*du;i++){
        const z=encode(repeat(decode(i,m,t+u),0,L,N),m),[lo,c]=low[i%dl];
        ck(z===lo+dl*R[c][Math.floor(i/dl)]&&!seen.has(z),"closed two-term permutation");
        if(L%N===0)ck(i===z,"periodic identity");
        seen.add(z);columns++;
      }
      fixtures++;
    }
  }
  return {fixtures,columns,upperColumns};
}
const eye=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>BigInt(i===j)));
const zero=n=>Array.from({length:n},()=>Array(n).fill(0n));
const tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
const mm=(A,B)=>A.map(r=>tr(B).map(s=>r.reduce((a,x,j)=>a+x*s[j],0n)));
const add=(A,B)=>A.map((r,i)=>r.map((x,j)=>x+B[i][j]));
const mul=(A,a)=>A.map(r=>r.map(x=>x*a));
const trace=A=>A.reduce((s,r,i)=>s+r[i],0n);
const same=(A,B)=>A.every((r,i)=>r.every((x,j)=>x===B[i][j]));
const big=A=>A.map(r=>r.map(BigInt));
function parity(n){let p=0;for(;n;n&=n-1)p^=1;return p}
function tensors(L){
  const W=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>BigInt(parity(i&j)?-1:1)));
  const B=[0,1].map(c=>[0,1].map(d=>{
    const A=zero(4);for(let i=0;i<4;i++){const x=i&1,y=i>>1,z=x+y+c;if((z>>1)===d)A[x+2*(z&1)][i]=1n}return mm(A,W)
  }));
  const D=1<<L,T=Array.from({length:16},()=>zero(D));
  for(let c=0;c<D;c++)for(let d=0;d<D;d++){
    let U=eye(4);for(let j=0;j<L;j++)U=mm(B[c>>j&1][d>>j&1],U);
    for(let i=0;i<4;i++)for(let o=0;o<4;o++)T[4*o+i][c][d]=U[o][i];
  }return T;
}
function bridge(){
  let rows=[];
  // Previously published stationary matrices at L=1,2. The extra
  // rightmost unnormalized Walsh means Kraus denominator 2^(L+1).
  for(const L of [1,2]){
    const D=1<<L,den=BigInt(4*D*D),G=eye(D),gd=BigInt(D);
    const H=L===1?eye(D):big([[15,0,0,5],[0,15,-3,0],[0,-3,15,0],[5,0,0,15]]),hd=L===1?1n:15n;
    const T=tensors(L),F=X=>T.reduce((A,B)=>add(A,mm(mm(B,X),tr(B))),zero(D)),E=X=>T.reduce((A,B)=>add(A,mm(mm(tr(B),X),B)),zero(D));
    ck(same(F(H),mul(H,den))&&same(E(G),mul(G,den)),"pinned stationary equations");
    ck(trace(mm(G,H))===gd*hd,"trace one");
    const C=E(eye(D)),p=rat(trace(mm(C,C)),trace(C)**2n),GH=mm(G,H),P=rat(trace(mm(GH,GH)),(gd*hd)**2n);
    const mG=rat(BigInt(D)*trace(mm(mm(G,G),H)),gd*gd*hd),mH=rat(trace(mm(G,mm(H,H))),gd*hd*hd);
    ck(eq(p,rat(1,D))&&eq(P,L===1?rat(1,2):rat(121,450)),"pinned purities");
    ck(eq(mG,rat(1))&&eq(mH,L===1?rat(1):rat(242,225)),"weighted moments");
    let trimmed=null;
    if(L===2){
      const Q=big([[1,0,0,-1],[0,1,1,0],[0,1,1,0],[-1,0,0,1]]),Hg=mm(H,Q);
      ck(same(mm(Q,Q),mul(Q,2n))&&same(mm(Q,H),mm(H,Q)),"spectral projector");
      const R=mm(E(G),Hg),d0=den*gd*2n*hd;
      const mass=rat(trace(R),d0),pur=rat(trace(mm(R,R)),d0*d0);
      ck(eq(mass,rat(11,30))&&eq(pur,rat(61,900)),"trimmed Gram");
      trimmed={mass:fmt(mass),purity:fmt(pur)};
    }
    rows.push({L,p_local:fmt(p),p_spatial:fmt(P),moment_G:fmt(mG),moment_H:fmt(mH),trimmed});
  }
  // Noncommuting fixed points for independent rank-one CP fixture.
  const G=big([[1,0],[0,4]]),H=big([[25,15],[15,25]]),gd=5n,hd=25n,den=125n;
  const T=[[5n,3n],[0n,4n]].flatMap(h=>[[1n,0n],[0n,2n]].map(g=>h.map(a=>g.map(b=>a*b))));
  const F=X=>T.reduce((A,B)=>add(A,mm(mm(B,X),tr(B))),zero(2)),E=X=>T.reduce((A,B)=>add(A,mm(mm(tr(B),X),B)),zero(2));
  ck(!same(mm(G,H),mm(H,G))&&same(F(H),mul(H,den))&&same(E(G),mul(G,den)),"noncommuting stationary fixture");
  const Gg=big([[1,0],[0,0]]),Hg=mm(H,big([[1,-1],[-1,1]])),R=mm(E(Gg),Hg),d0=den*gd*2n*hd;
  const keep=rat(trace(R),d0),pur=rat(trace(mm(R,R)),d0*d0);
  ck(eq(keep,rat(1,25))&&eq(pur,rat(1,625)),"noncommuting trimmed Gram");
  return {actual_rows:rows,noncommuting_fixture:{retained:fmt(keep),trimmed_purity:fmt(pur)}};
}
function run(){return {status:"PASS_EXACT_SPATIAL_BRIDGE_AND_CLOCK_COUNTEREXAMPLE",parent:"5dce4c096ccc4957e0b05d1fd5ef4f1b0dab64bb",local:local(),spatial:spatial(),bridge:bridge(),qpu_seconds:0,native_compilations:0}}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
