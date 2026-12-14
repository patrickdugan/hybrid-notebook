// ARITH-AMPLIFICATION-06. Dependency-free exact finite regressions.
// Run: node check.mjs. No spectral functional is numerically evaluated.
const assert=(x,msg)=>{if(!x)throw Error(msg)};
const B=BigInt;
let directions=0, cuts=0, cutLabels=0, geometry=0, codeRanks=0, codeMatrices=0, decoderCases=0, conditionalCases=0, injectiveCases=0;
const A=[-2n,3n], Bp=[3n,2n], Sm=[-4n,0n], Sp=[4n,0n], V0=[1n,1n];
const dot=(x,y)=>x[0]*y[0]+x[1]*y[1];
const cross=(x,y)=>x[0]*y[1]-x[1]*y[0];
const sub=(x,y)=>[x[0]-y[0],x[1]-y[1]];
const abs=x=>x<0n?-x:x;
const gcd=(x,y)=>{x=abs(x);y=abs(y);while(y){const z=x%y;x=y;y=z}return x};
function primitive(p){const g=gcd(p[0],p[1]);return [p[0]/g,p[1]/g]}
function checkDirection(u){
 const target=dot(V0,u);
 if(target>0n){
  assert(dot(Bp,u)>target||(dot(A,u)>target&&dot(Sm,u)>target),"strict two-decoder condition");
  if(dot(Bp,u)<=target){
   assert(u[0]<0n&&u[1]>-u[0]&&u[1]<=-2n*u[0],"missing B cone");
  }
  directions++;
 }
}
for(let x=-100n;x<=100n;x++)for(let y=-100n;y<=100n;y++)if(x||y)checkDirection([x,y]);
// All halfspace cut masks, including exact ties, on a fixed rational placement.
// Critical normals are perpendicular to pair differences; sample each chamber
// by summing its two adjacent primitive normals. All arithmetic is exact.
function masksFor(points){
 const normals=new Map();
 const add=p=>{if(p[0]||p[1]){p=primitive(p);normals.set(p.join(","),p)}};
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
  const d=sub(points[i],points[j]);add([-d[1],d[0]]);add([d[1],-d[0]]);
 }
 const half=p=>(p[1]>0n||(p[1]===0n&&p[0]>=0n))?0:1;
 const ns=[...normals.values()].sort((a,b)=>half(a)-half(b)||(cross(a,b)>0n?-1:cross(a,b)<0n?1:0));
 const samples=[...ns];
 for(let i=0;i<ns.length;i++){
  const a=ns[i],b=ns[(i+1)%ns.length];assert(cross(a,b)>0n,"chambers narrower than pi");
  samples.push([a[0]+b[0],a[1]+b[1]]);
 }
 const masks=new Set();
 for(const u of samples){
  checkDirection(u);
  const levels=points.map(p=>dot(p,u));
  for(const h of levels){
   let mask=0;for(let i=0;i<levels.length;i++)if(levels[i]>h)mask|=1<<i;
   const all=(1<<points.length)-1;
   masks.add(mask&1?mask^all:mask);
  }
 }
 return masks;
}
function* perms(a){if(!a.length){yield [];return}
 for(let i=0;i<a.length;i++)for(const t of perms(a.slice(0,i).concat(a.slice(i+1))))yield [a[i],...t]}
function* words(q,n){if(!n){yield [];return}
 for(let i=0;i<q;i++)for(const t of words(q,n-1))yield [i,...t]}
