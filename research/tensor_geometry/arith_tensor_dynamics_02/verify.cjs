'use strict';
// ATD-02 exact rank-two controls; Node.js >=16, no dependencies.
function main(){
 let checks=0;
 const ck=(b,s)=>{if(!b)throw Error(s);checks++;};
 const abs=x=>x<0n?-x:x;
 function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a;}
 const fr=(a,b=1n)=>{if(!b)throw Error('zero denominator');if(b<0n){a=-a;b=-b;}let g=gcd(a,b);return [a/g,b/g];};
 const fm=(a,b)=>fr(a[0]*b[0],a[1]*b[1]);
 const fe=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const ge=(a,b)=>a[0]*b[1]>=b[0]*a[1];
 const le=(a,b)=>ge(b,a);
 const sq=a=>fm(a,a);
 const I=[[1n,0n],[0n,1n]];
 const mul=(A,B)=>A.map(r=>[0,1].map(j=>r[0]*B[0][j]+r[1]*B[1][j]));
 const T=A=>[[A[0][0],A[1][0]],[A[0][1],A[1][1]]];
 const scale=(q,A)=>A.map(r=>r.map(x=>q*x));
 const eq=(A,B)=>A.every((r,i)=>r.every((x,j)=>x===B[i][j]));
 const det=A=>A[0][0]*A[1][1]-A[0][1]*A[1][0];
 const tr=A=>A[0][0]+A[1][1];
 const f2=A=>A.flat().reduce((s,x)=>s+x*x,0n);
 const content=A=>A.flat().reduce(gcd,0n);
 function primes(q){let p=2n,ps=[];while(p*p<=q){if(q%p===0n){ps.push(p);while(q%p===0n)q/=p;}p++;}if(q>1n)ps.push(q);return ps;}
 function val(x,p){if(!x)throw Error('v(0)');let a=0n;while(x%p===0n){a++;x/=p;}return a;}
 const comp=(t,q)=>[[0n,-q],[1n,t]];
 const metric=(t,q)=>[[2n,t],[t,2n*q]];
 function count(p,b){let c=1n;for(let x=0n;x<p;x++)for(let y=0n;y<p;y++)if((y*y-x*x*x-x-b)%p===0n)c++;return c;}
 function countSS(p){let c=1n;for(let x=0n;x<p;x++)for(let y=0n;y<p;y++)if((y*y-x*x*x-1n)%p===0n)c++;return c;}
 const p5=count(5n,1n),p7=count(7n,1n),ss=countSS(5n);
 ck(p5===9n&&p7===5n&&ss===6n,'curve counts');
 const fixtures=[
  {name:'ordinary_F5',A:comp(6n-p5,5n),q:5n,G:metric(6n-p5,5n),type:'ordinary'},
  {name:'ordinary_F7',A:comp(8n-p7,7n),q:7n,G:metric(8n-p7,7n),type:'ordinary'},
  {name:'supersingular_F5',A:comp(6n-ss,5n),q:5n,G:metric(6n-ss,5n),type:'finite'},
  {name:'stable_E_q4',A:[[-2n,-2n],[4n,2n]],q:4n,G:[[4n,2n],[2n,2n]],type:'finite'},
  {name:'unstable_H_q4',A:[[4n,2n],[2n,2n]],q:4n,type:'unstable'},
  {name:'Jordan_q4',A:[[2n,1n],[0n,2n]],q:4n,type:'jordan'},
  {name:'scalar_q4',A:scale(2n,I),q:4n,G:I,type:'finite'},
  {name:'mixed_sign_q4',A:[[2n,0n],[0n,-2n]],q:4n,G:I,type:'finite'}
 ];
 const out=[];
 const snapshots=new Set([1,2,4,8,16,32,64]);
 for(const f of fixtures){
  const {A,q,G,type,name}=f;
  ck(abs(det(A))===q,name+' determinant');
  if(G){ck(G[0][0]>0n&&det(G)>0n,name+' metric SPD');ck(eq(mul(mul(T(A),G),A),scale(q,G)),name+' metric similitude');}
  if(type==='unstable')ck(tr(A)**2n>4n*q,name+' exact real unequal roots');
  if(type==='jordan')ck(tr(A)**2n===4n*q&&!eq(A,scale(2n,I)),name+' defective');
  let P=I, rows=[];
  for(let n=1;n<=64;n++){
   P=mul(P,A);const N=BigInt(n),D=q**N,C=content(P),F=f2(P);
   ck(abs(det(P))===D,name+' power determinant');
   ck(D%(C*C)===0n,name+' Smith divisibility');
   let local=[], rawFactor=fr(1n), convex=fr(1n), reconstructed=1n;
   for(const p of primes(q)){
    const a=val(C,p), b=val(D,p)-a;
    ck(a<=b,name+' ordered Smith exponents');
    reconstructed*=p**(a+b);
    const u=p**(b-a);
    // exp(2 times convexity correction) = (u+1)^2/(4u).
    const corr=fr((u+1n)**2n,4n*u);
    ck(ge(corr,fr(1n)),name+' Jensen');
    convex=fm(convex,corr);
    // Direct evaluation of normalized lambda=1 Smith pressure.
    rawFactor=fm(rawFactor,fr(1n,p**a*2n));
    rawFactor=fm(rawFactor,fr(u+1n,u));
    if(type==='ordinary')ck(a===0n&&b===N,name+' ordinary slopes exact');
    if(type==='finite'&&n%2===0)ck(a===b,name+' even power isoclinic');
    if(type==='unstable')ck(a===N&&b===N,name+' unstable isoclinic');
    local.push({p,a,b});
   }
   ck(reconstructed===D,name+' full determinant prime support');
   const centered=fr(F,2n*D),raw=fm(fr(F,2n),sq(rawFactor));
   ck(ge(centered,fr(1n)),name+' norm AMGM');
   ck(fe(raw,fm(centered,convex)),name+' exact pressure decomposition');
   if(type==='ordinary'){
    ck(ge(raw,fr(D,4n)),name+' exponential lower bound');
    // G similitude supplies a uniform bound: cond(G) <= trace(G)^2/det(G).
    ck(le(centered,fr(tr(G)**2n,det(G))),name+' centered bounded by metric');
   }
   if(type==='finite'&&n%2===0){ck(fe(centered,fr(1n)),name+' even power centered zero');ck(fe(raw,fr(1n)),name+' even power raw zero');}
   if(type==='jordan')ck(fe(centered,fr(8n+N*N,8n)),name+' polynomial Jordan growth');
   if(type==='unstable')ck(fe(raw,centered),name+' purely archimedean instability');
   if(snapshots.has(n))rows.push({n,local,centered_exp2:centered,raw_exp2:raw,convex_exp2:convex});
  }
  out.push({name,A,q,type,metric:G||null,rows});
 }
 // Independent algebraic comparison of same finite pressure sequences from ATD-01.
 const e=out.find(x=>x.name==='stable_E_q4'),h=out.find(x=>x.name==='unstable_H_q4');
 for(let i=0;i<e.rows.length;i++)ck(JSON.stringify(e.rows[i].local,replacer)===JSON.stringify(h.rows[i].local,replacer),'same finite pressures');
 // Tensor-product closure on two positive certificates, by explicit 4x4 matrix multiplication.
 const kron=(A,B)=>A.flatMap(a=>B.map(b=>a.flatMap(x=>b.map(y=>x*y))));
 const mm=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((s,x,k)=>s+x*B[k][j],0n)));
 const tt=A=>A[0].map((_,j)=>A.map(r=>r[j]));
 const eqn=(A,B)=>A.every((r,i)=>r.every((x,j)=>x===B[i][j]));
 const a=fixtures[0],b=fixtures[1],G=kron(a.G,b.G),A=kron(a.A,b.A);
 ck(eqn(mm(mm(tt(A),G),A),G.map(r=>r.map(x=>a.q*b.q*x))),'tensor polarization');
 return {schema:'ATD-02/v1',checks,fixture_count:fixtures.length,powers_per_fixture:64,elliptic_counts:{ordinary_F5:p5,ordinary_F7:p7,supersingular_F5:ss},fixtures:out,note:'All ratios exact. exp(2*centered gap) and exp(2*raw gap) at lambda=1. Only selected power rows stored; every power checked.'};
}
function replacer(k,v){return typeof v==='bigint'?String(v):v;}
function serialize(v){return JSON.stringify(v,replacer,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module)process.stdout.write(serialize(main()));
