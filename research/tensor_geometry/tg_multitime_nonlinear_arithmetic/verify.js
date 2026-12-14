"use strict";
// MT17. Exact finite nonlinear causality, weighted subset instruments,
// public toy elliptic state quotients and clean binary permutations.
const RCB=[["t0","mul","X1","X2"],["t1","mul","Y1","Y2"],["t2","mul","Z1","Z2"],["t3","add","X1","Y1"],["t4","add","X2","Y2"],["t3","mul","t3","t4"],["t4","add","t0","t1"],["t3","sub","t3","t4"],["t4","add","X1","Z1"],["t5","add","X2","Z2"],["t4","mul","t4","t5"],["t5","add","t0","t2"],["t4","sub","t4","t5"],["t5","add","Y1","Z1"],["X3","add","Y2","Z2"],["t5","mul","t5","X3"],["X3","add","t1","t2"],["t5","sub","t5","X3"],["Z3","mul","A","t4"],["X3","mul","B3","t2"],["Z3","add","X3","Z3"],["X3","sub","t1","Z3"],["Z3","add","t1","Z3"],["Y3","mul","X3","Z3"],["t1","add","t0","t0"],["t1","add","t1","t0"],["t2","mul","A","t2"],["t4","mul","B3","t4"],["t1","add","t1","t2"],["t2","sub","t0","t2"],["t2","mul","A","t2"],["t4","add","t4","t2"],["t0","mul","t1","t4"],["Y3","add","Y3","t0"],["t0","mul","t5","t4"],["X3","mul","t3","X3"],["X3","sub","X3","t0"],["t0","mul","t3","t1"],["Z3","mul","t5","Z3"],["Z3","add","Z3","t0"]];
const ok=(x,m)=>{if(!x)throw Error(m)};
const sum=a=>a.reduce((x,y)=>x+y,0),prod=a=>a.reduce((x,y)=>x*y,1),range=n=>Array.from({length:n},(_,i)=>i);
const mod=(x,p)=>(x%p+p)%p,key=x=>JSON.stringify(x);
function width(n){let b=0;for(let x=1;x<n;x*=2)b++;return b}
function tuples(d){let a=[[]];for(const n of d)a=a.flatMap(x=>range(n).map(i=>x.concat([i])));return a}
function gcd(a,b){while(b)[a,b]=[b,a%b];return a<0n?-a:a}
function F(a,b=1n){a=BigInt(a);b=BigInt(b);const g=gcd(a,b);return [a/g,b/g]}
const add=(a,b)=>F(a[0]*b[1]+a[1]*b[0],a[1]*b[1]),mul=(a,b)=>F(a[0]*b[0],a[1]*b[1]);
const str=([a,b])=>b===1n?String(a):a+"/"+b;
const same=(a,b)=>key(a)===key(b);
function rng(seed){let x=seed>>>0;return n=>{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x%n}}
function shuffle(n,r){const a=range(n);for(let i=n-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function* inject(n,k,p=[]){
 if(p.length===k){yield p;return}
 for(let i=0;i<n;i++)if(!p.includes(i))yield*inject(n,k,p.concat(i));
}
function analyzeCut(T,U,V){
 // T indexed u*V+v; pair [early tuple, late tuple].
 const a=range(U).map(u=>key(T[u*V][0]));
 const s=range(U).map(u=>key(range(V).map(v=>T[u*V+v][1])));
 let pred=T.every((x,i)=>key(x[0])===a[Math.floor(i/V)]);
 // Late output fibers must coincide exactly with (row class, future input).
 const forward=new Map(),backward=new Map();
 for(let i=0;i<T.length;i++){
  const x=key(T[i][1]),z=key([s[Math.floor(i/V)],i%V]);
  if(forward.has(z)&&forward.get(z)!==x||backward.has(x)&&backward.get(x)!==z)pred=false;
  forward.set(z,x);backward.set(x,z);
 }
 // Independent matrix-unit evaluation of early reduced channel.
 let actual=true;
 for(let i=0;i<T.length;i++)for(let j=0;j<T.length;j++){
  const x=T[i],y=T[j],r=T[Math.floor(i/V)*V],t=T[Math.floor(j/V)*V];
  const observed=same(x[1],y[1])?key([x[0],y[0]]):null;
  const desired=i%V===j%V&&same(r[1],t[1])?key([r[0],t[0]]):null;
  if(observed!==desired)actual=false;
 }
 ok(pred===actual,"nonlinear quantum causality");
 if(!pred)return {causal:false,triangular:T.every((x,i)=>key(x[0])===a[Math.floor(i/V)])};
 const S=[...new Set(s)],ids=s.map(x=>S.indexOf(x)),counts=S.map((_,j)=>ids.filter(i=>i===j).length);
 // Independent row supports of the flattened target: each row has V columns;
 // distinct residual classes have disjoint column supports.
 const rows=new Map(),seen=new Map();
 for(let u=0;u<U;u++){
  const r=range(V).map(v=>key([v,T[u*V+v][1]])).sort().join(";");
  rows.set(r,(rows.get(r)||0)+1);
  for(let v=0;v<V;v++){
   const col=key([v,T[u*V+v][1]]);
   if(seen.has(col))ok(seen.get(col)===r,"orthogonal support rectangles");
   seen.set(col,r);
  }
 }
 ok(same([...rows.values()].sort((a,b)=>a-b),counts.slice().sort((a,b)=>a-b)),"Schmidt weights");
 return {causal:true,triangular:true,ids,counts};
}
// Fixed-cap formula and exact rational inclusion-probability certificate.
function weighted(counts,c){
 const n=counts.slice().sort((a,b)=>b-a).map(BigInt),N=n.reduce((a,b)=>a+b,0n),R=n.length;
 if(c>=R)return {fidelity:{constant:"1",radical_coefficient:"0",radicand:"1"},heavy:R,subsets:1,mass_checks:R};
 let k=0,S=n.reduce((a,b)=>a+b*b,0n);
 while(k<c-1&&n[k]*n[k]*BigInt(c-k)>S){S-=n[k]*n[k];k++}
 const d=BigInt(c-k),A=n.slice(0,k).reduce((a,b)=>a+b,0n),tail=n.slice(k);
 ok(tail.every(x=>d*x*x<=S)&&n.slice(0,k).every(x=>d*x*x>=S),"water filling");
 // Systematic sampling of d labels with inclusion tau_i=d n_i^2/S.
 const lens=tail.map(x=>d*x*x),p=[0n];for(const x of lens)p.push(p.at(-1)+x);
 ok(p.at(-1)===d*S,"inclusion total");
 const edges=[...new Set([0n,S,...p.map(x=>x%S)])].sort((a,b)=>a<b?-1:a>b?1:0);
 const masses=n.map(()=>F(0)),inclusion=tail.map(()=>0n),subsets=new Map();
 let weight=0n;
 for(let j=0;j+1<edges.length;j++){
  const len=edges[j+1]-edges[j];if(!len)continue;
  const mid=edges[j]+edges[j+1],idx=[];
  for(let h=0n;h<d;h++){
   const t=mid+2n*h*S;
   const i=lens.findIndex((_,i)=>2n*p[i]<=t&&t<2n*p[i+1]);
   ok(i>=0,"systematic sample");idx.push(i);
  }
  ok(new Set(idx).size===Number(d),"subset size");
  const a=idx.join(",");subsets.set(a,(subsets.get(a)||0n)+len);weight+=len;
  for(let i=0;i<k;i++)masses[i]=add(masses[i],F(len,S));
  for(const i of idx){inclusion[i]+=len;masses[k+i]=add(masses[k+i],F(len,lens[i]));}
 }
 ok(weight===S&&inclusion.every((x,i)=>x===lens[i]),"inclusion marginals");
 ok(masses.every(z=>str(z)==="1"),"filter completeness");
 // n_i sqrt(1/tau_i) is the same sqrt(S/d) for every tail label.
 // Thus every branch amplitude sqrt(w)*(A+sqrt(d*S))/N exactly.
 const H=d*S,constant=F(A*A+H,N*N),coef=F(2n*A,N*N);
 const top=n.slice(0,c).reduce((a,b)=>a+b,0n),slack=N*top-A*A-H;
 ok(slack>=0n&&slack*slack>=4n*A*A*H,"weighted value within Schmidt bound");
 if(c===1)ok(A===0n&&H===n.reduce((a,b)=>a+b*b,0n),"singleton fidelity");
 if(n.every(x=>x===n[0]))ok(A===0n&&str(constant)===str(F(c,R)),"uniform fidelity");
 return {fidelity:{constant:str(constant),radical_coefficient:str(coef),radicand:String(H)},heavy:k,subsets:subsets.size,mass_checks:R};
}
function* partitions(N,max=N,p=[]){
 if(!N){yield p;return}
 for(let a=Math.min(N,max);a>=1;a--)yield*partitions(N-a,a,p.concat(a));
}
function exhaustive(){
 let maps=0,cuts=0,causal=0,triangular=0,triBad=0,nonuniform=0,weightedCaps=0,weightedSubsets=0,weightedMass=0;const hist=new Map();
 for(const [U,V,E,L] of [[2,2,2,2],[2,2,2,3],[3,2,2,3],[3,2,2,4]]){
  for(const arr of inject(E*L,U*V)){
   const T=arr.map(x=>[[Math.floor(x/L)],[x%L]]);
   const r=analyzeCut(T,U,V);maps++;cuts++;
   if(r.triangular)triangular++;
   if(r.triangular&&!r.causal)triBad++;
   if(r.causal){causal++;if(new Set(r.counts).size>1)nonuniform++;
    hist.set(r.counts.slice().sort((a,b)=>b-a).join(","),r.counts);}
  }
 }
 // Additional all integer histograms through total 14.
 for(let N=1;N<=14;N++)for(const p of partitions(N))hist.set(p.join(","),p);
 for(const p of hist.values())for(let c=1;c<=p.length;c++){
  const z=weighted(p,c);weightedCaps++;weightedSubsets+=z.subsets;weightedMass+=z.mass_checks;
 }
 return {maps,cuts,causal,triangular,triBad,nonuniform,distinct_histograms:hist.size,weightedCaps,weightedSubsets,weightedMass};
}
function streamCases(){
 const r=rng(20261214);let cuts=0,transitions=0,streams=0,nonuniform=0,maxStates=0;
 for(let z=0;z<150;z++){
  const n=2+r(3),ds=range(n).map(()=>2+r(2));let h=1;
  const steps=ds.map((d,i)=>{const k=i===n-1?1:1+r(4),e=Math.ceil(h*d/k)+1,old=h;h=k;
   return {d,k,e,old,map:shuffle(k*e,r).slice(0,old*d)};});
  const X=tuples(ds),Y=X.map(x=>{let h=0,out=[];for(let i=0;i<n;i++){const s=steps[i],z=s.map[h*s.d+x[i]];out.push(Math.floor(z/s.k));h=z%s.k}return out;});
  ok(new Set(Y.map(key)).size===X.length,"stream injective");
  const states=[];
  for(let i=0;i<=n;i++){
   const U=prod(ds.slice(0,i)),V=prod(ds.slice(i)),T=Y.map(y=>[y.slice(0,i),y.slice(i)]);
   const a=analyzeCut(T,U,V);ok(a.causal,"generated stream causal");
   states.push(a.ids);cuts++;maxStates=Math.max(maxStates,a.counts.length);
   if(new Set(a.counts).size>1)nonuniform++;
  }
  for(let i=0;i<n;i++){
   const f=new Map(),g=new Map(),V=prod(ds.slice(i+1));
   for(let j=0;j<states[i+1].length;j++){
    const u=key([states[i][Math.floor(j/ds[i])],j%ds[i]]),v=key([Y[j*V][i],states[i+1][j]]);
    ok(!f.has(u)||f.get(u)===v,"residual transition well defined");
    ok(!g.has(v)||g.get(v)===u,"residual transition injective");
    f.set(u,v);g.set(v,u);
   }transitions+=f.size;
  }streams++;
 }
 return {streams,cuts,transitions,nonuniform,maxStates};
}
function adaptive(){
 const p=[F(8,10),F(1,10),F(1,10)],F0=p.reduce((a,b)=>add(a,mul(b,b)),F(0));
 // Pair {0,1}: probabilities z0=1/4, z1=1; other singleton branches.
 const fp=add(mul(add(mul(p[0],F(1,2)),p[1]),add(mul(p[0],F(1,2)),p[1])),add(mul(mul(p[0],p[0]),F(3,4)),mul(p[2],p[2])));
 const cost=add(mul(p[0],F(1,4)),p[1]);
 ok(str(fp)==="37/50"&&str(cost)==="3/10"&&str(F0)==="33/50","adaptive rational witness");
 // Fixed cap F2=(66+16 sqrt(2))/100. At target .74 its fixed-policy
 // mixture cost is sqrt(2)/4; adaptive optimum is sqrt(2)/5.
 ok(9*8<100,"rational adaptive strictly below fixed mix");
 // Balanced two pair branches each have z_H=1/(8 sqrt2),
 // z_L=1/sqrt2; cross term per branch 1/25 and total cost sqrt2/5.
 const zH=F(1,16),zL=F(1,2); // coefficients of sqrt(2)
 ok(str(mul(F(2),mul(zH,zL)))==="1/16","balanced product");
 const gc=mul(F(2),mul(mul(p[0],p[1]),F(1,4)));
 ok(str(add(F0,add(gc,gc)))==="37/50","balanced fidelity");
 const cc=mul(F(2),add(mul(p[0],zH),mul(p[1],zL)));
 ok(str(cc)==="1/5","balanced cost coefficient");
 ok(8n*zH[0]*zH[0]<zH[1]*zH[1]&&2n*zL[0]*zL[0]<=zL[1]*zL[1],"remaining singleton masses");
 return {histogram:[8,1,1],hard_binary_cap:1,zero_memory_fidelity:str(F0),fixed_one_qubit:weighted([8,1,1],2).fidelity,target:str(fp),rational_adaptive_cost:str(cost),exact_adaptive_cost:"sqrt(2)/5",fixed_policy_hull_cost:"sqrt(2)/4"};
}
function pow(a,n,p){let x=1;for(;n;n=Math.floor(n/2)){if(n%2)x=mod(x*a,p);a=mod(a*a,p)}return x}
function inv(a,p){ok(mod(a,p)!==0,"inverse");return pow(mod(a,p),p-2,p)}
function affineAdd(c,P,Q){
 const p=c.p;if(P===null)return Q;if(Q===null)return P;const [x,y]=P,[u,v]=Q;
 if(x===u&&mod(y+v,p)===0)return null;
 const s=mod(x===u?(3*x*x+c.a)*inv(2*y,p):(v-y)*inv(u-x,p),p),r=mod(s*s-x-u,p);
 return [r,mod(s*(x-r)-y,p)];
}
function points(c){return [null,...tuples([c.p,c.p]).filter(([x,y])=>mod(y*y-x*x*x-c.a*x-c.b,c.p)===0)]}
function project(P,lambda,p){return (P===null?[0,1,0]:P.concat(1)).map(x=>mod(lambda*x,p))}
function canon(P,p){const [x,y,z]=P;ok(x!==0||y!==0||z!==0,"zero projective");
 if(!z){ok(x===0&&y!==0,"infinity");return null}return [mod(x*inv(z,p),p),mod(y*inv(z,p),p)]}
function scale(P){return P[2]||P[1]}
function rcb(c,P,Q){
 const z={X1:P[0],Y1:P[1],Z1:P[2],X2:Q[0],Y2:Q[1],Z2:Q[2],A:c.a,B3:mod(3*c.b,c.p)};
 for(const [t,o,a,b] of RCB){const x=z[a],y=z[b];z[t]=mod(o==="mul"?x*y:o==="add"?x+y:x-y,c.p)}
 return [z.X3,z.Y3,z.Z3];
}
function degrees(){
 const z={X1:[1,0],Y1:[1,0],Z1:[1,0],X2:[0,1],Y2:[0,1],Z2:[0,1],A:[0,0],B3:[0,0]};
 for(const [t,o,a,b] of RCB){const x=z[a],y=z[b];if(o==="mul")z[t]=[x[0]+y[0],x[1]+y[1]];else{ok(same(x,y),"homogeneous sum");z[t]=x}}
 ok(["X3","Y3","Z3"].every(t=>same(z[t],[2,2])),"bidegree");return [2,2];
}
function pointAudit(){
 const curves=[{p:7,a:1,b:6,q:11},{p:7,a:0,b:3,q:13},{p:11,a:2,b:4,q:17}];
 let gaugePairs=0,canonicalPairs=0;
 for(const c of curves){const pts=points(c);ok(pts.length===c.q,"group order");
  for(const P of pts)for(const Q of pts){
   const base=rcb(c,project(P,1,c.p),project(Q,1,c.p));ok(same(canon(base,c.p),affineAdd(c,P,Q)),"affine control");canonicalPairs++;
   for(let a=1;a<c.p;a++)for(let b=1;b<c.p;b++){
    const v=rcb(c,project(P,a,c.p),project(Q,b,c.p)),s=mod(a*a*b*b,c.p);
    ok(same(v,base.map(x=>mod(x*s,c.p))),"all gauge pairs");gaugePairs++;
   }
  }
 }
 const c=curves[2],P=[0,2],Q=[8,9];ok(points(c).some(x=>same(x,P))&&points(c).some(x=>same(x,Q)),"public points");
 const pub=[];for(let x of [P,Q])for(let j=0;j<5;j++){pub.push(x);x=affineAdd(c,x,x)}
 const raw=[[project(null,1,c.p)]],can=[[null]],reach=[[null]],collisions=[];
 for(let i=0;i<pub.length;i++){
  const rr=[],cc=[],g=new Map(),unique=[...new Map(raw[i].map(x=>[key(x),x])).values()];let maxFiber=0,pairs=0;
  for(const x of unique)for(let b=0;b<2;b++){
   const v=rcb(c,x,project(b?pub[i]:null,1,c.p)),k=key([b,v]);g.set(k,(g.get(k)||0)+1);
  }
  for(const n of g.values()){maxFiber=Math.max(maxFiber,n);pairs+=n*(n-1)/2}
  collisions.push({step:i+1,input_raw_states:unique.length,max_fiber:maxFiber,collided_pairs:pairs});
  for(let j=0;j<raw[i].length;j++)for(let b=0;b<2;b++){
   const a=affineAdd(c,can[i][j],b?pub[i]:null),v=rcb(c,raw[i][j],project(b?pub[i]:null,1,c.p));
   ok(same(canon(v,c.p),a),"path group law");rr.push(v);cc.push(a);
  }
  raw.push(rr);can.push(cc);reach.push([...new Map(cc.map(x=>[key(x),x])).values()]);
 }
 const rows=[];let suffixChecks=0;
 for(let i=0;i<=pub.length;i++){
  const V=2**(pub.length-i),U=raw[i].length,classes=new Map(),rev=new Map(),gauge=new Map(),byPoint=new Map();
  for(let u=0;u<U;u++){
   const P=can[i][u],s=scale(raw[i][u]),id=key([P,pow(s,V,c.p)]),sig=key(raw.at(-1).slice(u*V,(u+1)*V));
   // With each remaining step the old gauge exponent doubles.
   ok(!classes.has(id)||classes.get(id)===sig,"homogeneity residual");
   ok(!rev.has(sig)||rev.get(sig)===id,"homogeneity residual converse");
   classes.set(id,sig);rev.set(sig,id);suffixChecks+=V;
   gauge.set(s,(gauge.get(s)||0)+1);
   const k=key(P);if(!byPoint.has(k))byPoint.set(k,new Set());byPoint.get(k).add(s);
  }
  const raws=new Set(raw[i].map(key)).size,canN=reach[i].length,R=classes.size;
  const n2=sum([...gauge.values()].map(x=>x*x));
  // Stronger pointwise suffix check: each fixed suffix separates exactly these classes.
  for(let v=0;v<V;v++){
   const h=new Map(),j=new Map();
   for(let u=0;u<U;u++){
    const id=key([can[i][u],pow(scale(raw[i][u]),V,c.p)]),out=key(raw.at(-1)[u*V+v]);
    ok(!h.has(id)||h.get(id)===out,"pointwise suffix well defined");
    ok(!j.has(out)||j.get(out)===id,"pointwise suffix injective");h.set(id,out);j.set(out,id);
   }
  }
  rows.push({cut:i,prefixes:U,canonical_states:canN,raw_materialized_states:raws,raw_final_residual_states:R,canonical_bits:width(canN),raw_residual_bits:width(R),raw_materialized_bits:width(raws),max_gauges_per_point:Math.max(...[...byPoint.values()].map(x=>x.size)),gauge_histogram:[...gauge].sort((a,b)=>a[0]-b[0]),gauge_measurement_acceptance:str(F(n2,U*U))});
 }
 // Verify canonical residual signatures directly, independent of projective proof.
 for(let i=0;i<=10;i++){
  const V=2**(10-i),s=new Map(),t=new Map();
  for(let u=0;u<can[i].length;u++){
   const a=key(can[i][u]),b=key(can.at(-1).slice(u*V,(u+1)*V));
   ok(!s.has(a)||s.get(a)===b,"canonical residual");ok(!t.has(b)||t.get(b)===a,"canonical residual converse");s.set(a,b);t.set(b,a);
  }
 }
 return {c,pub,reach,can,receipt:{bidegree:degrees(),canonicalPairs,gaugePairs,full_paths:1024,suffixChecks,rows,collisions,canonical_idle_sum:sum(rows.slice(1).map(r=>r.canonical_bits)),raw_residual_idle_sum:sum(rows.slice(1).map(r=>r.raw_residual_bits)),raw_materialized_idle_sum:sum(rows.slice(1).map(r=>r.raw_materialized_bits))}};
}
// Native X/CX/CCX compiler, full permutation with clean AND-chain ancillas.
function mcx(c,t,s){
 if(!c.length)return [["X",t]];if(c.length===1)return [["CX",c[0],t]];if(c.length===2)return [["CCX",c[0],c[1],t]];
 const a=[["CCX",c[0],c[1],s[0]]];for(let j=2;j<c.length-1;j++)a.push(["CCX",s[j-2],c[j],s[j-1]]);
 return a.concat([["CCX",s[c.length-3],c.at(-1),t]],a.slice().reverse());
}
function perms(a){if(!a.length)return [[]];return a.flatMap((v,i)=>perms(a.filter((_,j)=>j!==i)).map(x=>[v,...x]))}
function transposition(a,b,w,ctrl,s){
 const bits=range(w).map(i=>i+1),diff=range(w).filter(i=>(a^b)&(1<<i));let best;
 for(const order of perms(diff)){
  let x=a,path=[];
  for(const t of order){const others=range(w).filter(i=>i!==t),neg=others.filter(i=>!(x&(1<<i))).map(i=>["X",bits[i]]),g=neg.concat(mcx([ctrl,...others.map(i=>bits[i])],bits[t],s),neg.slice().reverse());path.push(g);x^=1<<t}
  const g=path.concat(path.slice(0,-1).reverse()).flat();if(!best||g.length<best.length)best=g;
 }return best||[];
}
function permGates(P,w,ctrl,s){
 const seen=new Set();let g=[];
 for(let i=0;i<P.length;i++)if(!seen.has(i)){const cyc=[];let x=i;while(!seen.has(x)){seen.add(x);cyc.push(x);x=P[x]}ok(x===i,"cycle");
  let best=[];if(cyc.length>1){best=null;for(let j=0;j<cyc.length;j++){const a=cyc.slice(j).concat(cyc.slice(0,j)),h=a.slice(1).flatMap(x=>transposition(a[0],x,w,ctrl,s));if(!best||h.length<best.length)best=h}}
  g.push(...best);
 }return g;
}
function apply(g,x){
 for(const [op,a,b,c] of g){if(op==="X")x^=1<<a;else if(op==="CX"){if(x&(1<<a))x^=1<<b}else if(op==="CCX"){if((x&(1<<a))&&(x&(1<<b)))x^=1<<c}else throw Error(op)}return x;
}
function enc(P,p){return P===null?p:P[0]+16*(pow(P[1],(p-1)/2,p)===p-1?1:0)}
function native(a){
 const {c,pub,reach,can}=a;
 const encs=reach.map(ps=>{const s=ps.slice().sort((a,b)=>enc(a,c.p)-enc(b,c.p));return new Map(s.map((x,i)=>[key(x),s.length===17?enc(x,c.p):i]))});
 const rows=[],gateLists=[];let padded=0,valid=0;
 for(let i=0;i<10;i++){
  const w=width(reach[i+1].length),D=2**w,sc=Math.max(0,w-2),s=range(sc).map(k=>w+1+k),maps=[],gs=[];
  for(let b=0;b<2;b++){
   const P=Array(D).fill(-1),seen=new Set();
   for(const x of reach[i]){const old=encs[i].get(key(x)),y=affineAdd(c,x,b?pub[i]:null),v=encs[i+1].get(key(y));ok(P[old]===-1&&!seen.has(v),"partial reversible transition");P[old]=v;seen.add(v);valid++}
   const unused=range(D).filter(x=>!seen.has(x));for(let j=0;j<D;j++)if(P[j]<0)P[j]=unused.shift();
   const g=permGates(P,w,0,s);if(b===0&&g.length)gs.push(["X",0],...g,["X",0]);else gs.push(...g);maps.push(P);
  }
  for(let b=0;b<2;b++)for(let x=0;x<D;x++){ok(apply(gs,2*x+b)===2*maps[b][x]+b,"padded permutation and clean scratch");padded++}
  const counts={X:0,CX:0,CCX:0};for(const g of gs)counts[g[0]]++;
  rows.push({step:i+1,public_addend:pub[i],old_states:reach[i].length,new_states:reach[i+1].length,idle_width:w,allocated_endpoint_wires:1+w+sc,ticks:gs.length,counts,endpoint_volume:(1+w+sc)*gs.length});
  gateLists.push(gs);
 }
 // independently execute every bit history through the actual gate lists
 // and compare final canonical compressed coordinates.
 for(let u=0;u<1024;u++){
  const bits=range(10).map(j=>(u>>(9-j))&1);let x=0,pr=0;
  for(let i=0;i<10;i++){
   const b=bits[i],v=apply(gateLists[i],2*x+b);ok((v&1)===b,"returned input");x=v>>1;pr=2*pr+b;
   ok(x===encs[i+1].get(key(can[i+1][pr])),"full path");
  }ok(x===enc(can[10][u],c.p),"final compressed point");
 }
 return {gates:gateLists,receipt:{rows,padded_transition_checks:padded,valid_transition_checks:valid,full_paths:1024,full_path_steps:10240,peak:Math.max(...rows.map(x=>x.allocated_endpoint_wires)),endpoint_ticks:sum(rows.map(x=>x.ticks)),endpoint_volume:sum(rows.map(x=>x.endpoint_volume)),idle_sum:sum(rows.map(x=>x.idle_width)),final_encoding:"x+16*[chi(y)=-1], infinity=11"}};
}

// Exact order-17 phase early-delivery ceiling. Bound pi by Machin's
// identity and alternating arctan series; then enclose cos by alternating
// Taylor sums on [0,pi]. No floating eigensolver.
function neg(x){return F(-x[0],x[1])}
function cmp(x,y){const z=x[0]*y[1]-y[0]*x[1];return z<0n?-1:z>0n?1:0}
function atanInterval(k){
 let a=F(0),lo,hi;
 for(let j=0;j<=14;j++){const t=F(j%2?-1:1,BigInt(2*j+1)*BigInt(k)**BigInt(2*j+1));a=add(a,t);if(j===13)lo=a;if(j===14)hi=a}
 return [lo,hi];
}
function cosInterval(x){
 let t=F(1),a=F(1),lo,hi;
 for(let j=1;j<=14;j++){t=mul(t,mul(mul(x,x),F(-1,BigInt(2*j-1)*BigInt(2*j))));a=add(a,t);if(j===13)lo=a;if(j===14)hi=a}
 return [lo,hi];
}
function phaseCeiling(){
 const c={p:11,a:2,b:4},P=[0,2],q=17,g=[];let z=null;
 for(let i=0;i<q;i++){g.push(z===null||pow(z[1],5,11)===1?1:-1);z=affineAdd(c,z,P)}
 ok(z===null&&sum(g)===1,"phase group");
 const auto=range(q).map(k=>sum(range(q).map(j=>g[j]*g[(j+k)%q])));
 ok(same(auto.slice(0,9),[17,5,1,-3,-3,-3,1,-3,-3]),"phase autocorrelation");
 const a=atanInterval(5),b=atanInterval(239),pi=[add(mul(F(16),a[0]),mul(F(-4),b[1])),add(mul(F(16),a[1]),mul(F(-4),b[0]))];
 ok(cmp(pi[0],F(3))>0&&cmp(pi[1],F(22,7))<0,"pi bounds");
 const cos=range(9).map(k=>{
  const lo=mul(pi[0],F(2*k,q)),hi=mul(pi[1],F(2*k,q));
  ok(cmp(hi,pi[0])<=0,"cos monotonic range");
  return [cosInterval(hi)[0],cosInterval(lo)[1]];
 });
 const iv=[];
 for(let k=0;k<=8;k++){
  let lo=F(q),hi=F(q);
  for(let j=1;j<=8;j++){const r=k*j%q,s=Math.min(r,q-r),v=F(2*auto[j]);lo=add(lo,mul(v,cos[s][v[0]<0n?1:0]));hi=add(hi,mul(v,cos[s][v[0]<0n?0:1]))}
  iv.push([mul(lo,F(1,q*q)),mul(hi,F(1,q*q))]);
 }
 let best=0;for(let k=1;k<=8;k++)if(cmp(iv[k][0],iv[best][0])>0)best=k;
 ok(iv.every((x,k)=>k===best||cmp(iv[best][0],x[1])>0),"certified maximum frequency");
 const scale=10n**9n;
 const floor=x=>x[0]*scale/x[1],ceil=x=>(x[0]*scale+x[1]-1n)/x[1];
 const bounds=iv.map(x=>[Number(floor(x[0])),Number(ceil(x[1]))]);
 return {character:g,autocorrelation:auto,best_frequency:best,conjugate_frequency:q-best,spectral_intervals_scaled_1e9:bounds,maximum_interval_scaled_1e9:bounds[best],perfect_early_delivery:false,quantum_memory_independent_ceiling:true};
}

function run(){
 const e=exhaustive(),s=streamCases(),a=adaptive(),p=pointAudit(),n=native(p);
 return {receipt:{status:"PASS",exhaustive:e,stream:s,adaptive:a,field_square17:{histogram:[2,2,2,2,2,2,2,2,1],cap1:weighted([2,2,2,2,2,2,2,2,1],1).fidelity,cap8:weighted([2,2,2,2,2,2,2,2,1],8).fidelity,cap9:weighted([2,2,2,2,2,2,2,2,1],9).fidelity},point:p.receipt,native:n.receipt,phase_early_delivery:phaseCeiling(),qpu_seconds:0},gates:n.gates};
}
if(typeof module!=="undefined"&&require.main===module){const r=run();console.log(process.argv.includes("--gates")?JSON.stringify(r.gates):JSON.stringify(r.receipt,null,2))}
