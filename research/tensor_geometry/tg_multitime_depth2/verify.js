"use strict";
// TGB-MT05: finite exact depth-two temporal Bell compression.
// Node >=18, no dependencies. Explicit finite vector/partition solver.
const sum=x=>x.reduce((a,b)=>a+b,0n);
const prod=x=>x.reduce((a,b)=>a*b,1n);
const min=(a,b)=>a<b?a:b;
const max=(a,b)=>a>b?a:b;
function ok(x,m){if(!x)throw Error(m)}
function gcd(a,b){while(b){[a,b]=[b,a%b]}return a}
function frac(a,b=1n){const g=gcd(a,b);return b/g===1n?String(a/g):(a/g)+"/"+(b/g)}
function width(d){let n=0;for(let k=1n;k<d;k*=2n)n++;return n}
function sorted(x){return x.slice().sort((a,b)=>a>b?-1:a<b?1:0)}
function prefixes(x){let s=0n;return x.map(a=>s+=a)}
function dominates(a,b){return a.every((v,i)=>v>=b[i])}
function schedule(ports,caps){
  ok(ports.length>0&&ports.every(([s,t,d])=>Number.isSafeInteger(s)&&Number.isSafeInteger(t)&&s<t&&Number.isSafeInteger(d)&&d>=2),"bad port");
  const p=ports.map(([s,t,d],id)=>({s,t,d,id}));
  const times=[...new Set(p.flatMap(z=>[z.s,z.t]))].sort((a,b)=>a-b);
  const seg=times.slice(1).map((t,j)=>({s:times[j],t,live:p.filter(z=>z.s<=times[j]&&z.t>=t)}));
  for(const s of seg)s.full=prod(s.live.map(z=>BigInt(z.d)));
  const c=caps?caps.map(BigInt):seg.map(s=>s.full);
  ok(c.length===seg.length&&c.every(x=>x>=1n),"bad cap");
  const events=[];
  for(let j=0;j<times.length;j++){
    const t=times[j];
    for(const z of p.filter(z=>z.t===t).sort((a,b)=>b.s-a.s||b.id-a.id))events.push({op:"out",...z});
    for(const z of p.filter(z=>z.s===t).sort((a,b)=>b.t-a.t||a.id-b.id))events.push({op:"in",...z});
    if(j<c.length)events.push({op:"cap",c:c[j],j});
  }
  return {p,seg,c,events,D:prod(p.map(z=>BigInt(z.d))),depth:Math.max(...seg.map(s=>s.live.length))};
}
function episodes(I){
  ok(I.depth<=2,"exact solver requires depth <=2");
  const out=[];let live=[],ep=null,pair=null;
  for(const e of I.events){
    if(e.op==="in"){
      if(live.length===0){ep={first:e,ops:[]};out.push(ep)}
      else{ok(live.length===1,"depth");pair={old:live[0],fresh:e,c:BigInt(live[0].d)*BigInt(e.d),segments:[]}}
      live.push(e);
    }else if(e.op==="cap"){
      if(live.length===1)ep.ops.push({type:"single",a:live[0].d,c:Number(min(e.c,BigInt(live[0].d))),segments:[e.j],old:live[0]});
      else if(live.length===2){pair.c=min(pair.c,e.c);pair.segments.push(e.j)}
    }else{
      if(live.length===2){
        const {old,fresh,c,segments}=pair;
        ok(e.id===old.id||e.id===fresh.id,"pair departure");
        ep.ops.push({type:e.id===old.id?"switch":"nested",a:old.d,b:fresh.d,c:Number(c),old,fresh,segments});
        pair=null;
      }
      live=live.filter(z=>z.id!==e.id);
      if(live.length===0){ep.last=e;ep=null}
    }
  }
  ok(!live.length&&out.every(e=>e.last),"unterminated");
  return out;
}
// Enumerate decreasing row lengths, exactly c cells; all weights nonnegative.
function partitions(a,b,c,visit){
  let count=0;
  function rec(v,left,prev){
    const n=a-v.length;
    if(!n){if(!left){visit(v);count++}return}
    for(let k=Math.min(prev,b,left);k>=Math.ceil(left/n);k--)rec([...v,k],left-k,k);
  }
  rec([],c,b);return count;
}
function prune(candidates){
  const uniq=new Map();for(const z of candidates){const k=z.w.join(",");if(!uniq.has(k))uniq.set(k,{...z,p:prefixes(z.w)})}
  const list=[...uniq.values()].sort((a,b)=>{
    for(let i=0;i<a.p.length;i++)if(a.p[i]!==b.p[i])return a.p[i]>b.p[i]?-1:1;return 0;
  });
  const keep=[];
  for(const z of list)if(!keep.some(y=>dominates(y.p,z.p)))keep.push(z);
  return keep;
}
function advance(x,op,k){
  if(op.type==="single")return x.map((v,i)=>i<op.c?v:0n);
  if(op.type==="nested")return x.map((v,i)=>v*BigInt(k[i]));
  return Array.from({length:op.b},(_,j)=>sum(x.filter((_,i)=>j<k[i])));
}
function solveEpisode(ep){
  ok(ep.first.d<=64&&ep.last.d<=64&&ep.ops.every(o=>o.a<=64&&(o.b??1)<=64),"explicit dimension limit");
  let W=[{w:Array(ep.last.d).fill(1n),plan:[]}],peak=1,generated=0;
  for(const op of ep.ops.slice().reverse()){
    const V=[];
    for(const z of W){
      const add=(w,k)=>{ok(w.every((v,i)=>i===0||w[i-1]>=v),"weight order");V.push({w,plan:[{op,k},...z.plan]});generated++};
      if(op.type==="single"){
        add(z.w.map((v,i)=>i<op.c?v:0n),null);
      }else if(op.type==="nested"){
        const k=Array.from({length:op.a},(_,i)=>Math.min(op.b,Math.max(0,op.c-i*op.b)));
        add(z.w.map((v,i)=>v*BigInt(k[i])),k);
      }else{
        const ps=[0n,...prefixes(z.w)];
        partitions(op.a,op.b,op.c,k=>add(k.map(v=>ps[v]),k));
      }
    }
    W=prune(V);peak=Math.max(peak,W.length);ok(W.length>0,"no weights");
  }
  const best=W.reduce((a,b)=>sum(a.w)>=sum(b.w)?a:b);
  let x=Array(ep.first.d).fill(1n);
  for(const {op,k} of best.plan){x=advance(x,op,k);ok(x.every((v,i)=>i===0||x[i-1]>=v),"witness order")}
  const M=sum(best.w);ok(sum(x)===M,"witness value");
  return {M,peak,generated,weights:W.map(z=>z.w.map(String)),plan:best.plan};
}
function solve(I){
  const E=episodes(I).map(solveEpisode),M=prod(E.map(e=>e.M));
  return {M,peak:Math.max(...E.map(e=>e.peak)),generated:E.reduce((s,e)=>s+e.generated,0),E};
}
function labels(I){
  ok(I.D<=100000n,"label enumeration limit");const out=[];
  function rec(x){if(x.length===I.p.length){out.push(x);return}for(let k=0;k<I.p[x.length].d;k++)rec([...x,k])}
  rec([]);return out;
}
function verifySupport(I,S){
  const conditions=[];
  for(const e of S.E)for(const {op,k} of e.plan){
    if(op.type==="single")conditions.push(x=>x[op.old.id]<op.c);
    else conditions.push(x=>x[op.fresh.id]<k[x[op.old.id]]);
  }
  const T=labels(I).filter(x=>conditions.every(f=>f(x)));
  ok(BigInt(T.length)===S.M,"support cardinality");
  for(let j=0;j<I.seg.length;j++){
    const p=new Set(T.map(x=>I.seg[j].live.map(z=>x[z.id]).join(",")));
    ok(BigInt(p.size)<=I.c[j],"support exceeds cap");
  }
  return T;
}
// Independent forward diagonal search: every relation of the specified size,
// with no Ferrers or backward-majorization assumption. Deduplicate sorted states.
function masks(n,k,visit){
  ok(n<=16,"brute mask size");
  for(let m=0;m<2**n;m++){let p=0;for(let z=m;z;z&=z-1)p++;if(p===k)visit(m)}
}
function bruteEpisode(ep){
  let states=[Array(ep.first.d).fill(1n)];
  for(const op of ep.ops){
    const out=new Map(),n=op.type==="single"?op.a:op.a*op.b;
    masks(n,op.c,mask=>{
      for(const x of states){
        let y;
        if(op.type==="single")y=x.map((v,i)=>mask&(1<<i)?v:0n);
        else{
          y=Array(op.type==="switch"?op.b:op.a).fill(0n);
          for(let i=0;i<op.a;i++)for(let j=0;j<op.b;j++)if(mask&(1<<(i*op.b+j)))y[op.type==="switch"?j:i]+=x[i];
        }
        y=sorted(y);out.set(y.join(","),y);
      }
    });states=[...out.values()];
  }
  return states.reduce((a,b)=>max(a,sum(b)),0n);
}
function brute(I){return prod(episodes(I).map(bruteEpisode))}
function bruteSupport(I){
  const X=labels(I);ok(X.length<=12,"support brute limit");let best=0;
  for(let m=1;m<2**X.length;m++){
    const T=X.filter((_,i)=>m&(1<<i));if(T.length<=best)continue;
    if(I.seg.every((s,j)=>BigInt(new Set(T.map(x=>s.live.map(z=>x[z.id]).join(","))).size)<=I.c[j]))best=T.length;
  }return BigInt(best);
}
function greedy(I){
  let x=[1n];
  for(const e of I.events){
    if(e.op==="in")x=x.flatMap(v=>Array(e.d).fill(v));
    else if(e.op==="cap")x=x.map((v,i)=>BigInt(i)<e.c?v:0n);
    else{const y=[];for(let i=0;i<x.length;i+=e.d)y.push(sum(x.slice(i,i+e.d)));x=y}
  }return x[0];
}
function reverse(I){return schedule(I.p.map(z=>[-z.t,-z.s,z.d]),I.c.slice().reverse())}
function cutUpper(I){
  ok(I.seg.length<=20,"cut enumeration limit");let best=I.D;
  for(let mask=0;mask<2**I.seg.length;mask++){
    const hit=new Set();let z=1n;
    for(let j=0;j<I.seg.length;j++)if(mask&(1<<j)){z*=I.c[j];for(const p of I.seg[j].live)hit.add(p.id)}
    for(const p of I.p)if(!hit.has(p.id))z*=BigInt(p.d);
    best=min(best,z);
  }return best;
}
function profile(I){
  const S=solve(I),f=greedy(I),b=greedy(reverse(I)),u=cutUpper(I);
  ok(S.M<=min(f,min(b,u)),"bound conflict");
  return {dims:I.p.map(p=>p.d),caps:I.c.map(String),D:String(I.D),M:String(S.M),acceptance:frac(S.M,I.D),forward:String(f),reverse:String(b),multicut:String(u),peak_weights:S.peak,generated:S.generated,witness:S.E.map(e=>e.plan.map(({op,k})=>({type:op.type,segments:op.segments,rows:k,cap:op.c})))};
}
function frontier(ports,B,target=[1n,9n]){
  const base=schedule(ports),byM=new Map();let profiles=0;
  function rec(w){
    if(w.length<B.length){const j=w.length;for(let b=0;b<=Math.min(B[j],width(base.seg[j].full));b++)rec([...w,b]);return}
    const I=schedule(ports,w.map(b=>1n<<BigInt(b))),M=solve(I).M;
    const C=sum(w.map((b,j)=>BigInt(b)*BigInt(I.seg[j].t-I.seg[j].s)));
    const old=byM.get(M);if(!old||C<old.C)byM.set(M,{M,C,w});profiles++;
  }rec([]);
  const h=[];
  for(const x of [...byM.values()].sort((a,b)=>a.M<b.M?-1:a.M>b.M?1:0)){
    while(h.length&&h.at(-1).C>=x.C)h.pop();
    while(h.length>=2){const a=h.at(-2),b=h.at(-1);if((b.C-a.C)*(x.M-b.M)<(x.C-b.C)*(b.M-a.M))break;h.pop()}
    h.push(x);
  }
  const [n,d]=target,F=n*base.D;let cost="INFEASIBLE";
  if(F<=d*h[0].M)cost=String(h[0].C);
  else for(let i=1;i<h.length;i++)if(F<=d*h[i].M){
    const a=h[i-1],b=h[i],den=d*(b.M-a.M);cost=frac(a.C*den+(F-d*a.M)*(b.C-a.C),den);break;
  }
  return {profiles,frontier:h.map(x=>({f:frac(x.M,base.D),cost:String(x.C),widths:x.w})),target:frac(n,d),cost};
}
function rng(seed){let x=seed>>>0;return n=>{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x%n}}
function mpsCheck(I,rnd){
  const es=I.events.filter(x=>x.op!=="cap"),N=es.length,ds=es.map(e=>e.d),bonds=[1];let j=0;
  for(let k=0;k<I.events.length;k++){
    const e=I.events[k];if(e.op==="cap")continue;j++;
    if(j===N){bonds.push(1);continue}
    const next=I.events[k+1];const cap=next?.op==="cap"?Number(min(next.c,4n)):4;
    bonds.push(1+rnd(cap));
  }
  const cores=ds.map((d,j)=>Array.from({length:bonds[j]*d*bonds[j+1]},()=>BigInt(rnd(5)-2)));
  let env=[[1n]];
  for(let j=0;j<N;j++){
    const n=bonds[j+1],d=ds[j],next=Array.from({length:n},()=>Array(n).fill(0n));
    for(let a=0;a<bonds[j];a++)for(let b=0;b<bonds[j];b++)for(let x=0;x<d;x++)
      for(let c=0;c<n;c++)for(let e=0;e<n;e++)
        next[c][e]+=env[a][b]*cores[j][(a*d+x)*n+c]*cores[j][(b*d+x)*n+e];
    env=next;
  }
  const norm=env[0][0];if(!norm)return false;
  let overlap=0n;
  for(const x of labels(I)){
    let row=[1n];for(let j=0;j<N;j++){
      const bit=x[es[j].id],n=bonds[j+1],d=ds[j],next=Array(n).fill(0n);
      for(let a=0;a<bonds[j];a++)for(let b=0;b<n;b++)next[b]+=row[a]*cores[j][(a*d+bit)*n+b];
      row=next;
    }overlap+=row[0];
  }
  ok(overlap*overlap<=norm*solve(I).M,"MPS bound failure");return true;
}
function run(){
  const rnd=rng(20261214);let forward=0,support=0,bruteS=0,tensors=0,zero=0,profiles=0,strict=0,maxW=0;
  const shapes=[[[0,2],[1,3]],[[0,3],[1,2]],[[0,4],[1,3]],[[0,2],[0,2]],[[0,2],[1,2]],[[0,3],[0,1]],[[0,2],[1,4],[3,5]],[[0,5],[1,2],[3,4]],[[0,3],[1,2],[2,5],[4,6]],[[0,2],[1,4],[3,6],[5,7]],[[0,2],[1,4],[2,3],[4,5]],[[0,1],[1,2],[2,3]],[[0,4],[1,3],[4,6],[5,7]]];
  for(const shape of shapes)for(let t=0;t<32;t++){
    const p=shape.map(([s,e])=>[s,e,2+rnd(2)]),base=schedule(p);
    const I=schedule(p,base.seg.map(s=>1n<<BigInt(rnd(width(s.full)+1)))),S=solve(I);
    ok(I.depth<=2&&S.M===brute(I),"forward relation mismatch");forward++;
    verifySupport(I,S);support++;
    ok(S.M===solve(reverse(I)).M,"time reversal");maxW=Math.max(maxW,S.peak);
  }
  for(const shape of shapes)if(shape.length<=3)for(let t=0;t<12;t++){
    const p=shape.map(([s,e])=>[s,e,2]),base=schedule(p),I=schedule(p,base.seg.map(s=>1n<<BigInt(rnd(width(s.full)+1))));
    ok(solve(I).M===bruteSupport(I),"global support brute mismatch");bruteS++;
  }
  for(let t=0;t<300&&tensors<160;t++){
    const shape=shapes[rnd(shapes.length)],p=shape.map(([s,e])=>[s,e,2+rnd(2)]),base=schedule(p);
    const I=schedule(p,base.seg.map(s=>1n<<BigInt(rnd(width(s.full)+1))));
    if(mpsCheck(I,rnd))tensors++;else zero++;
  }ok(tensors===160,"MPS fixture count");
  const chain=[[0,2,3],[1,4,3],[3,6,3],[5,7,3]],base=schedule(chain);
  let worst=null;
  for(let code=0;code<3**7;code++){
    const c=base.seg.map((s,j)=>1n<<BigInt(Math.floor(code/3**j)%3+(s.live.length===2?1:0)));
    const I=schedule(chain,c),S=solve(I),U=min(cutUpper(I),min(greedy(I),greedy(reverse(I))));
    ok(S.M<=U,"upper conflict");profiles++;maxW=Math.max(maxW,S.peak);
    if(S.M<U){strict++;if(!worst||S.M*worst.U<worst.M*U)worst={M:S.M,U,c:c.map(String)}}
  }
  const I=schedule(chain,[4,4,2,2,2,4,4]),gap=profile(I);
  ok(gap.M==="12"&&gap.forward==="18"&&gap.reverse==="18"&&gap.multicut==="16","strict combined gap");
  ok(BigInt(verifySupport(I,solve(I)).length)===12n,"gap witness");
  ok(worst&&worst.M*4n===worst.U*3n,"worst grid ratio");
  const F=frontier(chain,[2,2,1,1,1,2,2],[4n,27n]);
  ok(F.profiles===648&&F.cost==="9"&&F.frontier.length===2,"exact mean frontier");
  const triangle=profile(schedule([[0,2,3],[1,4,3],[3,5,3]],[3,4,3,4,3]));
  ok(triangle.M==="10","MT03");
  const lam=profile(schedule([[0,5,3],[1,2,3],[3,4,3]],[3,4,3,4,3]));ok(lam.M==="10","MT04");
  const wI=schedule([[0,2,3],[1,4,3],[3,5,3]],[4,4,4,4,4]),wS=solve(wI);
  ok(JSON.stringify(wS.E[0].weights)===JSON.stringify([["4","4","0"],["4","3","3"]]),"incomparable continuation weights");
  return {status:"PASS",forward_relation_cases:forward,explicit_support_cases:support,time_reversal_cases:forward,global_support_brute_cases:bruteS,integer_mps_cases:tensors,zero_tensor_draws:zero,grid_profiles:profiles,strict_combined_gap_profiles:strict,worst_grid_ratio:frac(worst.M,worst.U),maximum_weight_antichain:maxW,gap,frontier_gap:F,triangle,laminar:lam,example_antichain:{peak:wS.peak,initial_weights:wS.E[0].weights},qpu_seconds:0};
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
