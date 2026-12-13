"use strict";
// Paired-fiber and symplectic component tests. Exact integers, no dependencies.
const check=(x,m)=>{if(!x)throw Error(m)};
const pop=x=>{let p=0;for(;x;x&=x-1)p++;return p};
function basis(vs){
  const piv=new Map();
  for(let x of vs){while(x){const b=31-Math.clz32(x);if(piv.has(b))x^=piv.get(b);else{piv.set(b,x);break;}}}
  return [...piv.values()];
}
const sym=(a,b,n)=>{const mask=(1<<n)-1;return (pop((a&mask)&(b>>n))+pop((b&mask)&(a>>n)))&1;};
function hyper(vs,n){
  let left=basis(vs),pairs=[];
  while(true){
    let ij=null;
    outer:for(let i=0;i<left.length;i++)for(let j=i+1;j<left.length;j++)if(sym(left[i],left[j],n)){ij=[i,j];break outer;}
    if(!ij)break;
    const [i,j]=ij,u=left[i],v=left[j];pairs.push([u,v]);
    left=left.filter((_,k)=>k!==i&&k!==j).map(x=>x^(sym(x,v,n)?u:0)^(sym(x,u,n)?v:0));
  }
  check(2*pairs.length+left.length===basis(vs).length,"hyper dimension");
  const flat=pairs.flat().concat(left);
  for(let i=0;i<flat.length;i++)for(let j=0;j<flat.length;j++){
    const want=(i<2*pairs.length&&j===(i^1))?1:0;
    check(sym(flat[i],flat[j],n)===want,"hyper pairing");
  }
  check(basis(flat.concat(vs)).length===flat.length,"hyper span");
  return {pairs,radical:left};
}
function components(vs,n){
  const unseen=new Set(vs.map((_,i)=>i)),out=[];
  while(unseen.size){
    const todo=[[...unseen][0]],ids=[];unseen.delete(todo[0]);
    while(todo.length){
      const i=todo.pop();ids.push(i);
      for(const j of unseen)if(sym(vs[i],vs[j],n)){unseen.delete(j);todo.push(j);}
    }
    out.push({ids,...hyper(ids.map(i=>vs[i]),n)});
  }
  const rad=basis(out.flatMap(c=>c.radical)),pairs=out.flatMap(c=>c.pairs);
  check(pairs.length===hyper(vs,n).pairs.length,"component rank sum");
  check(2*pairs.length+rad.length===basis(vs).length,"shared radical dimension");
  for(let i=0;i<out.length;i++)for(let j=0;j<out.length;j++)if(i!==j){
    for(const k of out[i].ids)for(const p of out[j].pairs.flat())check(!sym(vs[k],p,n),"cross component active");
  }
  return {widths:out.map(c=>c.pairs.length),total:pairs.length,radical:rad.length};
}
function algebra(){
  const lag=new Map();
  for(let a=1;a<16;a++)for(let b=a+1;b<16;b++)if(!sym(a,b,2)){
    const key=[a,b,a^b].sort((x,y)=>x-y).join(",");lag.set(key,[a,b]);
  }
  check(lag.size===15,"Lagrangian count");
  let sets=0,planeTests=0;
  for(let mask=0;mask<32768;mask++){
    const ps=[];for(let i=1;i<16;i++)if(mask&(1<<(i-1)))ps.push(i);
    const w=basis(ps),k=hyper(w,2).pairs.length;
    let best=Infinity;
    for(const l of lag.values()){
      const proj=basis(w.concat(l)).length-2;
      best=Math.min(best,proj);planeTests++;
    }
    check(best===k,"minimum shift rank");
    components(ps,2);sets++;
  }
  const examples=[];
  for(const n of [2,4,8,12]){
    const X=i=>1<<i,Z=i=>1<<(n+i);
    const ps=[X(0),Z(0)];
    for(let i=1;i<n;i++)ps.push(X(i),Z(0)^X(i));
    check(basis(ps.map(p=>p&((1<<n)-1))).length===n,"extensive shift");
    const c=components(ps,n);
    check(c.total===1,"one active qubit");
    const local=[];for(let i=0;i<n;i++)local.push(X(i),Z(i));
    const globalX=(1<<n)-1;
    const before=components(local.concat(globalX),n),after=components(local,n);
    check(Math.max(...before.widths)===n&&Math.max(...after.widths)===1,"separator");
    examples.push({n,shift_rank:n,star_active_qubits:c.total,
      global_rotation_component_width:Math.max(...before.widths),
      after_one_exception:Math.max(...after.widths)});
  }
  return {pauli_sets:sets,lagrangian_projections:planeTests,examples};
}
const g=(a=0,b=0)=>[BigInt(a),BigInt(b)],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],
      mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],
      conj=a=>[a[0],-a[1]],abs2=a=>a[0]*a[0]+a[1]*a[1],
      eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const sum=xs=>xs.reduce(add,g()),dot=(a,b)=>sum(a.map((v,i)=>mul(conj(v),b[i]))),
      norm=a=>a.reduce((s,x)=>s+abs2(x),0n),phase=(v,p)=>v.map(x=>mul(p,x)),
      kron=(a,b)=>a.flatMap(x=>b.map(y=>mul(x,y))),same=(a,b)=>a.every((x,i)=>eq(x,b[i]));
