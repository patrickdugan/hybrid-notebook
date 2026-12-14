"use strict";
// TGB-MT04: exact laminar Bell-audit frontier, integer RLE and tests.
const min=(a,b)=>a<b?a:b;
const max=(a,b)=>a>b?a:b;
const sum=a=>a.reduce((x,y)=>x+y,0n);
const prod=a=>a.reduce((x,y)=>x*y,1n);
function ok(x,m){if(!x)throw Error(m)}
function gcd(a,b){while(b){[a,b]=[b,a%b]}return a}
function rat(a,b=1n){a=BigInt(a);b=BigInt(b);ok(a>=0n&&b>0n,"bad rational");const g=gcd(a,b);return [a/g,b/g]}
function str([a,b]){return b===1n?String(a):a+"/"+b}
function width(d){let w=0;for(let k=1n;k<d;k*=2n)w++;return w}
function append(out,v,n){if(n===0n)return;if(out.length&&out.at(-1)[0]===v)out.at(-1)[1]+=n;else out.push([v,n])}
function length(x){return sum(x.map(z=>z[1]))}
function weight(x){return sum(x.map(([v,n])=>v*n))}
function repeat(x,d){return x.map(([v,n])=>[v,n*d])}
function truncate(x,c){const out=[];let left=c;for(const [v,n] of x){const k=min(n,left);append(out,v,k);append(out,0n,n-k);left-=k}return out}
// Sorted groups of d consecutive coordinates, with exact run-length arithmetic.
function group(x,d){
  const out=[];let used=0n,acc=0n;
  for(let [v,n] of x){
    if(used){const k=min(n,d-used);acc+=v*k;used+=k;n-=k;
      if(used===d){append(out,acc,1n);used=0n;acc=0n}}
    const k=n/d;append(out,v*d,k);n%=d;
    if(n){ok(used===0n,"carry");used=n;acc=v*n}
  }
  ok(used===0n,"incomplete group");return out;
}
function laminar(ports){
  return ports.every(([s,t],i)=>ports.every(([u,v],j)=>i===j||!(s<u&&u<t&&t<v||u<s&&s<v&&v<t)));
}
function schedule(ports,caps){
  ok(ports.length>0&&ports.every(([s,t,d])=>Number.isSafeInteger(s)&&Number.isSafeInteger(t)&&s<t&&BigInt(d)>=2n),"ports");
  const p=ports.map(([s,t,d],id)=>({s,t,d:BigInt(d),id}));
  const times=[...new Set(p.flatMap(x=>[x.s,x.t]))].sort((a,b)=>a-b);
  const segments=times.slice(1).map((t,j)=>{const s=times[j],live=p.filter(x=>x.s<=s&&x.t>=t);
    return {s,t,live,full:prod(live.map(x=>x.d))}});
  const c=caps?caps.map(BigInt):segments.map(x=>x.full);
  ok(c.length===segments.length&&c.every(x=>x>=1n),"caps");
  const events=[];
  for(let j=0;j<times.length;j++){
    const t=times[j];
    const ending=p.filter(x=>x.t===t).sort((a,b)=>b.s-a.s||b.id-a.id);
    const starting=p.filter(x=>x.s===t).sort((a,b)=>b.t-a.t||a.id-b.id);
    for(const x of ending)events.push({op:"out",...x});
    for(const x of starting)events.push({op:"in",...x});
    if(j<c.length)events.push({op:"cap",c:c[j],j});
  }
  return {p,times,segments,c,events,D:prod(p.map(x=>x.d)),isLaminar:laminar(ports)};
}
function greedy(I){
  let x=[[1n,1n]],peakRuns=1;const live=[],trace=[];
  for(const e of I.events){
    if(e.op==="in"){live.push(e);x=repeat(x,e.d)}
    else if(e.op==="out"){const k=live.findIndex(z=>z.id===e.id);ok(k>=0,"departure");
      if(I.isLaminar)ok(k===live.length-1,"laminar order");live.splice(k,1);x=group(x,e.d)}
    else{x=truncate(x,e.c);trace.push({segment:e.j,retained_weight:String(weight(x)),runs:x.length})}
    ok(length(x)===prod(live.map(z=>z.d)),"dimension mismatch");
    ok(x.every(([v,n],j)=>n>0n&&v>=0n&&(j===0||x[j-1][0]>=v)),"not sorted");
    peakRuns=Math.max(peakRuns,x.length);
  }
  ok(length(x)===1n&&live.length===0,"not terminal");return {M:weight(x),peakRuns,trace};
}
function dense(I){
  let a=[1n];const live=[];
  for(const e of I.events){
    if(e.op==="in"){live.push(e);a=a.flatMap(v=>Array(Number(e.d)).fill(v))}
    else if(e.op==="out"){
      const k=live.findIndex(z=>z.id===e.id);live.splice(k,1);
      const d=Number(e.d),b=[];for(let j=0;j<a.length;j+=d)b.push(sum(a.slice(j,j+d)));a=b;
    }else{for(let j=Number(e.c);j<a.length;j++)a[j]=0n}
  }return a[0];
}
function assignments(I){
  const d=I.p.map(x=>Number(x.d)),out=[];
  function rec(a){if(a.length===d.length){out.push(a);return}
    for(let l=0;l<d[a.length];l++)rec([...a,l])}
  ok(I.D<=100000n,"assignment enumeration limit");rec([]);return out;
}
function lexSupport(I){
  const order=I.segments.map(s=>s.live.slice().sort((a,b)=>a.s-b.s||b.t-a.t||a.id-b.id));
  const S=assignments(I).filter(x=>order.every((live,j)=>{
    let z=0n;for(const p of live)z=z*p.d+BigInt(x[p.id]);return z<I.c[j]}));
  for(let j=0;j<order.length;j++){
    const z=new Set(S.map(x=>order[j].map(p=>x[p.id]).join(",")));
    ok(BigInt(z.size)<=I.c[j],"lex support overflow");
  }return S;
}
// Verify completion-count instrument at each input and along every assignment.
// Ratios telescope exactly; every reachable prefix has a normalized choice.
function checkInstrument(I,S){
  const order=I.events.filter(e=>e.op==="in").map(e=>e.id),root={n:0n,k:new Map()};
  for(const x of S){let t=root;t.n++;
    for(const id of order){const l=x[id];if(!t.k.has(l))t.k.set(l,{n:0n,k:new Map()});t=t.k.get(l);t.n++}}
  let tests=0;
  function visit(t,a,b){
    if(t.k.size===0){ok(t.n===1n&&a*root.n===b,"branch telescope");tests++;return}
    ok(sum([...t.k.values()].map(z=>z.n))===t.n,"choice completeness");tests++;
    for(const z of t.k.values())visit(z,a*z.n,b*t.n);
  }visit(root,1n,1n);
  // Explicitly check Markov property: future completions depend only on live labels.
  // At each arrival compare full suffix sets of viable histories with same live tuple.
  const known=[],active=new Set();
  for(const e of I.events){
    if(e.op==="out"){active.delete(e.id);continue}
    if(e.op!=="in")continue;
    const groups=new Map();
    for(const x of S){
      const past=known.map(id=>x[id]).join(","),key=[...active].map(id=>x[id]).join(",");
      const suffix=order.slice(known.length).map(id=>x[id]).join(",");
      if(!groups.has(key))groups.set(key,new Map());
      const g=groups.get(key);if(!g.has(past))g.set(past,new Set());g.get(past).add(suffix);
    }
    for(const g of groups.values()){
      const sets=[...g.values()].map(z=>[...z].sort().join(";"));
      ok(sets.every(z=>z===sets[0]),"future depends on retired label");tests++;
    }
    known.push(e.id);active.add(e.id);
  }
  return tests;
}
function cutUpper(I){
  ok(I.c.length<=22,"cut enumeration limit");let best=I.D;
  for(let mask=0;mask<2**I.c.length;mask++){
    const hit=new Set();let v=1n;
    for(let j=0;j<I.c.length;j++)if(mask&(1<<j)){
      v*=I.c[j];for(const p of I.segments[j].live)hit.add(p.id)}
    for(const p of I.p)if(!hit.has(p.id))v*=p.d;
    best=min(best,v);
  }return best;
}
function fill(d,U,i){return min(d,max(0n,U-d*i))}
function starFormula(b,a,c,H=b){
  b=BigInt(b);a=a.map(BigInt);c=c.map(BigInt);H=min(BigInt(H),b);
  let k=H;for(let i=0;i<a.length;i++)k=min(k,c[i]/a[i]);
  return k*prod(a)+(k<H?prod(a.map((d,i)=>fill(d,c[i],k))):0n);
}
function starPorts(b,a){
  return [[0,2*a.length+1,b],...a.map((d,i)=>[2*i+1,2*i+2,d])];
}
function starCaps(b,a,c,H=b){const out=[H];for(let i=0;i<a.length;i++)out.push(c[i],H);return out}
function profile(ports,c){
  const I=schedule(ports,c),g=greedy(I),u=cutUpper(I);
  return {dims:I.p.map(x=>String(x.d)),caps:I.c.map(String),D:String(I.D),retained:String(g.M),fidelity:str(rat(g.M,I.D)),multicut:str(rat(u,I.D)),peak_runs:g.peakRuns};
}
function frontier(ports,B,target=[3n,4n]){
  const I=schedule(ports);ok(I.isLaminar,"exact frontier requires laminar intervals");
  const caps=B??I.segments.map(x=>width(x.full));
  ok(caps.length===I.segments.length&&caps.every(x=>Number.isSafeInteger(x)&&x>=0),"frontier cap shape");
  const best=new Map();let profiles=0;
  function visit(w){
    if(w.length<caps.length){const j=w.length;for(let k=0;k<=Math.min(caps[j],width(I.segments[j].full));k++)visit([...w,k]);return}
    const c=w.map(x=>1n<<BigInt(x)),M=greedy(schedule(ports,c)).M;
    const C=sum(w.map((b,j)=>BigInt(b)*BigInt(I.segments[j].t-I.segments[j].s)));
    const old=best.get(M);if(!old||C<old.C)best.set(M,{M,C,w});profiles++;
  }visit([]);
  const points=[...best.values()].sort((a,b)=>a.M<b.M?-1:a.M>b.M?1:0),h=[];
  for(const x of points){
    while(h.length&&h.at(-1).C>=x.C)h.pop();
    while(h.length>=2){const a=h.at(-2),b=h.at(-1);
      if((b.C-a.C)*(x.M-b.M)<(x.C-b.C)*(b.M-a.M))break;h.pop()}
    h.push(x);
  }
  const [n,d]=target,F=n*I.D;let cost="INFEASIBLE";
  if(F<=d*h[0].M)cost=String(h[0].C);
  else for(let i=1;i<h.length;i++)if(F<=d*h[i].M){
    const a=h[i-1],b=h[i],den=d*(b.M-a.M);
    cost=str(rat(a.C*den+(F-d*a.M)*(b.C-a.C),den));break;
  }
  return {profiles,frontier:h.map(x=>({f:str(rat(x.M,I.D)),cost:String(x.C),widths:x.w})),target:str(rat(n,d)),cost};
}
function rng(seed){let x=seed>>>0;return n=>{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x%n}}
function mpsCheck(I,rnd){
  const es=I.events.filter(x=>x.op!=="cap"),ds=es.map(e=>Number(e.d)),N=es.length;
  const bonds=[1];let j=0;
  for(let k=0;k<I.events.length;k++){
    const e=I.events[k];if(e.op==="cap")continue;j++;
    if(j===N){bonds.push(1);continue}
    const next=I.events[k+1];const cap=next?.op==="cap"?Number(min(next.c,4n)):4;
    bonds.push(1+rnd(cap));
  }
  const cores=ds.map((d,j)=>Array.from({length:bonds[j]*d*bonds[j+1]},()=>BigInt(rnd(5)-2)));
  // Exact squared Frobenius norm via double-layer contraction.
  let env=[[1n]];
  for(let j=0;j<N;j++){
    const n=bonds[j+1],d=ds[j],next=Array.from({length:n},()=>Array(n).fill(0n));
    for(let a=0;a<bonds[j];a++)for(let b=0;b<bonds[j];b++)for(let x=0;x<d;x++)
      for(let c=0;c<n;c++)for(let e=0;e<n;e++)
        next[c][e]+=env[a][b]*cores[j][(a*d+x)*n+c]*cores[j][(b*d+x)*n+e];
    env=next;
  }
  const norm=env[0][0];if(norm===0n)return false;
  let overlap=0n;
  for(const x of assignments(I)){
    let row=[1n];for(let j=0;j<N;j++){
      const bit=x[es[j].id],n=bonds[j+1],d=ds[j],next=Array(n).fill(0n);
      for(let a=0;a<bonds[j];a++)for(let b=0;b<n;b++)next[b]+=row[a]*cores[j][(a*d+bit)*n+b];
      row=next;
    }overlap+=row[0];
  }
  ok(overlap*overlap<=norm*greedy(I).M,"MPS upper failed");return true;
}
function run(){
  let lamCases=0,lexCases=0,instr=0,stars=0,tensors=0,zero=0,bruteCases=0;
  const shapes=[[[0,5],[1,4],[2,3]],[[0,5],[1,2],[3,4]],[[0,1],[1,2],[2,3]],[[0,3],[0,3],[1,2]],[[0,4],[0,2],[2,4]],[[0,5],[1,4],[1,4]],[[0,4],[0,2],[0,1]],[[0,4],[2,4],[3,4]],[[0,1],[2,3],[4,5]]];
  const rnd=rng(20261214);
  for(const shape of shapes)for(let t=0;t<80;t++){
    const p=shape.map(([s,e])=>[s,e,2+rnd(3)]),base=schedule(p),
      c=base.segments.map(s=>1n<<BigInt(rnd(width(s.full)+1))),I=schedule(p,c),g=greedy(I);
    ok(I.isLaminar&&g.M===dense(I),"dense recurrence");lamCases++;
    const S=lexSupport(I);ok(BigInt(S.length)===g.M,"lex count");lexCases++;
    ok(g.M<=cutUpper(I),"multicut upper");instr+=checkInstrument(I,S);
  }
  for(let t=0;t<300;t++){
    const b=2+rnd(9),a=Array.from({length:1+rnd(6)},()=>2+rnd(8)),H=1+rnd(b),c=a.map(d=>1+rnd(d*b));
    const I=schedule(starPorts(b,a),starCaps(b,a,c,H));
    ok(greedy(I).M===starFormula(b,a,c,H),"star closed form");stars++;
  }
  for(const p of [[[0,3,2],[1,2,3]],[[0,3,2],[0,3,2],[1,2,2]],[[0,5,2],[1,2,2],[3,4,2]]]){
    const base=schedule(p),X=assignments(base);
    for(let t=0;t<40;t++){
      const I=schedule(p,base.segments.map(s=>1n<<BigInt(rnd(width(s.full)+1))));let best=0;
      for(let mask=1;mask<2**X.length;mask++){
        const set=X.filter((_,i)=>mask&(1<<i));if(set.length<=best)continue;
        if(I.segments.every((s,j)=>BigInt(new Set(set.map(x=>s.live.map(z=>x[z.id]).join(","))).size)<=I.c[j]))best=set.length;
      }
      ok(BigInt(best)===greedy(I).M,"global subset optimum");bruteCases++;
    }
  }
  for(let t=0;t<240&&tensors<160;t++){
    const shape=shapes[rnd(shapes.length)],p=shape.map(([s,e])=>[s,e,2+rnd(2)]),base=schedule(p);
    const I=schedule(p,base.segments.map(s=>1n<<BigInt(rnd(width(s.full)+1))));
    if(mpsCheck(I,rnd))tensors++;else zero++;
  }ok(tensors===160,"MPS fixtures");
  const triangle=profile(starPorts(3,[3,3]),starCaps(3,[3,3],[4,4]));
  ok(triangle.retained==="10"&&triangle.fidelity==="10/27","MT03");
  const star=[];
  for(const m of [1,2,3,4,8,16,32]){
    const a=Array(m).fill(3),c=Array(m).fill(4),M=starFormula(3,a,c);
    const I=schedule(starPorts(3,a),starCaps(3,a,c));
    ok(M===greedy(I).M&&M===3n**BigInt(m)+1n,"qutrit star");
    star.push({satellites:m,retained:String(M),acceptance:str(rat(M,I.D)),ratio_to_cut:str(rat(M,4n*3n**BigInt(m-1)))});
  }
  const cross=schedule([[0,2,3],[1,3,3]],[1,4,1]),crossG=greedy(cross).M,crossU=cutUpper(cross);
  ok(!cross.isLaminar&&crossG===3n&&crossU===1n,"crossing obstruction");
  const order17=profile(starPorts(289,[17,17]),starCaps(289,[17,17],[32,32]));
  ok(order17.retained==="514","order17 synthetic star");
  const huge=schedule([[0,7,289n**128n],[1,6,17n**128n],[2,5,3n**128n],[3,4,2n**128n]],
    [1n<<1000n,1n<<1400n,1n<<1600n,1n<<1700n,1n<<1600n,1n<<1400n,1n<<1000n]);
  const hg=greedy(huge);ok(hg.M<=huge.D&&hg.M>0n,"huge RLE");
  const F=frontier(starPorts(3,[3,3]),[2,2,2,2,2],[1n,3n]);
  ok(F.cost==="4","finite frontier");
  const full=frontier([[0,3,3],[1,2,3]],undefined,[1n,1n]);
  ok(full.cost==="8","full qutrit nested volume");
  return {status:"PASS",laminar_dense_cases:lamCases,lex_support_cases:lexCases,instrument_checks:instr,star_formula_cases:stars,global_support_exhaustive_cases:bruteCases,integer_mps_cases:tensors,zero_tensor_draws:zero,triangle,star,crossing:{greedy_upper:str(rat(crossG,cross.D)),exact:str(rat(crossU,cross.D))},order17_synthetic:order17,large_rle:{ports:4,copy_count:128,total_dimension_bits:width(huge.D),retained_dimension_bits:width(hg.M),peak_runs:hg.peakRuns},frontier_triangle:F,frontier_full_nested:full,qpu_seconds:0};
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