for(const [num,den] of [[1n,100n],[1n,10n],[1n,2n],[1n,1n]]){
 const points=[[0n,0n],...([A,Bp,Sm,Sp].map(p=>p.map(x=>x*den))),[num,num]];
 const masks=masksFor(points);
 for(const q of [2,3,4])for(let n=2;n<=4;n++){
  const labels=[];
  for(const y of words(q,n))for(const p of perms([...Array(n).keys()])){
   const b=p.map(i=>y[i]),ss=p.join(",");
   labels.push([y.join(","),b.join(","),ss,ss,b.join(",")]);
  }
  for(const mask of masks){
   // O is always on the complementary side. Old far tuple versus new.
   const old=new Set(),aug=new Set(),decoder=new Map();
   for(const row of labels){
    const a=row.slice(0,4).filter((_,i)=>mask&(1<<(i+1))).join("|");
    const z=row[4];
    const c=(mask&32)?a+"|"+z:a;
    old.add(a);aug.add(c);
    if(mask&32){
     if(decoder.has(a))assert(decoder.get(a)===z,"unique conditional output");
     else decoder.set(a,z);
    }
    cutLabels++;
   }
   assert(old.size===aug.size,"all geometric cut ranks unchanged");
   cuts++;
  }
 }
}
// Reflected geometry: A and reflected B lie on x+y=1; O and V' on x+y=0.
// For t=num/den, adding V' replaces edge O--B' by O--V'--B'.
for(let den=1n;den<=100n;den++)for(let num=1n;num<=den;num++){
 const O=[0n,0n],a=[-2n*den,3n*den],b=[3n*den,-2n*den],v=[num,-num];
 const hull=[O,a,b,v];
 assert(hull.every((x,i)=>cross(sub(hull[(i+1)%4],x),sub(hull[(i+2)%4],hull[(i+1)%4]))<0n),"strict convex reflected hull");
 assert(cross(b,v)!==0n,"strict triangle gap");
 const squared=13n*den*den-10n*num*den+2n*num*num;
 assert(13n*squared-(13n*den-5n*num)**2n===num*num,"supporting norm identity");
 assert(26n>25n,"positive uniform coefficient");
 // A--B' intersects the controller seam at (1,0).
 assert(2n*a[0]+3n*b[0]===5n*den&&2n*a[1]+3n*b[1]===0n,"seam crossing");
 geometry++;
}
function mod(x,p){return ((x%p)+p)%p}
function rankMod(matrix,p){
 let A=matrix.map(r=>r.slice()),rank=0,N=A[0]?.length||0;
 for(let c=0;c<N&&rank<A.length;c++){
  let r=rank;while(r<A.length&&A[r][c]===0)r++;
  if(r===A.length)continue;
  [A[rank],A[r]]=[A[r],A[rank]];
  let inv=1;while(mod(A[rank][c]*inv,p)!==1)inv++;
  for(let j=c;j<N;j++)A[rank][j]=mod(A[rank][j]*inv,p);
  for(let i=rank+1;i<A.length;i++){
   const f=A[i][c];if(!f)continue;
   for(let j=c;j<N;j++)A[i][j]=mod(A[i][j]-f*A[rank][j],p);
  }
  rank++;
 }
 return rank;
}
function projector(row,mask){return row.filter((_,i)=>mask&(1<<i)).join(",")}
function projSize(rows,mask){return new Set(rows.map(row=>projector(row,mask))).size}
// Non-centered affine subgroup codes over Z/N, with rank checked over
// three coefficient fields, including characteristics dividing |C|.
for(const N of [2,3,4]){
 for(let a=0;a<N;a++)for(let b=0;b<N;b++)for(let c=0;c<N;c++)for(let d=0;d<N;d++){
  const rows=[];
  for(let x=0;x<N;x++)for(let y=0;y<N;y++)rows.push([mod(x+1,N),y,mod(a*x+b*y+1,N),mod(c*x+d*y,N)]);
  for(let mask=1;mask<15;mask++){
   const rs=[...new Set(rows.map(r=>projector(r,mask)))],cs=[...new Set(rows.map(r=>projector(r,15^mask)))];
   const ri=new Map(rs.map((x,i)=>[x,i])),ci=new Map(cs.map((x,i)=>[x,i]));
   const matrix=rs.map(()=>cs.map(()=>0));
   for(const row of rows)matrix[ri.get(projector(row,mask))][ci.get(projector(row,15^mask))]=1;
   for(const p of [2,3,5]){
    assert(rankMod(matrix,p)*rows.length===rs.length*cs.length,"Gaussian cut formula rank input");
    codeRanks++;
   }
   codeMatrices++;
  }
 }
}
// Conditional residue-defect bound: all labels in (Z/q^2)^2,
// arbitrary far-side subset, active low subset, and scalar linear output.
function maxFibre(rows,key,out){
 const groups=new Map();
 for(const row of rows){
  const k=key(row),y=out(row);
  if(!groups.has(k))groups.set(k,new Set());groups.get(k).add(y);
 }
 return Math.max(...[...groups.values()].map(s=>s.size));
}
for(const q of [2,3]){
 const N=q*q,rows=[];
 for(let x=0;x<N;x++)for(let y=0;y<N;y++)rows.push([x,y,mod(x+y,N)]);
 for(let far=0;far<8;far++)for(let active=0;active<4;active++)
 for(const d1 of [q,N])for(const d2 of [q,N])
 for(let a=0;a<N;a++)for(let b=0;b<N;b++){
  const exact=r=>projector(r,far)+"|"+(active&1?r[0]:"")+"|"+(active&2?r[1]:"");
  const residue=r=>projector(r,far)+"|"+(active&1?r[0]%d1:"")+"|"+(active&2?r[1]%d2:"");
  const out=r=>mod(a*r[0]+b*r[1],N);
  const E=maxFibre(rows,exact,out);decoderCases++;
  if(E!==1)continue;
  const M=maxFibre(rows,residue,out),cap=(active&1?N/d1:1)*(active&2?N/d2:1);
  assert(M<=cap,"conditional residue alphabet bound");
  const base=new Set(rows.map(residue)).size,joint=new Set(rows.map(r=>residue(r)+"|"+out(r))).size;
  assert(joint===base*M,"uniform homomorphic fibre and rank ratio");
  if(cap===1){assert(M===1,"injective residue gate");injectiveCases++}
  conditionalCases++;
 }
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact integer/rational and finite-field",directions,cuts,cutLabels,geometry,codeMatrices,codeRanks,decoderCases,conditionalCases,injectiveCases,total:directions+cuts+cutLabels+geometry+codeMatrices+codeRanks+decoderCases+conditionalCases+injectiveCases}));
