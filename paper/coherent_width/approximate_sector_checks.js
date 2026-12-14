"use strict";
// Independent finite checks of the local estimates in APPROXIMATE_SECTORS.md.
// Integer counts and unnormalized Walsh transforms; no floating comparisons.
const assert=(x,msg)=>{if(!x)throw Error(msg)};
const pc=x=>{let n=0;while(x){x&=x-1;n++}return n};
const parity=x=>pc(x)&1;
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
function main(){
  const r={status:"PASS_EXACT_LOCAL_ESTIMATES",diagonal_masks:0,
    diagonal_coefficients:0,combined_shift_basis_cases:0,
    displacement_masks:0,displacement_basis_cases:0,
    collision_masks:0,collision_basis_cases:0,
    collision_max_numerator:0,collision_max_denominator:1,
    m2_pauli_images:0,m2_nonzero_coefficients:0};
  // Highest target bit and equal Walsh weights in opposite local pairs.
  // Arbitrary x masks only translate Fourier frequencies.
  for(let m=2;m<=6;m++){
    const R=1<<m,N=R*R;
    for(const s of [-1,1])for(let b=2;b<R;b++){
      const t=31-Math.clz32(b),e=1<<(t-1),h=e|(e<<m);
      const a=fwht(Int32Array.from({length:N},(_,w)=>
        parity(b&(perm(w,m,s)>>m))?-1:1));
      const sums=[0,0,0,0];
      for(let k=0;k<N;k++){
        assert(a[k]*a[k]===a[k^h]*a[k^h],"opposite pair");
        if(a[k])assert(((k>>m)>>(t))===1,"highest y frequency");
        const i=((k&e)?1:0)+((k&(e<<m))?2:0);
        sums[i]+=a[k]*a[k];
      }
      assert(sums.every(v=>4*v===N*N),"four marginal weights");
      r.diagonal_masks++;r.diagonal_coefficients+=N;
    }
  }
  // Combined shift at bit j produces a deterministic diagonal commutator.
  for(let m=2;m<=7;m++){
    const R=1<<m,N=R*R;
    for(const s of [-1,1])for(let j=0;j<m-1;j++){
      const h=(1<<j)|(1<<(m+j)),q=1<<(m+j+1);
      for(let w=0;w<N;w++){
        const z=((perm(w,m,s)^perm(w^h,m,s))&q)?1:0;
        assert(z===(parity(w&h)^(s===1?1:0)),"combined displacement");
        r.combined_shift_basis_cases++;
      }
    }
  }
  // Every nonconstant full displacement has largest atom <= 1/2.
  for(let m=2;m<=5;m++){
    const R=1<<m,N=R*R,e=R>>1;
    for(const s of [-1,1]){
      const p=Array.from({length:N},(_,w)=>perm(w,m,s));
      for(let v=0;v<N;v++){
        const hist=new Int32Array(N);let mx=0;
        for(let w=0;w<N;w++)mx=Math.max(mx,++hist[p[w]^p[w^v]]);
        const a=v&(R-1),b=v>>m;
        const fixed=(a===0||a===e)&&(b===0||b===e);
        assert(fixed?mx===N:2*mx<=N,"full displacement atom");
        r.displacement_masks++;r.displacement_basis_cases+=N;
      }
    }
  }
  // Conditional collision mass when the second-port shift is 0 or 1.
  // Condition on output x and low bit of output y, then vary higher y.
  for(let m=3;m<=7;m++){
    const R=1<<m,M=R>>1,e=M,den=2*R*M*M;
    for(const s of [-1,1])for(let a=0;a<R;a++)for(let b=0;b<=1;b++){
      let num=0,bad=0;
      for(let x=0;x<R;x++)for(let q0=0;q0<2;q0++){
        const y0=q0^(x&1),delta=s*((x^a)-x)+(y0^b)-y0;
        const step=(Math.floor((q0+delta)/2))&(M-1);
        if(step!==0&&step!==M/2)bad++;
        const hist=new Int32Array(M);
        for(let t=0;t<M;t++)hist[t^((t+step)&(M-1))]++;
        for(const n of hist)num+=n*n;
      }
      if(b===0&&(a===0||a===e))assert(num===den,"exception");
      else{
        assert(2*bad>=2*R,"bad conditional slices");
        assert(4*num<=3*den,"collision ceiling");
        if(num*r.collision_max_denominator>r.collision_max_numerator*den){
          r.collision_max_numerator=num;r.collision_max_denominator=den;
        }
      }
      r.collision_masks++;r.collision_basis_cases+=2*R*M;
    }
  }
  // Full signed Pauli-transfer coefficients at m=2, both directions.
  {
    const m=2,N=16;
    for(const s of [-1,1])for(let v=0;v<N;v++)for(let z=0;z<N;z++){
      const rows=Array.from({length:N},()=>new Int32Array(N));
      for(let w=0;w<N;w++){
        const q=perm(w,m,s),d=q^perm(w^v,m,s);
        rows[d][q]=parity(z&w)?-1:1;
      }
      let sq=0;
      for(const row of rows)for(const c of fwht(row)){
        sq+=c*c;if(c){assert(c%8===0,"m2 coefficient lattice");r.m2_nonzero_coefficients++;}
      }
      assert(sq===N*N,"Parseval");r.m2_pauli_images++;
    }
  }
  return r;
}
console.log(JSON.stringify(main(),null,2));
