// Exact generic complex-array audit; Gaussian integers, no external dependencies.
const check=(p,m)=>{if(!p)throw Error(m)};
const z=[0n,0n],one=[1n,0n];
const add=([a,b],[c,d])=>[a+c,b+d];
const neg=([a,b])=>[-a,-b];
const sub=(a,b)=>add(a,neg(b));
const mul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c];
const star=([a,b])=>[a,-b];
const norm=([a,b])=>a*a+b*b;
const eq=([a,b],[c,d])=>a===c&&b===d;
const sum=xs=>xs.reduce(add,z);
const outer=(v,i,j)=>mul(v[i],star(v[j]));
const J=(v,i,j)=>sum(v.map(w=>outer(w,i,j)));
const residual=(u,v,a,i)=>sub(mul(u[a],v[i]),mul(u[i],v[a]));
const alphabet=[z,one,[-1n,0n],[0n,1n],[0n,-1n],[1n,1n]];
const vectors=alphabet.flatMap(a=>alphabet.map(b=>[a,b]));
let families=0,defectChecks=0,rankOneChecks=0,rankOnePass=0,zeroReferenceChecks=0,complexPhasePass=0;
for(const u of vectors)for(const v of vectors)for(const w of vectors){
  const V=[v,w];families++;
  for(let a=0;a<2;a++)for(let i=0;i<2;i++){
    const lhs=sum(V.map(x=>[norm(residual(u,x,a,i)),0n]));
    const rhs=add(sub(sub(mul(outer(u,a,a),J(V,i,i)),
      mul(outer(u,a,i),J(V,i,a))),mul(outer(u,i,a),J(V,a,i))),mul(outer(u,i,i),J(V,a,a)));
    check(eq(lhs,rhs),"defect identity");defectChecks++;
  }
  const same=[0,1].every(i=>[0,1].every(j=>eq(J(V,i,j),outer(u,i,j))));
  const a=u.findIndex(x=>norm(x)!==0n);
  if(a<0){
    check(same===V.every(x=>x.every(y=>eq(y,z))),"zero reference");zeroReferenceChecks++;
  }else{
    const collinear=V.every(x=>[0,1].every(i=>eq(residual(u,x,a,i),z)));
    const normalized=eq(J(V,a,a),outer(u,a,a));
    check(same===(collinear&&normalized),"rank one iff");rankOneChecks++;
    if(same){rankOnePass++;
      if(V.some(x=>x[a][1]!==0n && !eq(x[a],u[a])))complexPhasePass++;
    }
  }
}
// Explicit complex phases: each pair represents normalized weighted maps
// after dividing by sqrt(sum |c|^2), here with integer numerator.
let scaledChecks=0,anchorChecks=0;
for(const u of vectors.filter(u=>u.some(x=>norm(x)!==0n)))for(const c of alphabet)for(const d of alphabet){
  const V=[u.map(x=>mul(c,x)),u.map(x=>mul(d,x))],S=norm(c)+norm(d);
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    check(eq(J(V,i,j),mul([S,0n],outer(u,i,j))),"scaled Choi");scaledChecks++;
  }
  const a=u.findIndex(x=>norm(x)!==0n);
  for(const x of V)for(const e of alphabet){
    check(eq(x[a],mul(e,u[a]))===x.every((y,i)=>eq(y,mul(e,u[i]))),"anchor criterion");anchorChecks++;
  }
}
console.log(JSON.stringify({status:"PASS",scope:"generic complex arrays only",
  alphabetSize:alphabet.length,vectorDimension:2,families,defectChecks,
  rankOneChecks,rankOnePass,zeroReferenceChecks,complexPhasePass,
  scaledChecks,anchorChecks,lean:"SEPARATE_STRICT_CI"},null,2));
