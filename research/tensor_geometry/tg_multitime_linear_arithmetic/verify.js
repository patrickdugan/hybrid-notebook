"use strict";
// TGB-MT16. Exact finite arithmetic certificates, no external packages.
const ok=(x,m)=>{if(!x)throw Error(m)};
const mod=(x,q)=>(x%q+q)%q, sum=x=>x.reduce((a,b)=>a+b,0);
const key=x=>x.join(","), pow=(q,n)=>q**n;
function labels(q,n){let x=[[]];for(let j=0;j<n;j++)x=x.flatMap(a=>Array.from({length:q},(_,i)=>[...a,i]));return x}
function rank(A,q){
  A=A.map(r=>r.slice());let r=0,n=A[0]?.length??0;
  for(let j=0;j<n&&r<A.length;j++){
    const k=A.findIndex((x,i)=>i>=r&&mod(x[j],q)!==0);if(k<0)continue;
    [A[r],A[k]]=[A[k],A[r]];
    let inv=1;while(mod(inv*A[r][j],q)!==1)inv++;
    A[r]=A[r].map(v=>mod(v*inv,q));
    for(let i=0;i<A.length;i++)if(i!==r){const c=A[i][j];A[i]=A[i].map((v,k)=>mod(v-c*A[r][k],q))}
    r++;
  }return r;
}
const sub=(M,rows,cols)=>rows.map(i=>cols.map(j=>M[i][j]));
const range=n=>Array.from({length:n},(_,i)=>i);
const dot=(a,b,q)=>mod(sum(a.map((v,i)=>v*b[i])),q);
const mv=(M,x,q)=>M.map(r=>dot(r,x,q));
const columns=M=>range(M[0]?.length??0).map(j=>M.map(r=>r[j]));
const transpose=(cols,n)=>range(n).map(i=>cols.map(c=>c[i]));
const vadd=(a,b,q)=>a.map((v,i)=>mod(v+b[i],q));
const vsub=(a,b,q)=>a.map((v,i)=>mod(v-b[i],q));
const zeros=n=>Array(n).fill(0);
function blocks(M,p,o,q){
 const n=M[0].length,m=M.length,U=range(p),V=range(n).slice(p),L=range(o),R=range(m).slice(o);
 const A=sub(M,L,U),B=sub(M,L,V),C=sub(M,R,U),D=sub(M,R,V);
 const r=rank(C,q),s=rank(B,q),dr=rank(D,q),cr=rank(C.map((x,i)=>x.concat(D[i])),q);
 return {A,B,C,D,r,s,dr,t:r+dr-cr,causal:s===0&&dr===n-p&&r+dr===cr};
}
// Independent coefficient-matrix support check of the full Choi tensor.
// Its nonzero row groups are orthogonal uniform rectangles.
function flatCheck(M,p,o,q,X){
 const rows=new Map();for(const x of X){const y=mv(M,x,q),l=key(x.slice(0,p).concat(y.slice(0,o))),r=key(x.slice(p).concat(y.slice(o)));
   if(!rows.has(l))rows.set(l,new Set());rows.get(l).add(r)}
 const groups=new Map();for(const s of rows.values()){const k=[...s].sort().join(";");groups.set(k,(groups.get(k)??0)+1)}
 const seen=new Set(),z=blocks(M,p,o,q),R=pow(q,z.r+z.s);
 for(const [s,c] of groups){const a=s.split(";");ok(a.length*c*R===X.length,"flat singular weight");
  for(const v of a){ok(!seen.has(v),"nonorthogonal row groups");seen.add(v)}}
 ok(groups.size===R,"Choi rank");
 return R;
}
// Check no future-to-past signalling by exhaustive matrix units,
// without using the ranks or the intersection criterion.
function causalCheck(M,p,o,q,X){
 const table=X.map(x=>({u:x.slice(0,p),v:x.slice(p),y:mv(M,x,q)}));
 const M0=new Map(table.filter(x=>x.v.every(v=>v===0)).map(x=>[key(x.u),x.y]));
 let causal=true;for(const x of table)for(const z of table){
  const eqv=key(x.v)===key(z.v),sameFuture=key(x.y.slice(o))===key(z.y.slice(o));
  const actual=sameFuture?key(x.y.slice(0,o))+";"+key(z.y.slice(0,o)):"-";
  const a=M0.get(key(x.u)),b=M0.get(key(z.u));
  const expected=eqv&&key(a.slice(o))===key(b.slice(o))?key(a.slice(0,o))+";"+key(b.slice(0,o)):"-";
  if(actual!==expected)causal=false;
 }
 return causal;
}
// B=0 exact single-gap theorem. Independent support-projector grouping,
// then complete translated-subset instruments with injection checks.
function twoWindow(M,p,o,q,X){
 const z=blocks(M,p,o,q);ok(z.s===0&&z.dr===M[0].length-p,"triangular");
 const {A,C,D,r,t}=z,us=labels(q,p),vs=labels(q,M[0].length-p),smap=new Map();
 for(const u of us){const s=mv(C,u,q);smap.set(key(s),s)}
 const groups=new Map(),zc=new Map();
 for(const x of X){
  const u=x.slice(0,p),v=x.slice(p),s=key(mv(C,u,q)),f=key(mv(M,x,q).slice(o)),vk=key(v);
  if(!groups.has(f))groups.set(f,new Map());
  const g=groups.get(f);if(!g.has(vk))g.set(vk,{s,n:0});const h=g.get(vk);ok(h.s===s,"projector block");h.n++;
  if(!zc.has(s))zc.set(s,new Set());zc.get(s).add(f)
 }
 for(const g of groups.values()){
   ok(g.size===pow(q,t),"trace projector groups");
   ok(new Set([...g.values()].map(v=>v.s)).size===g.size,"distinct marginal fibers");
   for(const v of g.values())ok(v.n===pow(q,p-r),"normalized fiber");
 }
 for(const s of smap.keys())ok(zc.get(s).size===vs.length,"number of projector slices");
 // Complement of im C intersect im D in im C.
 const basis=columns(D),extra=[];let dr=z.dr;
 for(const v of columns(C)){const B=transpose(basis.concat(extra,[v]),C.length);if(rank(B,q)>dr+extra.length)extra.push(v)}
 ok(extra.length===r-t,"complement dimension");
 const coord=labels(q,extra.length),cc=coord.map(x=>mv(transpose(extra,C.length),x,q));
 const data=us.map(u=>{
   const s=mv(C,u,q),j=cc.findIndex(c=>rank(transpose(basis.concat([vsub(s,c,q)]),C.length),q)===dr);
   ok(j>=0,"decomposition");return {u,j,s1:key(vsub(s,cc[j],q)),s}
 });
 const s1s=[...new Set(data.map(x=>x.s1))];ok(s1s.length===pow(q,t),"measured dimension");
 let caps=0,branches=0;
 for(let k=1;k<=coord.length;k++){
  for(const a of data){let count=0;for(let h=0;h<coord.length;h++)if(mod(a.j-h,coord.length)<k)count++;ok(count===k,"Kraus completeness")}
  for(const s1 of s1s)for(let h=0;h<coord.length;h++){
    const S=data.filter(a=>a.s1===s1&&mod(a.j-h,coord.length)<k);
    ok(S.length===k*pow(q,p-r),"branch support");
    const seen=new Set();for(const a of S){const l=key(mv(A,a.u,q).concat([mod(a.j-h,coord.length)]));ok(!seen.has(l),"early injection");seen.add(l)}
    const late=new Set();for(const a of S)for(const v of vs)late.add(key(vadd(a.s,mv(D,v,q),q)));
    ok(late.size===k*vs.length,"late injection");branches++;
  }caps++;
 }
 return {caps,branches,ceilingDen:pow(q,t)};
}
function rng(seed){let x=seed>>>0;return n=>{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x%n}}
function solve(A,b,q){
 const n=A[0]?.length??0;A=A.map((r,i)=>r.concat([b[i]]));let i=0,piv=[];
 for(let j=0;j<n&&i<A.length;j++){
  const k=A.findIndex((r,k)=>k>=i&&r[j]!==0);if(k<0)continue;
  [A[i],A[k]]=[A[k],A[i]];let v=1;while(mod(v*A[i][j],q)!==1)v++;
  A[i]=A[i].map(x=>mod(x*v,q));
  for(let k=0;k<A.length;k++)if(k!==i){const c=A[k][j];A[k]=A[k].map((x,l)=>mod(x-c*A[i][l],q))}
  piv.push(j);i++;
 }
 for(let k=i;k<A.length;k++)if(A[k][n]!==0)return null;
 const x=zeros(n);piv.forEach((j,k)=>x[j]=A[k][n]);return x;
}
// Construct the exact state-space transition and causal phase-recovery
// functionals for arbitrary generated streaming linear isometries.
function streamCheck(M,arr,dep,q){
 const n=arr.length,m=dep.length,ts=[...new Set(arr.concat(dep))].sort((a,b)=>a-b),X=labels(q,n);
 const state=(x,t)=>dep.map((v,k)=>v>t?dot(M[k],x.map((u,i)=>arr[i]<=t?u:0),q):null).filter(v=>v!==null);
 const r=[],rec=[];let trans=0,cov=0;
 for(const t of ts){
   const P=range(n).filter(i=>arr[i]<=t),F=range(m).filter(i=>dep[i]>t),s=rank(sub(M,F,P),q);
   // Rank of actual possible past contribution vectors.
   ok(new Set(X.map(x=>key(state(x,t)))).size===pow(q,s),"state-space size");r.push(s);
   const A=range(n).filter(i=>arr[i]===t),O=range(m).filter(i=>dep[i]===t),before=t-1;
   const pairs=new Map(),inv=new Map();
   for(const x of X){
     const k=key(state(x,before).concat(A.map(i=>x[i]))),v=key(O.map(i=>dot(M[i],x,q)).concat(state(x,t)));
     ok(!pairs.has(k)||pairs.get(k)===v,"causal transition");
     ok(!inv.has(v)||inv.get(v)===k,"transition isometry");pairs.set(k,v);inv.set(v,k)
   }trans+=pairs.size;
 }
 for(let i=0;i<n;i++){
   const O=range(m).filter(k=>dep[k]>=arr[i]),A=range(n).map(j=>O.map(k=>M[k][j])),e=zeros(n);e[i]=1;
   const v=solve(A,e,q);ok(v&&A.every((a,j)=>dot(a,v,q)===e[j]),"causal phase recovery");
   const w=zeros(m);O.forEach((j,k)=>w[j]=v[k]);rec.push(w);
   ok(M.every((row,j)=>dep[j]>=arr[i]||row[i]===0),"causal shift");
 }
 // Exact Weyl phase covariance for all x and random modular shifts/phases.
 const random=rng(20261214+n+m);
 for(let k=0;k<20;k++){
  const a=range(n).map(()=>random(q)),b=range(n).map(()=>random(q)),shift=mv(M,a,q),phase=mv(transpose(rec,m),b,q);
  for(const x of X){ok(key(mv(M,vadd(x,a,q),q))===key(vadd(mv(M,x,q),shift,q)),"shift");
   ok(dot(b,x,q)===dot(phase,mv(M,x,q),q),"phase");cov++}
 }
 return {trans,cov,r};
}
function gcd(a,b){while(b){[a,b]=[b,a%b]}return a<0n?-a:a}
function frac(a,b=1n){a=BigInt(a);b=BigInt(b);const g=gcd(a,b);return [a/g,b/g]}
const str=([a,b])=>b===1n?String(a):a+"/"+b;
function width(n){let b=0;for(let k=1n;k<BigInt(n);k*=2n)b++;return b}
function exactProfile(q,rs,bs){
 const r=rs.at(-1),D=pow(q,r);
 return Math.min(D,...rs.map((z,i)=>Math.min(pow(q,z),2**bs[i])*pow(q,r-z)));
}
function hull(q,rs,caps){
 const D=pow(q,rs.at(-1)),Mmax=exactProfile(q,rs,caps),set=new Set([1,Mmax]);
 for(let i=0;i<rs.length;i++)for(let b=0;b<=caps[i];b++)set.add(Math.min(Mmax,pow(q,rs.at(-1)-rs[i])*Math.min(pow(q,rs[i]),2**b)));
 const pts=[...set].sort((a,b)=>a-b).map(M=>({M,c:sum(rs.map(z=>width(Math.ceil(M/pow(q,rs.at(-1)-z))))) }));
 const h=[];for(const x of pts){
   while(h.length&&h.at(-1).c>=x.c)h.pop();
   while(h.length>=2){const a=h.at(-2),b=h.at(-1);if((b.c-a.c)*(x.M-b.M)<(x.c-b.c)*(b.M-a.M))break;h.pop()}h.push(x)
 }
 return {D,Mmax,pts,h};
}
function at(h,n,d){let M=BigInt(h.D)*BigInt(n),den=BigInt(d);
 if(M<=BigInt(h.h[0].M)*den)return "0";
 for(let i=1;i<h.h.length;i++){const a=h.h[i-1],b=h.h[i];if(M<=BigInt(b.M)*den){const w=den*BigInt(b.M-a.M);return str(frac(BigInt(a.c)*w+(M-den*BigInt(a.M))*BigInt(b.c-a.c),w))}}
 return "INFEASIBLE";
}
function checksums(q,S,bs){
 const n=S[0].length,rs=range(n).map(i=>rank(S.map(x=>x.slice(0,i+1)),q)),r=rs.at(-1),basis=[];
 for(const v of columns(S))if(rank(transpose(basis.concat([v]),S.length),q)>basis.length)basis.push(v);
 const co=columns(S).map(v=>solve(transpose(basis,S.length),v,q));ok(co.every(x=>x!==null),"column coordinates");
 const D=pow(q,r),M=exactProfile(q,rs,bs),Z=labels(q,r).slice(0,M);
 let prefixes=0;
 for(let i=0;i<n;i++){
   const sig=new Set(Z.map(z=>key(co.slice(0,i+1).map(c=>dot(c,z,q)))));
   const k=Math.ceil(M/pow(q,r-rs[i]));
   ok(sig.size===k&&k<=2**bs[i],"prefix restricted support");prefixes+=sig.size;
 }
 // Uniform selected frequency states, prepared with coherent prefix
 // completion-count ratios; check every leaf's rational telescope.
 for(const z of Z){
   let a=1n,b=1n,prev=M;
   for(let k=1;k<=r;k++){
     const p=key(z.slice(0,k)),cnt=Z.filter(w=>key(w.slice(0,k))===p).length;
     a*=BigInt(cnt);b*=BigInt(prev);prev=cnt;
   }ok(a*BigInt(M)===b,"prefix telescope");
 }
 const h=hull(q,rs,bs),map=new Map();
 function rec(x){if(x.length===n){const M=exactProfile(q,rs,x),c=sum(x);map.set(M,Math.min(map.get(M)??Infinity,c));return}
  for(let b=0;b<=bs[x.length];b++)rec(x.concat([b]))}
 rec([]);
 for(const p of h.pts){
   const c=Math.min(...[...map].filter(([m])=>m>=p.M).map(z=>z[1]));ok(c===p.c,"breakpoint minimum");
 }
 return {rs,M,prefixes,leaves:M,profiles:[...map].length};
}
// Clean reversible arithmetic, source clock X/CX/CCX/Z one tick.
// Multi-controlled X uses clean AND-chain scratch.
function mcx(ctrl,target,scratch){
 if(ctrl.length===0)return [["X",target]];
 if(ctrl.length===1)return [["CX",ctrl[0],target]];
 if(ctrl.length===2)return [["CCX",...ctrl,target]];
 const a=[["CCX",ctrl[0],ctrl[1],scratch[0]]];
 for(let j=2;j<ctrl.length-1;j++)a.push(["CCX",scratch[j-2],ctrl[j],scratch[j-1]]);
 return a.concat([["CCX",scratch[ctrl.length-3],ctrl.at(-1),target]],a.slice().reverse());
}
function adj(a,b,bits,control,scratch){
 const diff=a^b;ok(diff&&!(diff&(diff-1)),"Gray edge");
 const j=Math.log2(diff),rest=range(bits.length).filter(i=>i!==j),neg=rest.filter(i=>!(a&(1<<i))).map(i=>["X",bits[i]]);
 return neg.concat(mcx([control,...rest.map(i=>bits[i])],bits[j],scratch),neg.slice().reverse());
}
function perms(a){if(!a.length)return [[]];return a.flatMap((x,i)=>perms(a.filter((_,j)=>j!==i)).map(p=>[x,...p]))}
function swap(a,b,bits,control,scratch){
 const d=range(bits.length).filter(i=>(a^b)&(1<<i));let best=null;
 for(const p of perms(d)){
   const path=[];let x=a;
   for(const i of p){const y=x^(1<<i);path.push(adj(x,y,bits,control,scratch));x=y}
   const g=path.concat(path.slice(0,-1).reverse()).flat();if(!best||g.length<best.length)best=g;
 }return best;
}
function shift(q,k,bits,control,scratch){
 if(!k)return [];let best=null; // q prime, one cycle on valid labels.
 for(let a=0;a<q;a++){
   const g=[];for(let j=1;j<q;j++)g.push(...swap(a,mod(a+j*k,q),bits,control,scratch));
   if(!best||g.length<best.length)best=g;
 }return best;
}
function weighted(q,w,bits,input,scratch){
 return input.flatMap((x,j)=>shift(q,mod(w*2**j,q),bits,x,scratch));
}
function phaseMarks(q,g,bits,flag,scratch){
 let out=[];for(let z=0;z<q;z++)if(g[z]===-1){
  const neg=range(bits.length).filter(i=>!(z&(1<<i))).map(i=>["X",bits[i]]),a=mcx(bits,flag,scratch);
  out.push(...neg,...a,["Z",flag],...a.slice().reverse(),...neg.slice().reverse());
 }return out;
}
function replay(g,assign,wires){
 const N=assign.length,full=(1n<<BigInt(N))-1n,st=zeros(wires).map(()=>0n);
 for(let i=0;i<N;i++)for(let j=0;j<wires;j++)if(assign[i]&(1<<j))st[j]|=1n<<BigInt(i);
 let phase=0n;
 for(const [op,a,b,c] of g){
  if(op==="X")st[a]^=full;else if(op==="CX")st[b]^=st[a];else if(op==="CCX")st[c]^=st[a]&st[b];else if(op==="Z")phase^=st[a];else throw Error(op);
 }
 return assign.map((_,i)=>({x:sum(st.map((v,j)=>Number(v>>BigInt(i)&1n)*2**j)),phase:Number(phase>>BigInt(i)&1n)}));
}
function hist(g){const o={X:0,CX:0,CCX:0,Z:0};for(const x of g)o[x[0]]++;return o}
function ecAdd(P,Q){
 const q=11;if(!P)return Q;if(!Q)return P;
 const [x,y]=P,[u,v]=Q;if(x===u&&mod(y+v,q)===0)return null;
 const a=x===u?mod(3*x*x+2,q):mod(v-y,q),b=x===u?mod(2*y,q):mod(u-x,q);
 let inv=1;while(mod(inv*b,q)!==1)inv++;
 const m=mod(a*inv,q),r=mod(m*m-x-u,q);return [r,mod(m*(x-r)-y,q)];
}
function ecMul(P,k){let x=null;for(let i=0;i<k;i++)x=ecAdd(x,P);return x}
function arithmetic(){
 const q=17,P=[0,2],Q=[8,9],QR=new Set(range(10).map(i=>mod((i+1)**2,11))),character=x=>!x||QR.has(x[1])?1:-1;
 ok(key(ecMul(P,3))===key(Q)&&ecMul(P,17)===null,"source group");
 const g=range(q).map(i=>character(ecMul(P,i))),auto=range(q).map(j=>sum(range(q).map(i=>g[i]*g[(i+j)%q])));
 ok(auto.slice(0,9).join(",")==="17,5,1,-3,-3,-3,1,-3,-3","source autocorrelation");
 // Layout streaming b on 0..4, accumulator on 5..9, scratch on 10..12.
 const ib=range(5),acc=range(5).map(i=>i+5),scr=[10,11,12];
 const first=range(5).map(i=>["CX",ib[i],acc[i]]),firstOut=replay(first,range(32),13);
 for(let a=0;a<32;a++)ok(firstOut[a].x===a+32*a&&firstOut[a].phase===0,"first event copy");
 const gates=weighted(q,3,acc,ib,scr);
 const pairs=labels(32,2).map(([a,b])=>b+32*a),res=replay(gates,pairs,13);
 for(let i=0;i<pairs.length;i++){
   const a=pairs[i]>>5,b=pairs[i]&31,y=a<q?mod(a+3*b,q):a;
   ok(res[i].x===b+32*y&&res[i].phase===0,"stream addition and clean scratch")
 }
 // Original known-relation control: retain both five-bit scalar inputs,
 // compute quotient into a separate register, mark phase, uncompute.
 const aa=range(5),bb=range(5).map(i=>i+5),ss=range(5).map(i=>i+10),wk=[15,16,17],flag=18;
 const w1=weighted(q,1,ss,aa,wk),w3=weighted(q,3,ss,bb,wk),calc=w1.concat(w3),mark=phaseMarks(q,g,ss,flag,wk),oracle=calc.concat(mark,calc.slice().reverse());
 const assignments=range(1024),out=replay(oracle,assignments,19);
 for(let i=0;i<1024;i++){const a=i&31,b=i>>5,t=character(ecAdd(ecMul(P,a),ecMul(Q,b)));
  ok(out[i].x===i&&out[i].phase===Number(t===-1),"full padded phase and cleanup")}
 return {g,autocorrelation_numerators:auto,stream:{first_event_CX:5,first_event_padded_checks:32,full_valid_stream_checks:289,second_event_ticks:gates.length,counts:hist(gates),all_padded_pair_checks:1024,valid_pairs:289,peak_wires:13,idle_width:5,endpoint_volume:50+13*gates.length,first_event_gates:first,gate_list:gates},known_relation_phase:{peak_wires:19,compute_ticks:calc.length,phase_ticks:mark.length,total_ticks:oracle.length,counts:hist(oracle),padded_checks:1024,valid_checks:289,gate_list:oracle}};
}
function run(){
 let matrices=0,cuts=0,causal=0,noncausal=0,triangular=0,triBad=0,capTests=0,branchTests=0,flatRanks=0;
 for(const [q,n,m] of [[2,2,2],[2,2,3],[3,2,3],[2,3,3]]){
  const X=labels(q,n);
  for(const entries of labels(q,n*m)){
    const M=range(m).map(i=>entries.slice(i*n,(i+1)*n));if(rank(M,q)!==n)continue;matrices++;
    for(let p=1;p<n;p++)for(let o=1;o<m;o++){
      const b=blocks(M,p,o,q);flatCheck(M,p,o,q,X);flatRanks++;
      ok(causalCheck(M,p,o,q,X)===b.causal,"causal iff");cuts++;
      if(b.causal)causal++;else noncausal++;
      if(b.s===0){triangular++;if(!b.causal)triBad++;const x=twoWindow(M,p,o,q,X);capTests+=x.caps;branchTests+=x.branches}
    }
  }
 }
 const random=rng(20261214);let streamCases=0,transitionChecks=0,covarianceChecks=0,checksumCases=0,prefixChecks=0,leafChecks=0,profileValues=0;
 for(let k=0;k<100;k++){
   const q=2+random(2),n=2+random(3),arr=range(n),M=range(n).map(i=>range(n).map(j=>Number(i===j))),dep=arr.slice();
   for(let j=0;j<1+random(4);j++){const t=random(n+1);dep.push(t);M.push(range(n).map(i=>i<=t?random(q):0))}
   const a=streamCheck(M,arr,dep,q);streamCases++;transitionChecks+=a.trans;covarianceChecks+=a.cov;
   const S=range(1+random(3)).map(()=>range(n).map(()=>random(q))),rs=range(n).map(i=>rank(S.map(x=>x.slice(0,i+1)),q));
   const bs=rs.map(r=>random(width(pow(q,r))+1)),z=checksums(q,S,bs);checksumCases++;prefixChecks+=z.prefixes;leafChecks+=z.leaves;profileValues+=z.profiles;
 }
 const scalar=hull(17,[1,1],[5,5]),vector=hull(17,[1,1,2,2,3,3],[5,5,9,9,13,13]);
 ok(at(scalar,999,1000)==="4983/500","scalar mean");
 const ex17=[[[1,0],[1,1]],[[1,0],[0,1],[1,3]]].map(M=>{const X=labels(17,2),b=blocks(M,1,1,17);ok(causalCheck(M,1,1,17,X)===b.causal,"order17 causality");const R=flatCheck(M,1,1,17,X);const a=twoWindow(M,1,1,17,X);return {M,rank:R,causal:b.causal,overlap_dimension:b.t,causality_ceiling:str(frac(1,a.ceilingDen)),tests:a}});
 const a=arithmetic(),gates={stream_first:a.stream.first_event_gates,stream_second:a.stream.gate_list,known_relation_phase:a.known_relation_phase.gate_list};delete a.stream.first_event_gates;delete a.stream.gate_list;delete a.known_relation_phase.gate_list;
 return {receipt:{status:"PASS",exhaustive:{full_rank_matrices:matrices,cuts,flatRanks,causal,noncausal,triangular,noncausal_triangular:triBad,capTests,branchTests},stream:{cases:streamCases,transitionChecks,covarianceChecks},checksum:{cases:checksumCases,prefixChecks,leafChecks,distinct_profile_values:profileValues},two_window_examples17:ex17,scalar17:{...scalar,mean_at_999_1000:at(scalar,999,1000)},vector17:{ranks:[1,1,2,2,3,3],fixed_caps:[4,5,8,9,12,13],fixed_cap_acceptance:str(frac(exactProfile(17,[1,1,2,2,3,3],[4,5,8,9,12,13]),4913)),full_hull:vector.h,mean_at_999_1000:at(vector,999,1000)},arithmetic:a,qpu_seconds:0},gates};
}
if(typeof module!=="undefined"&&require.main===module){const r=run();console.log(process.argv.includes("--gates")?JSON.stringify(r.gates):JSON.stringify(r.receipt,null,2))}
