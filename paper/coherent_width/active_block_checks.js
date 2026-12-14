"use strict";
// Exact local support checks for ACTIVE_BLOCK_RIGIDITY.md.
// Node.js >=18; no dependencies. No approximate-unitary optimizer.
const ck=(ok,msg)=>{if(!ok)throw Error(msg)};
function pc(x){let k=0;while(x){x&=x-1;k++}return k}
const par=x=>pc(x)&1;
function fwht(a){
  for(let h=1;h<a.length;h*=2)
    for(let i=0;i<a.length;i+=2*h)
      for(let j=i;j<i+h;j++){
        const x=a[j],y=a[j+h];a[j]=x+y;a[j+h]=x-y;
      }
  return a;
}
function perm(w,m,s){
  const R=1<<m,x=w&(R-1),y=w>>m;
  return x+R*((y+s*x)&(R-1));
}
function sp(a,b,n){
  const z=(1<<n)-1;
  return par(((a&z)&(b>>n))^((b&z)&(a>>n)));
}
function add(B,p){
  while(p){
    const k=31-Math.clz32(p);
    if(B[k])p^=B[k];else{B[k]=p;return 1}
  }
  return 0;
}
function support(m,s,p,pi){
  const n=2*m,N=1<<n,a=p&(N-1),b=p>>n,rows=new Map();
  for(let w=0;w<N;w++){
    const q=pi[w],d=q^pi[w^a];
    if(!rows.has(d))rows.set(d,new Int32Array(N));
    rows.get(d)[q]=par(b&w)?-1:1;
  }
  let sq=0,out=[];
  for(const [d,row] of rows)for(const [z,c] of fwht(row).entries()){
    if(c){out.push([d|(z<<n),c]);sq+=c*c}
  }
  ck(sq===N*N,"Pauli Parseval");return out;
}
function inW(p,m){
  const R=1<<m,e=R>>1,a=p&(R-1),b=(p>>m)&(R-1),r=p>>(3*m);
  return (a===0||a===e)&&(b===0||b===e)&&r<=1;
}
function tr(p,m){
  const R=1<<m,a=p&(R-1),b=(p>>m)&(R-1),l=(p>>(2*m))&(R-1),r=p>>(3*m);
  return a|((a^b)<<m)|((l^r)<<(2*m))|(r<<(3*m));
}
function H(p,m){const n=2*m,N=1<<n;return (p>>n)|((p&(N-1))<<n)}
function plane(a,b){return [a,b,a^b].sort((x,y)=>x-y)}
function main(){
  const r={status:"PASS_EXACT_ACTIVE_BLOCK_CHECKS",carry_spectra:[],
    pauli_supports:[],symplectic_fourspaces_m2:{},spectator_planes:[],
    upper_bound_basis_cases:0};
  // Analytic Fourier support and signed coefficients of the carry multiplexer.
  for(let m=2;m<=9;m++){
    const d=m-1,R=1<<d,N=R*R;
    const a=new Int32Array(N);
    for(let p=0;p<R;p++){
      const t=(R-1)^p,j=t?31-Math.clz32(t):-1;
      for(let q=0;q<R;q++)a[p|(q<<d)]=j>=0&&((q>>j)&1)?-1:1;
    }
    fwht(a);let count=0,sq=0,rank=0,B=[];
    for(let k=0;k<N;k++){
      const u=k&(R-1),v=k>>d;
      let expected=0;
      if(v===0)expected=par(u)?-R:R;
      else if((v&(v-1))===0){
        const j=31-Math.clz32(v);
        if((u&(v-1))===0){
          const high=(R-1)^((v<<1)-1);
          expected=(par(u&high)?-1:1)*R*v;
        }
      }
      ck(a[k]===expected,"carry Walsh spectrum");
      if(a[k]){count++;sq+=a[k]*a[k];rank+=add(B,k)}
    }
    ck(sq===N*N&&rank===2*d,"full affine direction span");
    // Recover the actual high output bit from the same selector, both signs.
    const A=1<<m,low=A/2;
    for(const s of [-1,1])for(let w=0;w<A*A;w++){
      const x=w&(A-1),y=w>>m;
      let p=(x^y)&(low-1);if(s<0)p^=low-1;
      const t=(low-1)^p,j=t?31-Math.clz32(t):-1;
      const c=j<0?0:((x>>j)&1);
      ck(((perm(w,m,s)>>(2*m-1))&1)===(((x>>d)^(y>>d)^c)&1),"carry selector");
      const w0=w&~low;
      ck((perm(w,m,s)^(((x>>d)&1)<<(2*m-1)))===
         (perm(w0,m,s)|(((x>>d)&1)<<d)),"spectator upper bound");
      r.upper_bound_basis_cases++;
    }
    r.carry_spectra.push({m,nonzero:count,affine_rank:rank,coefficients:N,
      selector_cases:2*A*A});
  }
  // Full exact Pauli supports, independently verify transport classification.
  const S2={};
  for(let m=2;m<=3;m++){
    const n=2*m,N=1<<n,R=1<<m,e=R>>1;
    for(const s of [-1,1]){
      const pi=Array.from({length:N},(_,w)=>perm(w,m,s));
      let paulis=0,coefficients=0,highFixed=0;
      const arr=[];
      for(let p=0;p<N*N;p++){
        const supp=support(m,s,p,pi);arr[p]=supp.map(x=>x[0]);
        coefficients+=supp.length;
        ck((supp.length===1)===inW(p,m),"fixed Pauli classifier");
        if(supp.length===1){paulis++;ck(supp[0][0]===tr(p,m),"fixed Pauli action")}
        const a=p&(R-1),b=(p>>m)&(R-1),z=p>>(3*m);
        if((a===0||a===e)&&(b===0||b===e)&&z>=2){
          const base=supp[0][0],lower=(e-1)|((e-1)<<m);
          for(const [q,c] of supp){
            ck(((q^base)&(N-1))===0&&(((q^base)>>n)&~lower)===0,
               "high phase variation lies in lower Z");
            ck(2*Math.abs(c)<=N,"high phase correlation bound");
          }
          highFixed++;
        }
      }
      if(m===2)S2[s]=arr;
      r.pauli_supports.push({m,sign:s,images:N*N,nonzero_coefficients:coefficients,
        singleton_images:paulis,high_phase_fixed_shift_images:highFixed});
    }
  }
  // Exhaust every nondegenerate 4-dimensional Pauli subspace on 4 qubits.
  // These cover every candidate 2+2 block decomposition, not just wire cuts.
  {
    const n=4,N=256,planes=[];
    for(let a=1;a<N;a++)for(let b=a+1;b<N;b++)
      if((a^b)>b&&sp(a,b,n))planes.push([a,b]);
    ck(planes.length===5440,"symplectic plane count");
    const spaces=new Set();
    function canonical(a,b,c,d){
      const B=new Uint8Array(8);
      for(let p of [a,b,c,d])ck(add(B,p)===1,"independent plane sum");
      for(let i=0;i<8;i++)if(B[i])for(let j=i+1;j<8;j++)
        if(B[j]&(1<<i))B[j]^=B[i];
      let key=0;for(const p of B)if(p)key=(key<<8)|p;
      return key>>>0;
    }
    for(const [a,b] of planes){
      const comp=[];
      for(let c=1;c<N;c++)if(!sp(a,c,n)&&!sp(b,c,n))comp.push(c);
      for(let i=0;i<comp.length;i++)for(let j=i+1;j<comp.length;j++){
        const c=comp[i],d=comp[j];
        if((c^d)>d&&sp(c,d,n))spaces.add(canonical(a,b,c,d));
      }
    }
    ck(spaces.size===91392,"symplectic four-space count");
    for(const s of [-1,1]){
      let valid=0,minImageRank=8;
      for(const key of spaces){
        let B=[],rank=0;
        for(let j=0;j<4;j++)for(const p of S2[s][(key>>>(8*j))&255])
          rank+=add(B,p);
        if(rank===4)valid++;
        minImageRank=Math.min(minImageRank,rank);
      }
      ck(valid===0&&minImageRank>4,"no 2+2 factorization");
      r.symplectic_fourspaces_m2[s]={spaces:spaces.size,
        valid_two_plus_two:valid,min_generator_image_support_rank:minImageRank};
    }
  }
  // All transported one-qubit symplectic planes, all sign strings.
  // The Pauli action is identical modulo phases for + and -.
  for(let m=2;m<=6;m++){
    const R=1<<m,e=R>>1,W=[];
    for(const a of [0,e])for(const b of [0,e])
      for(let l=0;l<R;l++)for(const z of [0,1])
        W.push(a|(b<<m)|(l<<(2*m))|(z<<(3*m)));
    W.sort((a,b)=>a-b);
    // Direct signed-permutation test for every W label at this width.
    for(const s of [-1,1]){
      const N=R*R,pi=Array.from({length:N},(_,w)=>perm(w,m,s));
      for(const p of W){
        const q=tr(p,m),a=p&(N-1),b=p>>(2*m),d=q&(N-1),z=q>>(2*m);
        for(let w=0;w<N;w++){
          ck((pi[w^a]^pi[w])===d&&par(b&w)===par(z&pi[w]),"W action");
        }
      }
    }
    let one=0,two=0,three=0;
    for(let i=1;i<W.length;i++)for(let j=i+1;j<W.length;j++){
      const a=W[i],b=W[j];if((a^b)<=b||!sp(a,b,2*m))continue;
      one++;
      // Seed at first adder output. Only the planes whose H image
      // lies in W can survive a second adder.
      const c=H(a,m),d=H(b,m);
      if(!inW(c,m)||!inW(d,m))continue;
      two++;
      if(inW(H(tr(c,m),m),m)&&inW(H(tr(d,m),m),m))three++;
    }
    ck(one===2**(2*(m+1))&&two===1&&three===0,"spectator plane frontier");
    r.spectator_planes.push({m,transportable_labels:W.length,
      one_adder:one,two_adders:two,three_adders:three,
      signed_basis_checks:2*W.length*R*R});
  }
  return r;
}
console.log(JSON.stringify(main(),null,2));
