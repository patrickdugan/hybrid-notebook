"use strict";
// Exact finite certificates for the upper shift-algebra angle and triple law.
// Node >=18, no dependencies. No stationary Gram solve.
const ck=(x,m)=>{if(!x)throw Error(m)};
const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a};
function Q(a,b=1n){a=BigInt(a);b=BigInt(b);ck(b!==0n,"division");if(b<0n){a=-a;b=-b}const g=gcd(a,b);return [a/g,b/g]}
const add=(x,y)=>Q(x[0]*y[1]+y[0]*x[1],x[1]*y[1]),mul=(x,y)=>Q(x[0]*y[0],x[1]*y[1]),eq=(x,y)=>x[0]*y[1]===y[0]*x[1],fmt=x=>x[1]===1n?String(x[0]):x[0]+"/"+x[1];
const sum=x=>x.reduce(add,Q(0)),sq=x=>mul(x,x),abs=x=>x<0n?-x:x;
const mat=(n,f)=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>BigInt(f(i,j))));
const eye=n=>mat(n,(i,j)=>i===j?1:0),zero=n=>mat(n,()=>0),tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
function mm(A,B){const C=zero(A.length);for(let i=0;i<A.length;i++)for(let k=0;k<B.length;k++)if(A[i][k])for(let j=0;j<B[0].length;j++)if(B[k][j])C[i][j]+=A[i][k]*B[k][j];return C}
const ma=(A,B)=>A.map((r,i)=>r.map((x,j)=>x+B[i][j])),ms=(A,B)=>A.map((r,i)=>r.map((x,j)=>x-B[i][j])),scale=(A,s)=>A.map(r=>r.map(x=>x*s)),same=(A,B)=>A.every((r,i)=>r.every((x,j)=>x===B[i][j]));
const trace=A=>A.reduce((s,r,i)=>s+r[i],0n),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0n);
const parity=x=>{let v=0;for(;x;x&=x-1)v^=1;return v};
const walsh=n=>mat(n,(i,j)=>parity(i&j)?-1:1);
function angles(){
  let A=[[1n]],rows=[],direct=0,entries=0;
  for(let n=1;n<=9;n++){
    const d=A.length,R=2*d,den=BigInt(R*R),B=zero(R);
    for(let a=0;a<d;a++)for(let b=0;b<d;b++){
      B[2*a][2*b]=4n*A[a][b];
      B[2*a+1][2*b+1]=-A[(a+1)%d][(b+1)%d]+A[(a+1)%d][b]+A[a][(b+1)%d]-A[a][b];
    }
    let max=0n;
    for(let i=0;i<R;i++){
      const r=B[i].reduce((s,x)=>s+abs(x),0n);
      ck(i===0?r===den:5n*r<=4n*den,"row angle bound");
      if(i&&r>max)max=r;
      for(let j=0;j<R;j++)ck(B[i][j]===B[j][i]&&B[i][j]===B[(R-i)%R][(R-j)%R],"symmetry");
    }
    const g=Q(B[1][1],den),h=Q(B[1][R-1],den),r=Q(B[1].reduce((s,x)=>s+abs(x),0n),den);
    ck(eq(g,add(Q(-1,5),Q((-1n)**BigInt(n-1),5n*4n**BigInt(n-1)))),"self shift correlation");
    ck(eq(h,add(Q(1,3),Q(-1,3n*4n**BigInt(n-1)))),"inverse shift correlation");
    const want=add(add(Q(4,5),Q(-2,3n*2n**BigInt(n-1))),Q(-2n*(-1n)**BigInt(n-1),15n*4n**BigInt(n-1)));
    ck(eq(r,want),"exceptional row closed formula");
    if(n<=5){
      for(let k=0;k<R;k++)for(let l=0;l<R;l++){
        let s=0;for(let i=0;i<R;i++)for(let j=0;j<R;j++)s+=parity((((i+k)%R)&((j+l)%R))^(i&j))?-1:1;
        ck(BigInt(s)===B[k][l],"independent physical Walsh-shift trace");direct++;
      }
    }
    rows.push({n,R,max_centered_absolute_row_sum:fmt(Q(max,den)),row_one:fmt(r),C_1_1:fmt(g),C_1_minus1:fmt(h)});
    entries+=R*R;A=B;
  }
  return {rows,direct_trace_checks:direct,recurrence_entries:entries,uniform_angle_upper:"4/5"};
}
function local(s,c,d){const A=zero(4);for(let i=0;i<4;i++){
 const x=i&1,y=i>>1,z=y+s*(x+c);if(((z>>1)&1)===d)A[x+2*(z&1)][i]=1n;
}return mm(A,walsh(4))}
function tensors(signs){const L=signs.length,D=1<<L,T=Array.from({length:16},()=>zero(D));const B=signs.map(s=>[0,1].map(c=>[0,1].map(d=>local(s,c,d))));
 for(let c=0;c<D;c++)for(let d=0;d<D;d++){let U=eye(4);for(let j=0;j<L;j++)U=mm(B[j][c>>j&1][d>>j&1],U);for(let o=0;o<4;o++)for(let i=0;i<4;i++)T[4*o+i][c][d]=U[o][i]}
 return T;
}
function xy(i,n){let x=0,y=0;for(let k=0;k<n;k++){x|=((i>>(2*k))&1)<<k;y|=((i>>(2*k+1))&1)<<k}return [x,y]}
function word(x,y,n){let i=0;for(let k=0;k<n;k++){i|=((x>>k)&1)<<(2*k);i|=((y>>k)&1)<<(2*k+1)}return i}
function physicalGram(n,signs){let R=1<<n,q=R*R,H=walsh(q),U=[eye(q)];for(let s of signs){
 let B=[0,1].map(c=>{let A=zero(q);for(let i=0;i<q;i++){const [x,y]=xy(i,n),z=y+s*(x+c);A[word(x,((z%R)+R)%R,n)]=H[i].slice()}return A});U=B.flatMap(A=>U.map(V=>mm(A,V)))}
 let v=U.map(A=>A.flat()),den=BigInt(q)*BigInt(R)**BigInt(2*signs.length);
 return [v.map(a=>v.map(b=>dot(a,b))),den];
}
function upperTriple(){
 const H0=[[945,0,0,315,0,-119,315,0],[0,945,-189,0,153,0,0,315],[0,-189,945,0,-189,0,0,-119],[315,0,0,945,0,-189,153,0],[0,153,-189,0,945,0,0,315],[-119,0,0,-189,0,945,-189,0],[315,0,0,153,0,-189,945,0],[0,315,-119,0,315,0,0,945]].map(r=>r.map(BigInt));
 const den=256n,projDen=den*(den*den-64n*64n)*(den*den-32n*32n),D=8;
 let signCases=0,annihilatorEntries=0,directEntries=0,projectionEntries=0,pairChecks=0,walshEntries=0;
 const wp=[272,232,209,232,232,209,232,272];
 for(let mask=0;mask<8;mask++){
   const signs=[0,1,2].map(j=>(mask>>j)&1?-1:1),T=tensors(signs);
   const F=X=>T.reduce((A,B)=>ma(A,mm(mm(B,X),tr(B))),zero(D));
   const J=mat(D,()=>1),v=[J];for(let k=1;k<=6;k++)v.push(F(v[k-1]));
   const num=ma(ms(v[5],scale(v[3],5120n)),scale(v[1],4194304n));
   ck(same(F(num),scale(num,den)),"annihilator of boundary: T(T-256)(T^2-64^2)(T^2-32^2)");annihilatorEntries+=D*D;
   const H=mat(D,(i,j)=>H0[i^mask][j^mask]);
   ck(same(scale(num,945n),scale(H,projDen)),"exact boundary projection and sign covariance");projectionEntries+=D*D;
   for(let n=1;n<=3;n++){
     let [G,d]=physicalGram(n,signs);ck(same(scale(G,den**BigInt(n)),scale(v[n],d)),"independent finite upper history");directEntries+=D*D;
   }
   // Adjacent X parity in normalized H/8, and all computational diagonals.
   for(let j=0;j<2;j++){
     const s=H.reduce((a,r,i)=>a+r[i^(3<<j)],0n);
     ck(eq(Q(s,8n*945n),Q(1,15)),"adjacent Walsh parity");pairChecks++;
   }
   ck(H.every((r,i)=>r[i]===945n),"flat computational diagonal");
   for(let w=0;w<8;w++){
     let z=0n;for(let i=0;i<8;i++)for(let j=0;j<8;j++)z+=(parity((i^j)&w)?-1n:1n)*H[i][j];
     ck(eq(Q(z,64n*945n),Q(wp[w],1890)),"sign-independent Walsh triple probabilities");walshEntries++;
   }
   signCases++;
 }
 // Check exact characteristic polynomial of the even computational parity block.
 const ix=[0,3,5,6],A=ix.map(i=>ix.map(j=>H0[i][j])),v=[eye(4)];for(let k=1;k<=4;k++)v.push(mm(A,v[k-1]));
 // Faddeev-LeVerrier, rational-free for this integer matrix.
 const c=[1n];for(let k=1;k<=4;k++){let z=0n;for(let i=1;i<=k;i++)z+=c[k-i]*trace(v[i]);ck(z%BigInt(k)===0n,"characteristic divisibility");c.push(-z/BigInt(k))}
 ck(c[0]===1n,"monic");const checkPoly=[...c].reverse();
 // Both parity blocks are identical after complement of all three bits.
 ck(H0.every((r,i)=>r.every((x,j)=>x===H0[7-i][7-j]&&((parity(i^j)===0)||x===0n))),"parity double spectrum");
 // The three nonrational roots of the normalized 4x4 block are isolated.
 const poly=x=>7654500n*x[0]**3n-3025350n*x[0]**2n*x[1]+359490n*x[0]*x[1]**2n-13079n*x[1]**3n;
 const roots=[[72524,72525],[111596,111597],[211117,211118]];
 for(const [a,b]of roots)ck(poly(Q(a,1000000))*poly(Q(b,1000000))<0n,"rational cubic root bracket");
 // Coefficients of (105 lambda-11) times the cubic, scaled for H0 block/7560.
 const raw=[-11n* -13079n,105n* -13079n-11n*359490n,105n*359490n-11n*(-3025350n),105n*(-3025350n)-11n*7654500n,105n*7654500n];
 for(let j=0;j<=4;j++)ck(raw[j]*7560n**BigInt(4-j)===raw[4]*checkPoly[j],"exact characteristic polynomial");
 const p=Q(H0.reduce((a,r)=>a+dot(r,r),0n),64n*945n*945n);ck(eq(p,Q(261689,1786050)),"triple purity");
 return {signCases,annihilatorEntries,projectionEntries,directEntries,pairChecks,walshEntries,walsh_probabilities:wp.map(x=>fmt(Q(x,1890))),common_denominator:945,characteristic_polynomial_ascending:checkPoly.map(String),cubic_root_brackets_millionths:roots,normalized_triple_purity:fmt(p)};
}
function xDephase(){
 // Independent finite-width x-algebra test of E_x Ad_A(X tensor I)=diag X.
 let checks=0,nonzeroShiftTraces=0;
 for(let n=1;n<=4;n++){
  const R=1<<n;
  for(let s of [1,-1])for(let a=0;a<R;a++)for(let b=0;b<R;b++){
    let hits=0;for(let y=0;y<R;y++){
      const za=((y+s*a)%R+R)%R,zb=((y+s*b)%R+R)%R;
      if(za===zb)hits++;
    }
    ck(hits===(a===b?R:0),"exact controlled shift partial trace");checks++;
    if(a!==b)nonzeroShiftTraces++;
  }
 }
 return {checks,nonzeroShiftTraces};
}
function rankMod(A,p,n){
 const mod=x=>(x%p+p)%p;A=A.map(r=>r.map(x=>mod(Number(x%BigInt(p)))));
 const inv=x=>{let y=1,z=x,e=p-2;while(e){if(e&1)y=y*z%p;z=z*z%p;e>>=1}return y};
 let r=0;for(let j=0;j<n;j++){
   let i=r;while(i<A.length&&!A[i][j])i++;if(i===A.length)continue;
   [A[r],A[i]]=[A[i],A[r]];let a=inv(A[r][j]);for(let k=j;k<n;k++)A[r][k]=A[r][k]*a%p;
   for(let t=r+1;t<A.length;t++)if(A[t][j]){let z=A[t][j];for(let k=j;k<n;k++)A[t][k]=mod(A[t][k]-z*A[r][k])}r++;
   if(r===n)break;
 }return r;
}
function equalityCases(){
 // Finite-width equality test, independent of the angle proof.
 // Norm preservation in a random-unitary average requires commutation
 // with S after the deterministic step at each layer.
 const rows=[];let total=0;
 for(let n of [1,2]){
   const R=1<<n,q=R*R,H=walsh(q),S=zero(q);
   for(let i=0;i<q;i++){let [x,y]=xy(i,n);S[word(x,(y+1)%R,n)][i]=1n}
   const codes=n===1?Array.from({length:16},(_,i)=>i):[0,5];
   for(let code of codes){
     let V=eye(q),A=[];
     for(let j=0;j<4;j++){
       const s=(code>>j)&1?-1:1,W=zero(q);
       for(let i=0;i<q;i++){let [x,y]=xy(i,n);W[word(x,((y+s*x)%R+R)%R,n)]=H[i].slice()}
       V=mm(W,V);let C=mm(mm(tr(V),S),V);
       // C X - X C = 0 in the original input frame.
       for(let i=0;i<q;i++)for(let k=0;k<q;k++){
         const a=Array(q*q).fill(0n);for(let l=0;l<q;l++){a[l*q+k]+=C[i][l];a[i*q+l]-=C[l][k]}A.push(a);
       }
     }
     const r=rankMod(A,1009,q*q);ck(r===q*q-1,"scalar four-step equality space");total++;
   }
   rows.push({n,sign_words:codes.length,operator_dimension:q*q,kernel_dimension:1});
 }
 return {total,rows,prime:1009};
}
function choose(n,k){let a=1n;for(let i=1;i<=k;i++)a=a*BigInt(n-i+1)/BigInt(i);return a}
function types(){
 let words=0,types=0;
 for(let L=3;L<=11;L++){
   const groups=new Map();
   for(let w=0;w<2**L;w++){
     const c=Array(8).fill(0),lists=Array.from({length:4},()=>[]);
     for(let j=0;j<L-2;j++){let z=w>>j&7;c[z]++;lists[z&3].push(z>>2)}
     const pos=Array(4).fill(0);let v=w&3;
     for(let j=0;j<L-2;j++){const k=v>>j&3;v|=lists[k][pos[k]++]<<(j+2)}
     ck(v===w,"ordered successor reconstruction");words++;
     const key=c.join(",");groups.set(key,(groups.get(key)||0)+1);
   }
   for(let [key,m] of groups){let c=key.split(",").map(Number),bound=4n;for(let i=0;i<4;i++)bound*=choose(c[i]+c[i+4],c[i]);ck(BigInt(m)<=bound,"Markov type counting");types++}
 }
 return {words,types};
}
function run(){return {status:"PASS_EXACT_UPPER_SHIFT_ANGLE_AND_HISTORY",parent:"a98eeee0140f7df74bdb3b6ca8c5b2e865bee63c",angle:angles(),triple:upperTriple(),xDephase:xDephase(),equalityCases:equalityCases(),types:types(),qpu_seconds:0,native_compilations:0}}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
