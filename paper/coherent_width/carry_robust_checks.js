"use strict";
// Integer certificate. Floating Cholesky only proposes a rational factor.
const check=(x,m)=>{if(!x)throw Error(m)};
const parity=x=>{let p=0;for(;x;x&=x-1)p^=1;return p};
function tensors(L){
  const D=2**L,T=Array.from({length:16},()=>Array.from({length:D},()=>new Int32Array(D)));
  check(16*4**(2*(L-1))<2**31,"local integer safety");
  for(let c=0;c<D;c++)for(let i=0;i<4;i++){
    let v=new Int32Array(4*D);v[i]=1;
    for(let j=0;j<L;j++){
      const w=new Int32Array(4*D);
      for(let k=0;k<2**j;k++)for(let a=0;a<4;a++){
        const s=(a&1)+(a>>1)+((c>>j)&1),o=(a&1)|((s&1)<<1),b=k|((s>>1)<<j),z=v[4*k+a];
        if(j+1===L)w[4*b+o]+=z;
        else for(let t=0;t<4;t++)w[4*b+t]+=(parity(o&t)?-z:z);
      }v=w;
    }
    for(let o=0;o<4;o++)for(let k=0;k<D;k++)T[4*o+i][c][k]=v[4*k+o];
  }return T;
}
function gramPower(L,h){
  const D=2**L,N=D*D,T=tensors(L),S=[];let maxRow=0;
  // Row and column ordering: (a,b) and (i,j), respectively.
  for(let a=0;a<D;a++)for(let b=0;b<D;b++){
    const r=new Int32Array(N);
    for(const M of T)for(let i=0;i<D;i++)if(M[a][i])for(let j=0;j<D;j++)r[i*D+j]+=M[a][i]*M[b][j];
    let ids=[],vals=[],l1=0;
    for(let k=0;k<N;k++)if(r[k]){ids.push(k);vals.push(r[k]);l1+=Math.abs(r[k]);}
    maxRow=Math.max(maxRow,l1);S.push([Int32Array.from(ids),Int32Array.from(vals)]);
  }
  let R=Array.from({length:N},(_,i)=>{const v=new Float64Array(N);v[i]=1;return v}),maxR=1;
  for(let j=0;j<h;j++){
    check(maxR*maxRow<2**53,"matrix product integer safety");
    const W=Array.from({length:N},()=>new Float64Array(N));let next=0;
    for(let i=0;i<N;i++){
      const [ids,vals]=S[i],w=W[i];
      for(let k=0;k<ids.length;k++){
        const r=R[ids[k]],c=vals[k];
        for(let p=0;p<N;p++)w[p]+=c*r[p];
      }
      for(let p=0;p<N;p++)next=Math.max(next,Math.abs(w[p]));
    }R=W;maxR=next;
  }
  const C=Array.from({length:N},(_,u)=>Float64Array.from({length:N},(_,v)=>R[Math.floor(u/D)*D+Math.floor(v/D)][(u%D)*D+v%D]));
  return {C,D,N,den:2**(2*L*h),maxR,maxRow};
}
function positive(L,h,alpha,proposal){
  const {C,D,N,den,maxR,maxRow}=gramPower(L,h),Q=2**25,scale=Q*Q;
  check(scale%den===0&&Number.isSafeInteger(alpha*scale),"dyadic common denominator");
  // Numerical Cholesky proposal. Soundness depends only on the integer residual below.
  const F=Array.from({length:N},()=>new Float64Array(N));
  for(let i=0;i<N;i++)for(let j=0;j<=i;j++){
    let s=C[i][j]/den-(i===j?proposal:0);
    for(let k=0;k<j;k++)s-=F[i][k]*F[j][k];
    if(i===j){check(s>0,"numerical proposal pivot");F[i][j]=Math.sqrt(s)}
    else F[i][j]=s/F[j][j];
  }
  const B=F.map(r=>Float64Array.from(r,x=>Math.round(Q*x)));
  for(const row of B){let v=0;for(const x of row){check(Number.isSafeInteger(x*x),"integer square");v+=x*x;check(Number.isSafeInteger(v),"norm accumulator");}check(v<=scale,"dot-product safety");}
  // For each pair, sum of absolute products <= Q^2 by Cauchy-Schwarz.
  // All intermediate products and sums are therefore exact binary64 integers.
  const diag=new Float64Array(N),off=new Float64Array(N);let traceNumerator=0n;
  for(let i=0;i<N;i++)for(let j=0;j<=i;j++){
    check(C[i][j]===C[j][i],"Choi symmetry");
    let s=0;for(let k=0;k<=j;k++)s+=B[i][k]*B[j][k];
    const c=C[i][j]*(scale/den),a=i===j?alpha*scale:0;
    check(Number.isSafeInteger(c)&&Math.abs(c)+Math.abs(s)+a<2**53,"residual integer safety");
    const e=c-a-s;
    if(i===j){diag[i]=e;traceNumerator+=BigInt(C[i][i]);}
    else{off[i]+=Math.abs(e);off[j]+=Math.abs(e);check(Number.isSafeInteger(off[i])&&Number.isSafeInteger(off[j]),"row sum safety");}
  }
  let margin=Infinity;for(let i=0;i<N;i++)margin=Math.min(margin,diag[i]-off[i]);
  check(margin>0&&traceNumerator===BigInt(D)*BigInt(den),"exact positive residual or normalization");
  return {L,h,D,choi_dimension:N,alpha,proposal,factor_grid:Q,residual_denominator:scale,min_diagonal_dominance_numerator:margin,max_integer_power_entry:maxR,max_transfer_row_l1:maxRow,trace:D,half_rank_error_floor:D*D*alpha*alpha/2,mean_deficit_scale:D*(D-1)*alpha*alpha};
}
const rot=(x,n)=>((x<<1)&((1<<n)-1))|(x>>(n-1));
function homogeneousWitness(){
  let cases=0,histories=0,additions=0;
  for(let t=1;t<=8;t++)for(let u=1;u<=8;u++)for(let L=1;L<=Math.min(t,u);L++){
    const low=new Set(),high=new Set();
    for(let a=0;a<2**L;a++){
      let x=a<<(t-L),y=1<<(t-1),v=0,cword=0;
      const mask=(1<<t)-1,umask=(1<<u)-1;
      for(let j=0;j<L;j++){
        const sum=x+y,c=sum>>t; y=sum&mask;
        check(c===((a>>(L-1-j))&1),"carry history");
        check((v&1)===0,"fresh high bit");
        v=(v+c)&umask;cword=(cword<<1)|c;additions++;
        if(j+1<L){y^=x;check(y===1<<(t-1),"low reset");x=rot(x,t);v=rot(v,u);}
      }
      check(cword===a&&v===a,"high history");
      low.add(x*(1<<t)+y);high.add(v);histories++;
    }
    check(low.size===2**L&&high.size===2**L,"orthogonal Schmidt words");cases++;
  }
  return {width_depth_fixtures:cases,histories,additions};
}
function siteLocalWitness(){
  // In the order a=x+2y, U=CX_{y->x} H_x and P=|+><+|_x tensor I.
  // U P has the action |b,c> -> |c,c>/sqrt(2).
  // Check the numerator of U P on each basis word, with sqrt(2) omitted.
  for(let a=0;a<4;a++)for(let o=0;o<4;o++){
    let sum=0;
    for(let p=0;p<4;p++){
      const px=p&1,py=p>>1,oy=o>>1,ox=o&1;
      if(py!==(a>>1)||py!==oy)continue;
      // U's Hadamard numerator followed by y->x CX.
      sum+=((px&(ox^oy))?-1:1);
    }
    check(sum===2*Number(o===3*(a>>1)),"partial isometry numerator");
  }
  let cases=0,words=0,additions=0;
  for(let t=1;t<=8;t++)for(let u=1;u<=8;u++)for(let L=1;L<=Math.min(t,u);L++){
    const m=t+u,mask=(1<<m)-1,high=new Set();
    for(let a=0;a<2**L;a++){
      const initial=a<<(t-L);let b=initial,x=0,y=0;
      for(let j=0;j<L;j++){
        x=b;y=(b+b)&mask;additions++;
        check(y===((b<<1)&mask),"adder shift on equal pairs");
        if(j+1<L)b=y; // |x,y> -> |y,y> per site, common scalar omitted.
      }
      check(x===(initial<<(L-1))&&y===(initial<<L),"no lost selected bits");
      const outx=x>>t,outy=y>>t;
      check(outy===a&&outx===(a>>1),"high history");
      high.add(outx*(1<<u)+outy);words++;
    }
    check(high.size===2**L,"distinct high histories with low references");
    cases++;
  }
  return {width_depth_fixtures:cases,selected_words:words,additions,partial_isometry_entries:16};
}
function run(){const configs=[[1,2,1/4,5/16],[2,3,1/8,17/128],[3,4,5/128,21/512],[4,5,13/1024,27/2048],[5,5,1/512,33/16384]];
  return {status:"EXACT_DYADIC_RESIDUAL_CERTIFICATES",parent:"516f7e1f38e8ed9cc4a7266df996cf8616ef4063",rows:configs.map(x=>positive(...x)),homogeneous_witness:homogeneousWitness(),site_local_witness:siteLocalWitness(),qpu_seconds:0,native_compilations:0};}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
