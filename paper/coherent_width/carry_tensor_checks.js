"use strict";
// Independent exact check of the carry-tensor representation.
// Node.js >=18, no dependencies. All amplitude tests use BigInt.
// Modular ranks are lower bounds on rational operator Schmidt rank.
const P=1009;
const check=(x,m)=>{if(!x)throw Error(m)};
function parity(n){let p=0;for(;n;n&=n-1)p^=1;return p;}
function makeMPO(L){
  const D=1<<L;
  const T=Array.from({length:16},()=>Array.from({length:D},()=>new Int32Array(D)));
  for(let c=0;c<D;c++)for(let i=0;i<4;i++){
    let v=new Int32Array(4*D);v[i]=1;
    for(let j=0;j<L;j++){
      const w=new Int32Array(4*D);
      for(let k=0;k<(1<<j);k++)for(let a=0;a<4;a++){
        const z=v[4*k+a];if(!z)continue;
        const x=a&1,y=a>>1,s=x+y+((c>>j)&1);
        const o=x|((s&1)<<1),b=k|((s>>1)<<j);
        if(j===L-1)w[4*b+o]+=z;
        else for(let t=0;t<4;t++)w[4*b+t]+=parity(o&t)?-z:z;
      }v=w;
    }
    for(let o=0;o<4;o++)for(let k=0;k<D;k++)T[4*o+i][c][k]=v[4*k+o];
  }return {L,D,T};
}
const mod=x=>((x%P)+P)%P;
function inv(x){
  let a=x,b=P-2,y=1;
  while(b){if(b&1)y=y*a%P;a=a*a%P;b>>=1;}
  check(x*y%P===1,"field inverse");return y;
}
function spanStep(rows,T,transpose,D){
  const piv=Array(D).fill(null);let rank=0;
  for(const mat of T)for(const row of rows){
    const v=new Int32Array(D);
    if(transpose){
      for(let j=0;j<D;j++){let s=0;for(let i=0;i<D;i++)s+=row[i]*mat[j][i];v[j]=mod(s);}
    }else{
      const sums=new Float64Array(D);
      for(let i=0;i<D;i++){const a=row[i];if(a)for(let j=0;j<D;j++)sums[j]+=a*mat[i][j];}
      for(let j=0;j<D;j++){check(Number.isSafeInteger(sums[j]),"integer accumulator");v[j]=mod(sums[j]);}
    }
    for(let k=0;k<D;k++){
      const a=v[k];if(!a)continue;
      const u=piv[k];
      if(u){for(let j=k;j<D;j++)v[j]=mod(v[j]-a*u[j]);}
      else{
        const b=inv(a);for(let j=k;j<D;j++)v[j]=v[j]*b%P;
        piv[k]=v;rank++;break;
      }
    }
    if(rank===D)return piv;
  }
  return piv.filter(x=>x!==null);
}

