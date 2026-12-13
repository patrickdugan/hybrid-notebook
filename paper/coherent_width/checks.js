"use strict";
// Exact CPU checks. Node 18+, no dependencies.
const PARENT="856b4ac025d2f9e7bf0f3c12f62e448435dad495";
const PHASE_RECEIPT={"commit":"9c9b78d2f9c78bd1a5ed506ec5e3ee089fb121ba","blob":"4dab78442c50d678e46d6a1276fd2e2e15882ac1"};
const FIXTURES=[{"q":11,"signs":[1,1,1,-1,-1,1,-1,1,1,-1,-1]},{"q":13,"signs":[1,1,-1,1,-1,-1,-1,1,1,1,-1,1,-1]},{"q":17,"signs":[1,-1,-1,1,1,1,1,1,-1,1,-1,-1,-1,-1,-1,1,1]},{"q":29,"signs":[1,1,-1,1,-1,1,1,1,-1,-1,-1,1,-1,1,1,-1,-1,1,-1,1,1,1,-1,-1,-1,1,-1,1,-1]}];

const check=(v,m)=>{if(!v)throw Error(m)};
const parity=x=>{let p=0;for(;x;x&=x-1)p^=1;return p};
const ceilLog=x=>Math.ceil(Math.log2(x));
const mod=(x,q)=>(x%q+q)%q;
function rankInt(A){
  let a=A.map(r=>r.map(BigInt)),i=0;
  const gcd=(x,y)=>{x=x<0n?-x:x;y=y<0n?-y:y;while(y)[x,y]=[y,x%y];return x};
  for(let j=0;j<a[0].length&&i<a.length;j++){
    let p=i;while(p<a.length&&!a[p][j])p++;
    if(p===a.length)continue;
    [a[i],a[p]]=[a[p],a[i]];
    for(let k=i+1;k<a.length;k++)if(a[k][j]){
      const u=a[i][j],v=a[k][j];
      for(let l=j;l<a[k].length;l++)a[k][l]=u*a[k][l]-v*a[i][l];
      let g=0n;for(let l=j+1;l<a[k].length;l++)g=gcd(g,a[k][l]);
      if(g>1n)for(let l=j+1;l<a[k].length;l++)a[k][l]/=g;
    }i++;
  }return i;
}
const transpose=A=>A[0].map((_,j)=>A.map(r=>r[j]));
function labels(A){
  const map=new Map(),norm=[],which=[],sign=[];
  for(const row of A){
    const s=row[0],r=row.map(x=>x*s),key=r.join(",");
    if(!map.has(key)){map.set(key,norm.length);norm.push(r)}
    which.push(map.get(key));sign.push(s);
  }return {norm,which,sign,classes:norm.length};
}
function labelProtocol(A){
  const {norm,which,sign}=labels(A),k=ceilLog(norm.length);
  let n=0;
  for(let x=0;x<A.length;x++)for(let y=0;y<A[0].length;y++)for(let z=0;z<2**k;z++){
    const measurement=(-1)**parity(z&which[x]);
    const correction=measurement*sign[x];
    check(measurement*correction*norm[which[x]][y]===A[x][y],"coherent label cleanup");n++;
  }return {classes:norm.length,k,checks:n};
}
function matrixBits(m,n,s,normalized=false){
  let k=0;return Array.from({length:m},(_,i)=>Array.from({length:n},(_,j)=>
    normalized&&(i===0||j===0)?1:(-1)**((s>>k++)&1)));
}
function rankGF2(rows){
  rows=rows.slice();let r=0;
  for(let b=0;b<31;b++){
    let p=r;while(p<rows.length&&!(rows[p]&(1<<b)))p++;
    if(p===rows.length)continue;
    [rows[r],rows[p]]=[rows[p],rows[r]];
    for(let i=r+1;i<rows.length;i++)if(rows[i]&(1<<b))rows[i]^=rows[r];r++;
  }return r;
}
function gfDegree(a){let d=-1;while(a){a>>=1n;d++}return d}
function gfRem(a,b){check(b!==0n,"zero polynomial");let d=gfDegree(b);while(a&&gfDegree(a)>=d)a^=b<<BigInt(gfDegree(a)-d);return a}
function gfGcd(a,b){while(b)[a,b]=[b,gfRem(a,b)];return a}
function cyclicProduct(a,b,q){
  const Q=BigInt(q),mask=(1n<<Q)-1n;let c=0n;
  for(let i=0;i<q;i++)if((b>>BigInt(i))&1n){
    const n=BigInt(i);c^=((a<<n)|(a>>(Q-n)))&mask;
  }return c;
}
function signs(a,q){return Array.from({length:q},(_,i)=>(a>>BigInt(i))&1n?-1:1)}
function circle(g,d=1){const q=g.length;return Array.from({length:q},(_,a)=>Array.from({length:q},(_,b)=>g[(a+d*b)%q]))}
function perms(a){if(!a.length)return [[]];return a.flatMap((v,i)=>perms(a.filter((_,j)=>j!==i)).map(p=>[v,...p]))}
function purityNumerator(g){
  let q=g.length,s=0;for(let d=0;d<q;d++){let c=0;for(let x=0;x<q;x++)c+=g[x]*g[(x+d)%q];s+=c*c}return s;
}
function root(k){let a=[0,0,0,0];k=mod(k,8);a[k%4]=k<4?1:-1;return a}
function run(){
  const out={status:"CPU_EXACT_CHECKS",parent:PARENT,phase_receipt:PHASE_RECEIPT,qpu_seconds:0,tests:{}};
  let matrices=0,branches=0;
  for(const [m,n,bits,norm] of [[3,3,9,false],[4,4,9,true]])for(let s=0;s<2**bits;s++){
    const A=matrixBits(m,n,s,norm),r=rankInt(A),a=labelProtocol(A),b=labelProtocol(transpose(A));
    check(r<=a.classes&&r<=b.classes,"rank versus distinct projective rows");
    check(ceilLog(r)<=Math.min(a.k,b.k),"crossing bounds");matrices++;branches+=a.checks+b.checks;
  }out.tests.label_protocol={matrices,branch_coefficients:branches};
  let bilinear=0,gram=0;
  for(let s=0;s<512;s++){
    const M=Array.from({length:3},(_,i)=>(s>>(3*i))&7),r=rankGF2(M);
    const f=x=>M.reduce((v,row,i)=>v^(((x>>i)&1)?row:0),0);
    const A=Array.from({length:8},(_,x)=>Array.from({length:8},(_,y)=>(-1)**parity(f(x)&y)));
    check(rankInt(A)===2**r&&labels(A).classes===2**r,"bilinear rank");
    for(let x=0;x<8;x++)for(let y=0;y<8;y++){
      const dot=A[x].reduce((v,a,i)=>v+a*A[y][i],0);
      check(dot===(f(x)===f(y)?8:0),"bilinear flat Gram");gram++;
    }bilinear++;
  }out.tests.bilinear={matrices:bilinear,gram_entries:gram};
  let hchecks=0,pchecks=0;
  for(let a=0;a<8;a++)for(let b=0;b<8;b++){
    const u=root(a),v=root(b),sum=u.map((x,i)=>x+v[i]),diff=u.map((x,i)=>x-v[i]),z=x=>x.every(t=>t===0);
    check(z(diff)===(a===b)&&z(sum)===(mod(b-a,8)===4),"H sandwich");hchecks++;
  }
  for(const p of perms([0,1,2,3]))for(let s=0;s<4096;s++){
    const d=Array.from({length:4},(_,i)=>(s>>(3*i))&7);let comm=true,cycle=true;
    for(let x=0;x<4;x++){
      const residual=mod(d[x]-d[p[x]],8);
      check(mod(residual+d[p[x]],8)===d[x],"phase derivative");
      comm=comm&&residual===0;
      let t=p[x];while(t!==x){cycle=cycle&&d[t]===d[x];t=p[t]}
    }check(comm===cycle,"cycle criterion");pchecks++;
  }out.tests.phase_transport={hadamard_phase_pairs:hchecks,permutation_phase_cases:pchecks};
  let eq=[];
  for(const n of [2,3,4]){
    const N=2**n,A=Array.from({length:N},(_,x)=>Array.from({length:N},(_,y)=>x===y?-1:1));
    check(rankInt(A)===N,"equality full rank");
    for(let x=0;x<N;x++)for(let y=0;y<N;y++){
      const z=A[x].reduce((v,a,i)=>v+a*A[y][i],0);check(z===(x===y?N:N-4),"equality Gram");
    }
    for(let k=1;k<=3;k++){
      const samples=2**(n*k),counts=Array(N).fill(0),joint=Array.from({length:N},()=>Array(N).fill(0));
      for(let s=0;s<samples;s++){
        const hash=x=>{let a=0;for(let j=0;j<k;j++)a|=parity(x&((s>>(j*n))&(N-1)))<<j;return a};
        const zeros=Array.from({length:N},(_,v)=>v&&hash(v)===0?1:0);
        for(let v=1;v<N;v++){counts[v]+=zeros[v];for(let w=1;w<N;w++)joint[v][w]+=zeros[v]*zeros[w]}
      }
      for(let v=1;v<N;v++){
        check(counts[v]*2**k===samples,"hash marginal");
        for(let w=1;w<N;w++)if(v!==w)check(joint[v][w]*2**(2*k)===samples,"hash pair");
      }eq.push({n,k,hashes:samples,one_collision_count:counts[1],two_collision_count:joint[1][2]});
    }
  }
  let envelope=0;
  for(let m=2;m<=40;m++){
    const M=1n<<BigInt(m);
    for(let b=0;b<=m;b++){
      const B=BigInt(b),R=1n<<B;
      check(B*(M-1n)>=BigInt(m)*(R-1n),"mean convex envelope");envelope++;
      if(b>=1&&b<m){const size=2n*R;check(4n*(size-R)*R===size*size,"restricted equality lower");}
    }
  }let tailCases=0;
  // For delta in (2^(-d-1),2^(-d)], the worst scalar bounds
  // can be checked at 2^(-d). L is floor(log2 N).
  for(let d=1;d<=100;d++)for(let L=2;L<=100;L++){
    const K=Math.min(L-1,d),D=1n<<BigInt(d);
    // Sum of delta terms = (2^(K+1)-2/3)/D <= 2.
    check(3n*(1n<<BigInt(K+1))-2n<=6n*D,"transcript tail sum");
    // eta*(K+1)<=4; eta=min(1,sqrt(8/D)).
    const J=BigInt(K+1);
    check(J<=4n||8n*J*J<=16n*D,"transcript stability penalty");
    tailCases++;
  }
  out.tests.equality={hash_enumerations:eq,mean_envelope_cases:envelope,transcript_tail_arithmetic_cases:tailCases};
  let index=[];
  for(let m=2;m<=4;m++){
    const N=2**m*m,A=Array.from({length:N},(_,x)=>Array.from({length:N},(_,y)=>{
      const u=Math.floor(x/m),i=x%m,v=Math.floor(y/m),j=y%m;return (-1)**(((u>>j)^(v>>i))&1);
    }));
    const r=rankInt(A),a=labels(A).classes,b=labels(transpose(A)).classes;
    check(r===m*m&&a===m*2**(m-1)&&b===a,"two-index tensor product");
    index.push({m,rank:r,classes:a,direct_label_bits:ceilLog(a),two_stage_bits:2*ceilLog(m)});
  }out.tests.index_product=index;
  const phases=[];
  for(const {q,signs:g} of FIXTURES){
    const S=g.reduce((a,v,i)=>a|(v===-1?1n<<BigInt(i):0n),0n),phi=(1n<<BigInt(q))-1n,gcd=gfGcd(S,phi);
    check(g[0]===1&&g.slice(1).every((v,i)=>v===-g[q-1-i]),"odd phase");
    check(gcd===1n,"cyclic binary invertibility");
    let t=1,j=0,minus=false;do{t=2*t%q;j++;if(t===q-1)minus=true}while(t!==1&&j<=q);
    check(minus&&t===1,"Frobenius inverse condition");
    for(let d=1;d<q;d++)check(rankInt(circle(g,d))===q,"circulant full rank");
    let tested=0,constant=0;
    if(q<=17){
      for(let m=0;m<2**q;m++){
        const h=cyclicProduct(S,BigInt(m),q),c=h===0n||h===phi;
        check(c===(m===0||BigInt(m)===phi),"mask kernel");tested++;constant+=Number(c);
      }
    }else{
      const masks=[0n,phi,...Array.from({length:q},(_,i)=>1n<<BigInt(i))];
      for(let i=0;i<q;i++)for(let j=i+1;j<q;j++)masks.push((1n<<BigInt(i))|(1n<<BigInt(j)));
      for(const m of masks){const h=cyclicProduct(S,m,q),c=h===0n||h===phi;check(c===(m===0n||m===phi),"mask sample");tested++;constant+=Number(c)}
    }
    let purityCheck=null;
    if(q<=13){
      let sum=0n;for(let m=0;m<2**q;m++)sum+=BigInt(purityNumerator(signs(BigInt(m),q)));
      check(sum===(1n<<BigInt(q))*BigInt(2*q*q-q),"expected purity");purityCheck={sign_vectors:2**q,numerator_sum:String(sum)};
    }
    phases.push({q,order_of_2:j,gcd_over_F2:String(gcd),mask_cases:tested,constant_masks:constant,full_rank_d:q-1,purity_check:purityCheck});
  }out.tests.cyclic_phase=phases;
  return out;
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