const I=[[g(1),g()],[g(),g(1)]],X=[[g(),g(1)],[g(1),g()]],
      Z=[[g(1),g()],[g(),g(-1)]],Y=[[g(),g(0,-1)],[g(0,1),g()]],
      H=[[g(1),g(1)],[g(1),g(-1)]];
const phases=[g(1),g(-1),g(0,1),g(0,-1)];
const mv=(M,v)=>M.map(r=>sum(r.map((x,i)=>mul(x,v[i]))));
let seed=0x20345a19;
function rnd(n){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)%n;}
function perm(n){let a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a}
function randomGate(S){
  const h=[rnd(2),rnd(2)];
  return {perm:perm(S),scale:1n<<BigInt(h[0]+h[1]),data:Array.from({length:S},()=>{
    const mats=h.map(v=>{
      const B=v?H:[I,X,Y,Z][rnd(4)];
      const rows=[phases[rnd(4)],phases[rnd(4)]],cols=[phases[rnd(4)],phases[rnd(4)]];
      return B.map((row,i)=>row.map((x,j)=>mul(mul(rows[i],x),cols[j])));
    });
    return {mats,swap:rnd(2),p:phases[rnd(4)]};
  })};
}
function pauliGate(S,flip,signMask,active=[I,I]){
  return {perm:Array.from({length:S},(_,z)=>z^flip),scale:1n,
    data:Array.from({length:S},(_,z)=>({mats:active,swap:0,p:g(pop(z&signMask)&1?-1:1)}))};
}
function factGate(gate,z,v){
  const {mats,swap,p}=gate.data[z];
  let out=v.map((a,j)=>mv(mats[j],a));if(swap)out.reverse();
  out[0]=phase(out[0],p);return out;
}
// Independent dense application uses entrywise tensor coefficients.
function denseGate(gate,z,v){
  const {mats,swap,p}=gate.data[z];
  return Array.from({length:4},(_,i)=>{
    let a=i>>1,b=i&1;if(swap)[a,b]=[b,a];
    return mul(p,sum(v.map((x,j)=>mul(mul(mats[0][a][j>>1],mats[1][b][j&1]),x))));
  });
}
function fullGate(G,state){
  const out=[];for(let z=0;z<state.length;z++)out[G.perm[z]]=denseGate(G,z,state[z]);return out;
}
function path(Gs,z,v){
  let scale=1n;for(const G of Gs){v=factGate(G,z,v);z=G.perm[z];scale*=G.scale;}
  return {z,v,scale};
}
function combine(a,b,c){return a.map((v,z)=>v.map((x,i)=>add(x,mul(c,b[z][i]))));}
function inner(a,b){return sum(a.map((v,z)=>dot(v,b[z])));}
function checkFibers(){
  let fixtures=0,paths=0,pairedPaths=0,pairs=0,zeros=0,crossSector=0;
  for(let f=0;f<128;f++){
    const S=4+4*(f%2),A=randomGate(S),B=randomGate(S),C=randomGate(S);
    const E=[pauliGate(S,1,0),pauliGate(S,0,1)]; // H=(X+Z)/sqrt2
    const F=[pauliGate(S,0,0),pauliGate(S,2,0,[X,Z])]; // (I+iP)/sqrt2
    const O=pauliGate(S,1+(f%2)*2,0,[Y,Z]); // Hermitian, flips sectors
    const factors=Array.from({length:S},(_,z)=>{
      const v=Array.from({length:2},()=>Array.from({length:2},()=>g(rnd(5)-2,rnd(5)-2)));
      if((f+z)%5===0)v[0]=[g(),g()];return v;
    });
    const initial=factors.map(v=>kron(...v)),weights=initial.map(norm);
    check(weights.some(x=>x>0n),"zero input");
    const words=[],dense=[],routes=[],cs=[];
    for(let e=0;e<2;e++)for(let t=0;t<2;t++){
      const w=[A,E[e],B,F[t],C];words.push(w);cs.push(t?g(0,1):g(1));
      const d=w.reduce((v,G)=>fullGate(G,v),initial);dense.push(d);
      const r=factors.map((v,z)=>path(w,z,v));routes.push(r);
      for(let z=0;z<S;z++){
        check(same(kron(...r[z].v),d[r[z].z]),"factor versus dense");
        check(norm(d[r[z].z])===weights[z]*r[z].scale,"norm propagation");
      }paths++;
    }
    const scale=A.scale*B.scale*C.scale;
    // Direct coherent execution, with common denominator (sqrt(2)^h) omitted.
    let direct=fullGate(A,initial);
    direct=combine(fullGate(E[0],direct),fullGate(E[1],direct),g(1));
    direct=fullGate(B,direct);
    direct=combine(fullGate(F[0],direct),fullGate(F[1],direct),g(0,1));
    direct=fullGate(C,direct);
    check(direct.reduce((s,v)=>s+norm(v),0n)===4n*scale*weights.reduce((s,x)=>s+x,0n),"direct norm");
    let total=g();
    for(let u=0;u<4;u++)for(let v=0;v<4;v++){
      let sumPair=g();
      for(let z=0;z<S;z++){
        const r=routes[u][z],target=O.perm[r.z],w=routes[v].findIndex(x=>x.z===target);
        check(w>=0,"paired inverse");
        const s=routes[v][w],ov=factGate(O,r.z,r.v);
        const a=mul(dot(s.v[0],ov[0]),dot(s.v[1],ov[1]));
        const b=dot(dense[v][target],denseGate(O,r.z,dense[u][r.z]));
        check(eq(a,b),"factor overlap");
        check(abs2(a)<=scale*scale*weights[z]*weights[w],"Cauchy");
        const m=weights[z]+weights[w];
        check(4n*abs2(a)<=scale*scale*m*m,"bounded mixture estimator");
        if(m===0n){check(eq(a,g()),"zero mixture");zeros++;}
        if(z!==w)crossSector++;
        sumPair=add(sumPair,a);pairs++;
      }
      check(eq(sumPair,inner(dense[v],fullGate(O,dense[u]))),"paired sum");
      total=add(total,mul(mul(conj(cs[v]),cs[u]),sumPair));pairedPaths++;
    }
    check(eq(total,inner(direct,fullGate(O,direct)))&&total[1]===0n,"coherent path phases");
    fixtures++;
  }
  return {fixtures,paths,paired_paths:pairedPaths,fiber_pairs:pairs,zero_weight_pairs:zeros,cross_sector_pairs:crossSector};
}