function fourAdderMinor(){
  const {D,T}=makeMPO(4),rows=[],words=[],piv=Array(D).fill(null);
  for(let a=0;a<16&&rows.length<D;a++)for(let b=0;b<16&&rows.length<D;b++){
    const row=Array(D).fill(0n);
    for(let j=0;j<D;j++)for(let i=0;i<D;i++)row[j]+=BigInt(T[a][0][i])*BigInt(T[b][i][j]);
    const v=row.map(x=>mod(Number(x)));
    for(let k=0;k<D;k++){
      if(!v[k])continue;
      if(piv[k]){const t=v[k];for(let j=k;j<D;j++)v[j]=mod(v[j]-t*piv[k][j]);}
      else{
        const t=inv(v[k]);for(let j=k;j<D;j++)v[j]=v[j]*t%P;
        piv[k]=v;rows.push(row);words.push([a,b]);break;
      }
    }
  }
  check(rows.length===D,"four-adder prefix witness");
  const cols=T.map(M=>M.map(r=>Array.from(r).reduce((s,x)=>s+BigInt(x),0n)));
  const A=rows.map(r=>cols.map(c=>r.reduce((s,x,i)=>s+x*c[i],0n)));
  const B=A.map(r=>r.slice());let sign=1n,den=1n;
  for(let k=0;k<D-1;k++){
    let p=k;while(p<D&&!B[p][k])p++;check(p<D,"minor pivot");
    if(p!==k){[B[k],B[p]]=[B[p],B[k]];sign=-sign;}
    const u=B[k][k];
    for(let i=k+1;i<D;i++)for(let j=k+1;j<D;j++){
      const z=B[i][j]*u-B[i][k]*B[k][j];check(z%den===0n,"exact Bareiss division");B[i][j]=z/den;
    }
    for(let i=k+1;i<D;i++)B[i][k]=0n;
    den=u;
  }
  const det=sign*B[D-1][D-1];check(det!==0n&&det%BigInt(P)!==0n,"minor determinant");
  return {prefix_words:words,suffix_symbols:Array.from({length:D},(_,i)=>i),integer_determinant:String(det),determinant_mod_prime:mod(Number(det%BigInt(P)))};
}
function rankCertificates(){
  for(let d=2;d*d<=P;d++)check(P%d!==0,"prime field");
  const out=[];
  for(let L=1;L<=8;L++){
    const {D,T}=makeMPO(L);
    const e=new Int32Array(D);e[0]=1;
    let l=[e],r=[new Int32Array(D).fill(1)],left=[],right=[];
    for(let k=1;k<=L+1;k++){
      if(l.length<D){l=spanStep(l,T,false,D);left.push(l.length);}
      if(r.length<D){r=spanStep(r,T,true,D);right.push(r.length);}
      if(l.length===D&&r.length===D)break;
    }
    check(l.length===D&&r.length===D,"full modular span");
    // Once full, both spans stay full: the union of the row/column
    // spaces of the local matrices is full at the first saturation.
    out.push({adders:L,bond:D,left_ranks:left,right_ranks:right,
      min_prefix_sites:left.length,min_suffix_sites:right.length,
      exact_rank_on_all_qualifying_cuts:D});
  }return {prime:P,certificates:out,four_adder_minor:fourAdderMinor()};
}
function directAdder(v,m){
  const w=Array(v.length).fill(0n);
  for(let i=0;i<v.length;i++){
    let x=0,y=0,o=0;
    for(let j=0;j<m;j++){const a=(i>>(2*j))&3;x|=(a&1)<<j;y|=(a>>1)<<j;}
    const s=(x+y)&((1<<m)-1);
    for(let j=0;j<m;j++)o|=(((x>>j)&1)|(((s>>j)&1)<<1))<<(2*j);
    w[o]=v[i];
  }return w;
}
function directH(v){
  v=v.slice();
  for(let b=1;b<v.length;b<<=1)for(let j=0;j<v.length;j+=2*b)for(let i=j;i<j+b;i++){
    const a=v[i],c=v[i+b];v[i]=a+c;v[i+b]=a-c;
  }return v;
}
function directRun(inp,L){
  let v=[1n];
  for(const w of inp)v=w.flatMap(a=>v.map(b=>a*b));
  for(let j=0;j<L;j++){v=directAdder(v,inp.length);if(j+1<L)v=directH(v);}
  return v;
}
function contractInput(M,inp){
  const {D,T}=M;
  return inp.map(v=>Array.from({length:4},(_,s)=>Array.from({length:D},(_,a)=>
    Array.from({length:D},(_,b)=>v.reduce((z,x,i)=>z+x*BigInt(T[4*s+i][a][b]),0n)))));
}
function stateAmplitudes(T,D){
  const e=Array(D).fill(0n);e[0]=1n;
  const v=Array(4**T.length).fill(0n);
  function visit(j,x,u){
    if(j===T.length){v[x]=u.reduce((a,b)=>a+b,0n);return;}
    for(let s=0;s<4;s++){
      const w=Array(D).fill(0n),a=T[j][s];
      for(let i=0;i<D;i++)if(u[i])for(let k=0;k<D;k++)if(a[i][k])w[k]+=u[i]*a[i][k];
      visit(j+1,x|(s<<(2*j)),w);
    }
  }visit(0,0,e);return v;
}
const zero=D=>Array.from({length:D},()=>Array(D).fill(0n));
// Expectation numerator of the (possibly non-Hermitian) monomial X^x Z^z.
// The usual Pauli factor i^popcount(x&z) can be restored separately.
function expectation(T,D,x,z){
  let E=zero(D);E[0][0]=1n;
  for(let j=0;j<T.length;j++){
    const a=(x>>(2*j))&3,b=(z>>(2*j))&3,W=zero(D);
    for(let t=0;t<4;t++){
      const B=T[j][t],A=T[j][t^a],p=parity(t&b)?-1n:1n;
      const F=zero(D);
      for(let i=0;i<D;i++)for(let k=0;k<D;k++)if(E[i][k])for(let h=0;h<D;h++)if(B[k][h])F[i][h]+=E[i][k]*B[k][h];
      for(let k=0;k<D;k++)for(let i=0;i<D;i++)if(A[k][i])for(let h=0;h<D;h++)if(F[k][h])W[i][h]+=p*A[k][i]*F[k][h];
    }E=W;
  }return E.reduce((s,r)=>s+r.reduce((a,b)=>a+b,0n),0n);
}
function denseExpectation(v,x,z){
  let t=0n;for(let i=0;i<v.length;i++)t+=(parity(i&z)?-1n:1n)*v[i^x]*v[i];return t;
}
function exactChecks(){
  let cases=0,amplitudes=0,observables=0,normalizations=0;
  let seed=0x7499af13;
  function rnd(n){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)%n;}
  for(let L=1;L<=4;L++){
    const M=makeMPO(L),D=M.D;
    function test(inp){
      const m=inp.length,d=4**m,v=directRun(inp,L),T=contractInput(M,inp),w=stateAmplitudes(T,D);
      for(let i=0;i<d;i++){check(v[i]===w[i],"exact amplitude mismatch");amplitudes++;}
      const inputNorm=inp.reduce((p,a)=>p*a.reduce((s,x)=>s+x*x,0n),1n);
      const n=expectation(T,D,0,0);
      check(n===inputNorm*(1n<<BigInt(2*m*(L-1))),"normalization");normalizations++;
      for(const [x,z] of [[0,0],[1,0],[0,d-1],[rnd(d),rnd(d)],[rnd(d),rnd(d)]]){
        check(expectation(T,D,x,z)===denseExpectation(v,x,z),"exact expectation");observables++;
      }cases++;
    }
    for(let s=0;s<16;s++)test(Array.from({length:2},(_,j)=>Array.from({length:4},(_,i)=>BigInt(i===((s>>(2*j))&3)))));
    for(let m=3;m<=5;m++)for(let i=0;i<3;i++){
      const inp=Array.from({length:m},()=>Array.from({length:4},()=>BigInt(rnd(3)-1)));
      for(const w of inp)if(!w.some(x=>x!==0n))w[0]=1n;
      test(inp);
    }
  }return {cases,amplitude_comparisons:amplitudes,observable_comparisons:observables,normalizations};
}
function run(){return {status:"EXACT_CPU_CHECKS",parent:"eb5c8d2327b184d10556548720b1a24944059c86",tests:exactChecks(),ranks:rankCertificates(),qpu_seconds:0,native_compilations:0};}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
