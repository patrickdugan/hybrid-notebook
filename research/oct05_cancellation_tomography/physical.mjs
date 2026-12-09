// Integer Choi/Sylvester audit adapted from OCT-04 audit.mjs.
export function physicalRatios(ratios,N){
 const common=BigInt(18*N);const ck=(v,m)=>{if(!v)throw Error(m)};
 function determinant(A){
   const B=A.map(r=>r.slice()),n=B.length;let last=1n,sign=1n;
   for(let k=0;k<n-1;k++){
     let p=k;while(p<n&&B[p][k]===0n)p++;
     if(p===n)return 0n;
     if(p!==k){[B[p],B[k]]=[B[k],B[p]];sign=-sign}
     const pivot=B[k][k];
     for(let i=k+1;i<n;i++)for(let j=k+1;j<n;j++){
       const x=pivot*B[i][j]-B[i][k]*B[k][j];ck(x%last===0n,"Bareiss exact division");B[i][j]=x/last;
     }
     for(let i=k+1;i<n;i++)B[i][k]=0n;last=pivot;
   }
   return sign*B[n-1][n-1];
 }
 // Integer Pauli matrices, Choi matrix 2*(18N)*J.
 const P=[
   [[[1n,0n],[0n,0n]],[[0n,0n],[1n,0n]]],
   [[[0n,0n],[1n,0n]],[[1n,0n],[0n,0n]]],
   [[[0n,0n],[0n,-1n]],[[0n,1n],[0n,0n]]],
   [[[1n,0n],[0n,0n]],[[0n,0n],[-1n,0n]]]
 ];
 function physical(T){
   const re=Array.from({length:4},()=>Array(4).fill(0n)),im=Array.from({length:4},()=>Array(4).fill(0n));
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++)for(let e=0;e<2;e++){
     const [x,y]=P[j][a][b],[u,v]=P[i][c][e],s=T[i][j]*(j===2?-1n:1n),r=2*a+c,h=2*b+e;re[r][h]+=s*(x*u-y*v);im[r][h]+=s*(x*v+y*u);
   }
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)ck(re[i][j]===re[j][i]&&im[i][j]===-im[j][i],"Hermitian Choi");
   const A=Array.from({length:8},(_,i)=>Array.from({length:8},(_,j)=>i<4&&j>=4?-im[i][j-4]:i>=4&&j<4?im[i-4][j]:re[i%4][j%4]));
   const minors=Array.from({length:8},(_,i)=>determinant(A.slice(0,i+1).map(r=>r.slice(0,i+1))));
   const slack=common-T[0][0],sum=T[0].slice(1).reduce((s,x)=>s+x*x,0n),tni=slack>=0n&&slack*slack>=sum;
   return {strict_cp:minors.every(x=>x>0n),trace_nonincreasing:tni,choi_leading_minor_signs:minors.map(x=>x>0n?1:x<0n?-1:0),trace_effect_slack_numerator:String(slack),trace_effect_squared_margin_numerator:String(slack*slack-sum)};
 }

 const T=ratios.map(row=>row.map(([n,d])=>{const a=BigInt(n)*common,b=BigInt(d);ck(a%b===0n,"exact common denominator");return a/b}));return physical(T);
}