function arithmetic(){
  let shiftMasks=0,phaseMasks=0,transportCases=0,oddMasks=0;
  const binary=[],odd=[];
  for(let m=1;m<=5;m++){
    const N=1<<m,mask=N-1,top=N>>1;
    let shifts=[],chars=[];
    for(let a=0;a<N;a++)for(let b=0;b<N;b++){
      const c=(a+b)&mask;
      let ok=true;
      for(let x=0;x<N&&ok;x++)for(let y=0;y<N;y++){
        if((((x^a)+(y^b))&mask)!==(((x+y)&mask)^c)){ok=false;break;}
      }
      const want=(a&(top-1))===0&&(b&(top-1))===0;
      check(ok===want,"binary addition shift classification");shiftMasks++;
      if(ok)shifts.push([a,b,c]);
    }
    for(let l=0;l<N;l++){
      let ok=true;for(let x=0;x<N&&ok;x++)for(let y=0;y<N;y++){
        if((pop(l&((x+y)&mask))&1)!==((pop(l&x)+pop(l&y))&1)){ok=false;break;}
      }
      check(ok===(l<2),"binary addition character");phaseMasks++;
      if(ok)chars.push(l);
    }
    for(const [a,b,c] of shifts)for(let l=0;l<N;l++)for(const r of chars){
      for(let x=0;x<N;x++)for(let y=0;y<N;y++){
        const j=(x+y)&mask;
        check((((x^a)+(y^b))&mask)===(j^c),"output shift");
        check(((pop(l&x)+pop(r&y))&1)===((pop((l^r)&x)+pop(r&j))&1),"output phase");transportCases++;
      }
    }
    const ps=[top,top<<m]; // X on most significant bit of each port
    const n=2*m;
    for(let j=0;j<m;j++)ps.push(1<<(n+j));
    ps.push(1<<(n+m));
    const W=hyper(ps,n);
    check(basis(ps).length===m+3&&W.pairs.length===(m===1?2:1),"transport algebra");
    const nmask=(1<<n)-1;
    function transport(p){
      const x=p&nmask,z=p>>n,a=x&mask,b=x>>m,l=z&mask,r=z>>m;
      if((a&(top-1))||(b&(top-1))||(r&~1))return null;
      return a|(((a+b)&mask)<<m)|(((l^r)|(r<<m))<<n);
    }
    const all=Array.from({length:1<<ps.length},(_,s)=>ps.reduce((a,v,i)=>a^((s>>i)&1?v:0),0));
    let chain=[];
    for(let rounds=1;rounds<=4;rounds++){
      const live=all.filter(p=>{
        for(let j=0;j<rounds;j++){
          p=transport(p);if(p===null)return false;
          if(j+1<rounds)p=((p&nmask)<<n)|(p>>n);
        }
        return true;
      });
      const H=hyper(live,n),dimension=basis(live).length,charges=dimension-H.pairs.length;
      check(live.length===2**dimension,"chain closed space");
      check(charges===(m===1?2:[m+2,1,1,0][rounds-1]),"chain transport width");
      chain.push({additions:rounds,dimension,max_commuting_charges:charges});
    }
    binary.push({m,chain,shift_pairs:shifts.length,phase_mask_pairs:N*chars.length,
      pauli_dimension:basis(ps).length,symplectic_rank:2*W.pairs.length,
      max_commuting_charges:basis(ps).length-W.pairs.length});
  }
  for(const q of [3,5,7,9,11,13,17,29,31]){
    const m=Math.ceil(Math.log2(q)),N=1<<m;
    let shifts=0,chars=0;
    for(let a=0;a<N;a++){
      const ok=Array.from({length:q},(_,x)=>(x^a)<q).every(Boolean);
      check(ok===(a===0),"odd code shift");shifts+=Number(ok);oddMasks++;
    }
    for(let l=0;l<N;l++){
      let ok=true;for(let x=0;x<q&&ok;x++)for(let y=0;y<q;y++){
        if((pop(l&((x+y)%q))&1)!==((pop(l&x)+pop(l&y))&1)){ok=false;break;}
      }
      check(ok===(l===0),"odd addition character");chars+=Number(ok);oddMasks++;
    }
    odd.push({q,m,code_preserving_shifts:shifts,group_characters:chars,max_commuting_charges:m});
  }
  return {binary,odd,shift_masks:shiftMasks,phase_masks:phaseMasks,transport_basis_cases:transportCases,odd_mask_checks:oddMasks};
}
function run(){return {status:"EXACT_CPU_CHECKS",parent:"8a1096c9c5617e4db402aa8d70b1343df8faf6a9",symplectic:algebra(),paired_fibers:checkFibers(),arithmetic_transport:arithmetic(),qpu_seconds:0,native_compilations:0};}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
