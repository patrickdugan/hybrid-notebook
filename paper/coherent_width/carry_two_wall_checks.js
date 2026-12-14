"use strict";
// Two-wall spectral reduction: exact finite arithmetic oracles.
// Node.js >=18; no dependencies. All accumulated squared traces use BigInt.
const ck=(x,m)=>{if(!x)throw Error(m)};
const parity=x=>{let p=0;for(;x;x&=x-1)p^=1;return p};
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){let r=a%b;a=b;b=r}return a}
function frac(a,b){a=BigInt(a);b=BigInt(b);let g=gcd(a,b);return String(a/g)+"/"+String(b/g)}
function perm(w,m,s,c=0){const R=1<<m,x=w&(R-1),y=w>>m;return x+R*((y+s*(x+c))&(R-1))}
function carry(w,m,s,c=0){const R=1<<m,x=w&(R-1),y=w>>m;return +(s===1?y+x+c>=R:y<x+c)}
function outcarry(w,n,s,c){const R=1<<n,x=w&(R-1),y=w>>n;return +(s===1?y<x+c:y+x+c>=R)}
function shift(w,n,s,j){const R=1<<n;return (w&(R-1))+R*(((w>>n)+s*j)&(R-1))}
function ext(w,mask,n){let a=0,b=1;for(let i=0;i<n;i++)if(mask&(1<<i)){if(w&(1<<i))a|=b;b<<=1}return a}
function walsh(X,D){
 let Z=new Float64Array(X);
 for(let h=1;h<D;h*=2){
  for(let i=0;i<D;i++)for(let b=0;b<D;b+=2*h)for(let j=0;j<h;j++){
   const k=i*D+b+j,l=k+h,a=Z[k],c=Z[l];Z[k]=a+c;Z[l]=a-c
  }
  for(let b=0;b<D;b+=2*h)for(let j=0;j<h;j++)for(let i=0;i<D;i++){
   const k=(b+j)*D+i,l=k+h*D,a=Z[k],c=Z[l];Z[k]=a+c;Z[l]=a-c
  }
 }
 return Z
}
function ordinary(){
 let signatureWords=0,signatureChecks=0,configs=0,phases=0,entries=0,globalTerms=0,globalColumns=0;
 for(let n=1;n<=6;n++)for(const s of [-1,1]){
  const R=1<<n,D=R*R,seen=new Set();
  for(let w=0;w<D;w++){
   let sig=0n;
   for(let c=0;c<2;c++)for(let j=0;j<R;j++)sig=(sig<<1n)|BigInt(outcarry(shift(w,n,s,j),n,s,c));
   ck(!seen.has(sig),"all carry translates separate computational words");seen.add(sig);signatureWords++;signatureChecks+=2*R
  }
  ck(seen.size===D,"signature count")
 }
 for(let n=1;n<=3;n++)for(const s of [-1,1]){
  const R=1<<n,D=R*R,cs=[];
  for(let c=0;c<2;c++){
   let ip=new Int32Array(D),out=new Int8Array(D);
   for(let w=0;w<D;w++){ip[perm(w,n,s,c)]=w;out[w]=outcarry(w,n,s,c)}
   cs.push({ip,out})
  }
  for(let trial=0;trial<3;trial++){
   const Y=new Float64Array(D*D);
   for(let j=0;j<D;j++){
    if(trial===0)Y[j*D+j]=(j%3)-1;
    if(trial===1)Y[((5*j+3)%D)*D+j]=(j%2?1:-1);
    if(trial===2){Y[((5*j+3)%D)*D+j]+=j%2?1:-1;Y[((13*j+7)%D)*D+j]+=j%3?1:-2}
   }
   const Z=walsh(Y,D);let norm=0,off=0,tr=0,zNorm=0,delta=0;
   for(let i=0;i<D;i++)for(let j=0;j<D;j++){
    const a=Y[i*D+j];norm+=a*a;zNorm+=Z[i*D+j]**2;
    if(i!==j)off+=a*a;else tr+=a;
    delta+=(Y[i*D+shift(j,n,s,1)]-Y[shift(i,n,s,-1)*D+j])**2
   }
   ck(zNorm===D*D*norm,"Walsh Parseval");
   const crosses=[];
   for(let c=0;c<2;c++){
    let {ip,out}=cs[c],x=0;
    for(let i=0;i<D;i++)for(let j=0;j<D;j++)if(out[i]===out[j])x+=Y[i*D+j]*Z[ip[i]*D+ip[j]];
    crosses.push(x)
   }
   // Independent finite-register cross trace, one nonempty site at each exterior.
   const m=n+2,Rg=1<<m,dg=Rg*Rg,mask=((R-1)<<1)*(1+Rg),other=(dg-1)^mask;
   const mid=w=>(((w&(Rg-1))>>1)&(R-1))+R*(((w>>m)>>1)&(R-1));
   const replace=(w,z)=>(w&other)+((z&(R-1))<<1)+((z>>n)<<(m+1));
   const ys=Array.from({length:D},()=>[]);
   for(let i=0;i<D;i++)for(let j=0;j<D;j++)if(Y[i*D+j])ys[j].push([i,Y[i*D+j]]);
   const count=[0,0];for(let w=0;w<4;w++)count[carry(w,1,s)]++;
   let full=0;
   for(let w=0;w<dg;w++){
    const a=perm(w,m,s),z=mid(a);
    for(const [i,v] of ys[z]){
     const w2=perm(replace(a,i),m,-s);
     if((w2&other)===(w&other))full+=v*Z[mid(w2)*D+mid(w)];
     globalTerms++
    }
    globalColumns++
   }
   ck(Number.isSafeInteger(full)&&full===4*(count[0]*crosses[0]+count[1]*crosses[1]),"independent ordinary cross trace");
   for(const phase of [-1,1]){
    let E=0;
    for(let c=0;c<2;c++){
     const {ip,out}=cs[c];let e=0;
     for(let i=0;i<D;i++)for(let j=0;j<D;j++){
      const a=D*Y[i*D+j],b=phase*Z[ip[i]*D+ip[j]];
      e+=out[i]===out[j]?(a-b)**2:a*a+b*b;entries++
     }
     ck(e===2*D*D*norm-2*D*phase*crosses[c],"ordinary conditional residual");E+=e
    }
    // e^2=E/(2D^3). Verify the analytic inequalities on integer fixtures.
    ck(2*D*D*delta<=8*E,"translation intertwining");
    ck(2*D*D*off<=9*R**3*E,"off-diagonal control");
    ck(2*D*(D*norm-tr*tr)<=100*R**3*E,"centered coercivity");
    phases++
   }
   configs++
  }
 }
 return {signature_words:signatureWords,signature_bit_checks:signatureChecks,residual_fixtures:configs,
  phase_checks:phases,conditional_entries:entries,independent_global_columns:globalColumns,
  independent_global_matrix_terms:globalTerms}
}
function sparsePurity(l,j,u,s){
 const m=l+j+u,R=1<<m,d=R*R,a=1<<(2*j),mask=(((1<<j)-1)<<l)*(1+R),other=(d-1)^mask;
 const rows=new Int32Array(d),cols=new Int32Array(d),n=2*m,b=d/a;
 for(let w=0;w<d;w++){rows[w]=ext(w,mask,n);cols[w]=ext(w,other,n)}
 const list=new Map();
 for(let w=0;w<d;w++){
  const v=perm(w,m,s),row=rows[v]*a+rows[w],col=cols[v]*b+cols[w];
  const group=a<=b?col:row,ind=a<=b?row:col;
  if(!list.has(group))list.set(group,[]);list.get(group).push(ind)
 }
 const G=new Map(),N=Math.min(a,b)**2;
 for(const v of list.values())for(const x of v)for(const y of v){
  const z=x*N+y;G.set(z,(G.get(z)||0)+1)
 }
 let num=0n;for(const v of G.values())num+=BigInt(v)**2n;
 return [num,BigInt(d)**2n]
}
function firstLayer(){
 let configs=0,columns=0,examples=[];
 for(let l=1;l<=3;l++)for(let j=1;j<=3;j++)for(let u=1;u<=3;u++)if(l+j+u<=6)for(const s of [-1,1]){
  const [a,b]=sparsePurity(l,j,u,s),L=4n**BigInt(l),J=4n**BigInt(j);
  ck(a*4n*L*J===b*(L+1n)*(J+1n),"two-cut one-adder purity formula");
  configs++;columns+=4**(l+j+u);
  if(l===2&&u===1&&s===1)examples.push({middle_sites:j,purity:frac(a,b)})
 }
 return {configurations:configs,basis_columns:columns,examples}
}
function ident(d){let U=new Float64Array(d*d);for(let j=0;j<d;j++)U[j*d+j]=1;return U}
function hleft(U,d){
 let Z=U.slice();
 for(let h=1;h<d;h*=2)for(let b=0;b<d;b+=2*h)for(let j=0;j<h;j++)for(let i=0;i<d;i++){
  const k=(b+j)*d+i,l=k+h*d,x=Z[k],y=Z[l];Z[k]=x+y;Z[l]=x-y
 }
 return Z
}
function aleft(U,m,s){
 const d=4**m,W=new Float64Array(d*d);for(let w=0;w<d;w++)W.set(U.subarray(w*d,(w+1)*d),perm(w,m,s)*d);
 return W
}
function maxabs(U){let a=0;for(const x of U){ck(Number.isSafeInteger(x),"integral dense amplitude");a=Math.max(a,Math.abs(x))}return a}
function densePurity(U,m,l,j){
 const d=4**m,R=1<<m,a=4**j,b=d/a,mask=(((1<<j)-1)<<l)*(1+R),other=(d-1)^mask;
 const rows=Array.from({length:d},(_,w)=>ext(w,mask,2*m)),cols=Array.from({length:d},(_,w)=>ext(w,other,2*m));
 const n=Math.min(a,b)**2,h=Math.max(a,b)**2,C=new Float64Array(n*h);
 for(let o=0;o<d;o++)for(let i=0;i<d;i++){
  const x=rows[o]*a+rows[i],y=cols[o]*b+cols[i];
  C[(a<=b?x:y)*h+(a<=b?y:x)]=U[o*d+i]
 }
 ck(h*maxabs(U)**2<2**53,"dense Gram integer bound");
 let out=0n;
 for(let x=0;x<n;x++)for(let y=0;y<n;y++){
  let z=0;for(let v=0;v<h;v++)z+=C[x*h+v]*C[y*h+v];
  ck(Number.isSafeInteger(z),"Gram dot");out+=BigInt(z)**2n
 }
 return out
}
function ptm(U,m,l,j){
 const d=4**m,R=1<<m,a=4**j;
 function embed(z){const r=1<<j;return ((z&(r-1))<<l)+((z>>j)<<(m+l))}
 const masks=Array.from({length:a},(_,z)=>embed(z)),signs=masks.map(z=>Int8Array.from({length:d},(_,i)=>parity(z&i)?-1:1));
 ck(d*d*maxabs(U)**2<2**53,"Pauli overlap integer bound");
 let sum=0n,terms=0;
 for(let x=0;x<a;x++)for(let z=0;z<a;z++)for(let y=0;y<a;y++)for(let w=0;w<a;w++){
  let num=0;
  for(let o=0;o<d;o++)for(let i=0;i<d;i++){
   num+=signs[z][i]*signs[w][o]*U[o*d+i]*U[(o^masks[y])*d+(i^masks[x])];terms++
  }
  ck(Number.isSafeInteger(num),"exact Pauli coefficient");sum+=BigInt(num)**2n
 }
 return [sum,terms]
}
function pauliOracle(){
 let tests=0,terms=0,rows=[];
 for(const [m,l,j,K] of [[3,1,1,4],[4,1,1,2],[4,2,1,2]])for(const s of [-1,1]){
  const d=4**m,R=1<<m,a=4**j;let U=ident(d),W=ident(d),p=[];
  for(let k=0;k<=K;k++){
   if(k){U=aleft(k===1?U:hleft(U,d),m,s);W=aleft(hleft(W,d),m,s)}
   const x=densePurity(U,m,l,j),[y,n]=ptm(W,m,l,j);terms+=n;
   const denX=BigInt(d)**2n*BigInt(R)**BigInt(4*Math.max(0,k-1));
   const denY=BigInt(a*d)**2n*BigInt(R)**BigInt(4*k);
   ck(x*denY===y*denX,"two-wall purity equals compressed one-copy Pauli overlap");
   p.push(frac(x,denX));tests++
  }
  rows.push({sites:m,middle_start:l,middle_sites:j,sign:s,purities:p})
 }
 return {exact_checks:tests,pauli_matrix_terms:terms,rows}
}
function atomBound(){
 const u=[1000000,500000,268889,151198,86338,49646,28751,16932,10085,6027,3630];
 const w=[1151,866,855,852,851,850,851,852,855,866,1151];
 ck(w.reduce((a,b)=>a+b,0)===10000,"trial normalization");
 let n=0n;for(let i=0;i<11;i++)for(let j=0;j<11;j++)n+=BigInt(w[i]*w[j])*BigInt(u[Math.abs(i-j)])**2n;
 const d=10n**20n;ck(n*1000000n<145781n*d,"aggregate atom-square threshold");
 return {source_upper_millionths:u,trial_weights:w,weight_denominator:10000,
  atom_square_sum_upper_exact:frac(n,d),atom_square_sum_upper_billionths:String((n*1000000000n+d-1n)/d)}
}
console.log(JSON.stringify({status:"PASS_TWO_WALL_SPECTRAL_CERTIFICATES",ordinary_local:ordinary(),first_layer:firstLayer(),pauli_compression:pauliOracle(),atom_square_bound:atomBound()},null,2));
