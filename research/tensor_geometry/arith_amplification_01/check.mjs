// CPU-only, dependency-free exact finite regression tests.
// Run: node check.mjs
const F=(n,d=1n)=>[BigInt(n),BigInt(d)];
const add=(a,b)=>[a[0]*b[1]+b[0]*a[1],a[1]*b[1]];
const mul=(a,b)=>[a[0]*b[0],a[1]*b[1]];
const div=(a,b)=>[a[0]*b[1],a[1]*b[0]];
const eq=(a,b)=>a[0]*b[1]===b[0]*a[1];
const ge=(a,b)=>a[0]*b[1]>=b[0]*a[1];
const sum=xs=>xs.reduce(add,F(0));
const assert=(v,msg)=>{if(!v)throw Error(msg)};
function* compositions(n,k){
  if(k===1){if(n>0)yield [n];return}
  for(let x=1;x<=n-k+1;x++)for(const tail of compositions(n-x,k-1))yield [x,...tail];
}
let independent=0, equality=0, capacity=0, certificates=0, crt=0;
for(let m=1;m<=5;m++)for(let N=m;N<=16;N++)for(const ks of compositions(N,m)){
  const cost=sum(ks.map(k=>F(N,k)));
  assert(ge(cost,F(m*m)),"independent bound");
  assert(eq(cost,F(m*m))===ks.every(k=>k===ks[0]),"equality characterization");
  independent++;if(eq(cost,F(m*m)))equality++;
}
for(let r1=1;r1<=3;r1++)for(let r2=1;r2<=3;r2++)for(let r3=1;r3<=3;r3++)
for(let k1=1;k1<=5;k1++)for(let k2=1;k2<=5;k2++)for(let k3=1;k3<=5;k3++){
  const r=[r1,r2,r3],k=[k1,k2,k3],m=r.reduce((a,b)=>a+b,0),R=Math.max(...r);
  const S=sum(k.map((x,i)=>F(x*r[i],5)));
  const cost=sum(k.map(x=>F(5,x)));
  assert(ge(mul(F(R),mul(S,cost)),F(m*m)),"bounded capacity");
  capacity++;
}
// Exact rational primal/dual KKT certificates for shared-source model.
function certificate(A,S,c,f,l,z,target){
  const rows=A.map(row=>sum(row.map((a,i)=>mul(F(a),f[i]))));
  assert(rows.every((v,j)=>ge(S[j],v)),"primal feasible");
  assert(l.every((x,j)=>ge(x,F(0))&&(eq(x,F(0))||eq(rows[j],S[j]))),"dual feasibility/slackness");
  const b=c.map((_,i)=>sum(A.map((row,j)=>mul(l[j],F(row[i])))));
  for(let i=0;i<c.length;i++){
    assert(eq(mul(b[i],mul(f[i],f[i])),c[i]),"stationarity");
    assert(ge(z[i],F(0))&&eq(mul(z[i],z[i]),mul(c[i],b[i])),"square-root witness");
  }
  const C=sum(c.map((x,i)=>div(x,f[i])));
  const L=div(mul(sum(z),sum(z)),sum(l.map((x,j)=>mul(x,S[j]))));
  assert(eq(C,L)&&eq(C,F(target)),"tight dual certificate");
  certificates++;
}
certificate([[1,1,0,0],[0,0,1,1]],[F(1),F(1)],[F(1),F(1),F(1),F(1)],[F(1,2),F(1,2),F(1,2),F(1,2)],[F(4),F(4)],[F(2),F(2),F(2),F(2)],8);
certificate([[1,1],[1,1]],[F(1),F(1)],[F(1),F(1)],[F(1,2),F(1,2)],[F(4),F(0)],[F(2),F(2)],4);
certificate([[1,1,0],[0,1,1]],[F(1),F(1)],[F(1),F(2),F(1)],[F(1,2),F(1,2),F(1,2)],[F(4),F(4)],[F(2),F(4),F(2)],8);
certificate([[1,4]],[F(1)],[F(1),F(1)],[F(1,3),F(1,6)],[F(9)],[F(3),F(6)],9);
// Integer scalar/diagonal family: arbitrarily high prime valuations and full residue rank,
// while log height is linear in m. Does not implement surplus amplification.
for(const q of [5n,7n,11n])for(let m=1;m<=12;m++){
  const a=6n**BigInt(m);
  for(const p of [2n,3n]){
    let b=a,v=0;while(b%p===0n){b/=p;v++}
    assert(v===m,"exact valuation");
  }
  assert(a%q!==0n,"diagonal remains invertible mod q");
  assert(a*a*a===6n**BigInt(3*m),"rank-three determinant identity");
  crt++;
}
console.log(JSON.stringify({status:"PASS",arithmetic:"exact BigInt rational comparisons",independent,equality,capacity,certificates,crt,total:independent+capacity+certificates+crt}));
