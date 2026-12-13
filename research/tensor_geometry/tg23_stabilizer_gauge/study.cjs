"use strict";
function study() {
  const assert=(v,m="assertion failed")=>{if(!v)throw Error(m)};
  const bit=i=>1n<<BigInt(i), range=n=>Array.from({length:n},(_,i)=>i);
  const pop=v=>{let k=0;while(v){v&=v-1n;k++}return k};
  const rank=vs=>{let b=new Map();for(let v of vs){while(v){let p=v.toString(2).length;if(b.has(p))v^=b.get(p);else{b.set(p,v);break}}}return b.size};
  const mul=(a,b)=>({x:a.x^b.x,z:a.z^b.z,r:(a.r+b.r+2*(pop(a.z&b.x)%2))%4});
  const identity=()=>({x:0n,z:0n,r:0}), same=(a,b)=>a.x===b.x&&a.z===b.z&&a.r===b.r;
  const label=(g,n)=>g.x|(g.z<<BigInt(n)), supp=g=>g.x|g.z;
  const prod=(gs,m)=>gs.reduce((p,g,i)=>m&bit(i)?mul(p,g):p,identity());
  const word=(g,n)=>[g.r-pop(g.x&g.z)%4+4,range(n).map(i=>"IXZY"[Number(Boolean(g.x&bit(i)))+2*Number(Boolean(g.z&bit(i)))]).join("")].map((x,i)=>i===0?x%4:x);
  let checks=0;function validate(gs,n){assert(rank(gs.map(g=>label(g,n)))===gs.length);for(let i=0;i<gs.length;i++){let g=gs[i];assert((g.r-pop(g.x&g.z))%2===0);for(let j=0;j<i;j++)assert(same(mul(g,gs[j]),mul(gs[j],g)));}checks++}
  function witness(input,rows,n){assert(rows.length===input.length&&rank(rows.map(a=>a.m))===input.length);for(const a of rows)assert(same(a.g,prod(input,a.m)),"signed witness");validate(rows.map(a=>a.g),n)}
  function seed(s){let x=s>>>0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0}}
  function graph(n,kind,rng){const adj=range(n).map(()=>0n);for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(kind==="path"?j===i+1:kind==="complete"?true:kind==="empty"?false:rng()&1){adj[i]|=bit(j);adj[j]|=bit(i)}return adj}
  function code(adj,missing=[]){return adj.flatMap((z,i)=>missing.includes(i)?[]:[{x:bit(i),z,r:2*Number(i%3===0)}])}
  function transform(gs,rng,kind){let a=gs.map((g,i)=>({g,m:bit(i)}));function add(i,j){a[i]={g:mul(a[i].g,a[j].g),m:a[i].m^a[j].m}}
    if(kind==="star"){for(let i=1;i<a.length;i++)add(i,0)}
    else if(a.length>1){for(let i=0;i<5*a.length;i++){let j=rng()%a.length,k=rng()%a.length;if(j!==k)add(j,k)}}
    return a
  }
  function rref(input,n,order){let a=input.map((g,i)=>({g,m:bit(i)})),j=0;
    for(let c of order){let i=a.findIndex((q,t)=>t>=j&&Boolean(label(q.g,n)&bit(c)));if(i<0)continue;
      [a[i],a[j]]=[a[j],a[i]];
      for(let l=0;l<a.length;l++)if(l!==j&&Boolean(label(a[l].g,n)&bit(c)))a[l]={g:mul(a[l].g,a[j].g),m:a[l].m^a[j].m};
      j++;if(j===a.length)break;
    }
    assert(j===a.length);return a
  }
  function graphOf(gs){let a=gs.map(()=>new Set());for(let i=0;i<gs.length;i++)for(let j=i+1;j<gs.length;j++)if(supp(gs[i])&supp(gs[j])){a[i].add(j);a[j].add(i)}return a}
  function greedy(gs){let a=graphOf(gs),live=new Set(range(gs.length)),w=0,order=[];
    while(live.size){let v=-1;for(let i of live)if(v<0||a[i].size<a[v].size)v=i;
      let ns=[...a[v]];w=Math.max(w,ns.length);order.push(v);
      for(let i of ns){a[i].delete(v);for(let j of ns)if(i!==j)a[i].add(j)}live.delete(v);
    }return {width:w,order}
  }
  function maxload(gs,n){let v=0;for(let i=0;i<n;i++)v=Math.max(v,gs.filter(g=>Boolean(supp(g)&bit(i))).length);return v}
  function metric(gs,n){return [greedy(gs).width,maxload(gs,n),gs.reduce((s,g)=>s+pop(supp(g)),0)]}
  function less(a,b){for(let i=0;i<a.length;i++){if(a[i]!==b[i])return a[i]<b[i]}return false}
  function optimize(input,n){let x=range(n),z=x.map(i=>n+i),orders=[x.concat(z),z.concat(x),x.flatMap(i=>[i,n+i]),[...x].reverse().concat([...z].reverse())];
    let best=input.map((g,i)=>({g,m:bit(i)})),m=metric(input,n),name="input";
    for(let i=0;i<orders.length;i++){let a=rref(input,n,orders[i]),q=metric(a.map(x=>x.g),n);if(less(q,m)){best=a;m=q;name="rref-"+i}}
    // Deterministic bounded local improvement for small inputs. Width is first priority.
    if(input.length<=20){for(let pass=0;pass<2;pass++){let chosen=null,bm=m;for(let i=0;i<best.length;i++)for(let j=0;j<best.length;j++)if(i!==j){let a=best.slice();a[i]={g:mul(a[i].g,a[j].g),m:a[i].m^a[j].m};let q=metric(a.map(x=>x.g),n);if(less(q,bm)){bm=q;chosen=a}}if(!chosen)break;best=chosen;m=bm;name+="+row-add"}}
    witness(input,best,n);return {rows:best,metric:m,method:name}
  }
  function exactTW(gs){const a=graphOf(gs),k=a.length;assert(k<=8);const memo=new Map();
    function f(adj,live){if(!live)return 0;let key=live+":"+adj.join(",");if(memo.has(key))return memo.get(key);let best=k;
      for(let i=0;i<k;i++)if(live&(1<<i)){let ns=adj[i]&live,deg=pop(BigInt(ns));if(deg>=best)continue;let b=adj.slice(),next=live&~(1<<i);for(let j=0;j<k;j++)if(ns&(1<<j))b[j]=(b[j]|ns)&~((1<<j)|(1<<i));b[i]=0;best=Math.min(best,Math.max(deg,f(b,next)));}
      memo.set(key,best);return best}
    return f(a.map(s=>[...s].reduce((b,j)=>b|(1<<j),0)),(1<<k)-1)
  }
  function exactGauge(gs){let k=gs.length;assert(k<=4);let all=range(1<<k).map(i=>prod(gs,BigInt(i))),count=0,best=k;
    function rec(ms,start){if(ms.length===k){count++;best=Math.min(best,exactTW(ms.map(i=>all[i])));return}
      for(let i=start;i<(1<<k);i++)if(rank([...ms,i].map(BigInt))===ms.length+1)rec([...ms,i],i+1)}
    rec([],1);return {width:best,bases:count}
  }
  function lambda(gs,n,A){let B=(bit(n)-1n)^A,mask=t=>t|(t<<BigInt(n));let v=gs.map(g=>label(g,n));return rank(v.map(g=>g&mask(A)))+rank(v.map(g=>g&mask(B)))-gs.length}
  function crossrank(adj,A){const n=adj.length,B=(bit(n)-1n)^A;return rank(adj.filter((_,i)=>Boolean(A&bit(i))).map(z=>z&B))}
  function balanced(gs,adj){let n=adj.length;assert(n<=18);let lo=Math.ceil(n/3),hi=Math.floor(2*n/3),cutMin=n,codeMin=n,count=0;
    for(let A=1n;A<bit(n);A+=2n){let a=pop(A);if(a<lo||a>hi)continue;let q=crossrank(adj,A),l=lambda(gs,n,A);assert(l>=2*q-(n-gs.length)&&l<=2*q+(n-gs.length));cutMin=Math.min(cutMin,q);codeMin=Math.min(codeMin,l);count++}
    return {balanced_cuts:count,min_cross_rank:cutMin,min_lambda:codeMin,lower_width:Math.max(0,codeMin-1)}
  }
  function group(gs,n){assert(gs.length<=8);return range(1<<gs.length).map(i=>JSON.stringify(word(prod(gs,BigInt(i)),n))).sort().join("|")}
  function distanceLB(gs,n){assert(gs.length<=18);let d=n;for(let i=1;i<(1<<gs.length);i++)d=Math.min(d,pop(supp(prod(gs,BigInt(i)))));return {minimum_stabilizer_support:d,lower_width:Math.max(0,Math.ceil(gs.length*d/n)-1)}}
  let rng=seed(20261214),small=[],path=[],dense=[],tiny=[],signedGroupChecks=0;
  for(let i=0;i<24;i++){
    let n=5,adj=graph(n,i%4===0?"path":i%4===1?"complete":"random",rng),gs=code(adj,[2]);validate(gs,n);
    let b=transform(gs,rng,"random");witness(gs,b,n);let input=b.map(a=>a.g),o=optimize(input,n),opt=exactGauge(gs),cuts=balanced(gs,adj),dist=distanceLB(gs,n);
    assert(opt.bases===840&&cuts.lower_width<=opt.width&&dist.lower_width<=opt.width&&opt.width<=o.metric[0]);
    assert(group(gs,n)===group(o.rows.map(a=>a.g),n));signedGroupChecks++;
    tiny.push({case:i,exact:opt.width,heuristic:o.metric[0],cut_lower:cuts.lower_width,distance_lower:dist.lower_width,bases:opt.bases})
  }
  for(let n of [32,64,128,256]){
    let adj=graph(n,"path",rng),gs=code(adj,[Math.floor(n/2)]);validate(gs,n);
    for(let kind of ["star","random"]){let b=transform(gs,rng,kind);witness(gs,b,n);let input=b.map(a=>a.g),o=optimize(input,n);
      assert(o.metric[0]<=2);assert(o.rows.every((a,i)=>same(a.g,gs[i]))||groupSafe(o.rows,gs,n));
      path.push({n,k:gs.length,scramble:kind,input_width:greedy(input).width,output_width:o.metric[0],output_load:o.metric[1],method:o.method,output_support:o.metric[2]})
    }
  }
  function groupSafe(rows,gs,n){let byX=new Map(gs.map(g=>[String(g.x),g]));return rows.every(a=>byX.has(String(a.g.x))&&same(a.g,byX.get(String(a.g.x))))}
  for(let n of [8,12,16]){
    for(let sample=0;sample<4;sample++){
      let adj=graph(n,"random",rng),gs=code(adj,[Math.floor(n/2)]);validate(gs,n);let b=transform(gs,rng,"random");witness(gs,b,n);let input=b.map(a=>a.g),o=optimize(input,n),cuts=balanced(gs,adj),dist=distanceLB(gs,n);
      assert(Math.max(cuts.lower_width,dist.lower_width)<=o.metric[0]);
      dense.push({n,sample,input_width:greedy(input).width,output_width:o.metric[0],...cuts,distance_lower:dist.lower_width,method:o.method})
    }
  }
  for(let n of [32,64,128]){
    let adj=graph(n,"random",rng),gs=code(adj,[Math.floor(n/2)]),o=optimize(gs,n);
    dense.push({n,sample:0,input_width:greedy(gs).width,output_width:o.metric[0],method:o.method,instance_lower:"not certified"});
  }
  // Check the exact graph-state cut formula on all cuts of 12 seeded small graphs,
  // and invariance under signed row changes and local H.
  for(let i=0;i<12;i++){
    let n=7,adj=graph(n,"random",rng),gs=code(adj),a=transform(gs,rng,"random").map(a=>a.g),h=a.map(g=>{let m=0b1010101n;return {x:(g.x&~m)|(g.z&m),z:(g.z&~m)|(g.x&m),r:(g.r+2*(pop(g.x&g.z&m)%2))%4}});
    validate(h,n);
    for(let A=1n;A<bit(n)-1n;A++){let l=2*crossrank(adj,A);assert(lambda(gs,n,A)===l&&lambda(a,n,A)===l&&lambda(h,n,A)===l);small.push(1)}
    assert(greedy(a).width===greedy(h).width)
  }
  let probabilistic=[64,128,256].map(n=>{let a=Math.ceil(n/3),b=n-a,r=Math.floor(n/4);return {n,rank_threshold:r+1,one_logical_width_lower:2*r,log2_failure_upper:2+n-(a-r)*(b-r)}});
  return {schema:"tgb23-v1",tests:{signed_basis_validations:checks,exact_small_basis_instances:tiny.length,exhaustive_unordered_bases:tiny.reduce((s,v)=>s+v.bases,0),signed_group_equality:signedGroupChecks,cut_formula_invariance_cases:small.length,path_gauge_recoveries:path.length,balanced_cut_enumerations:dense.reduce((s,v)=>s+(v.balanced_cuts||0),0)},tiny,path,dense,probabilistic,qpu_seconds:0};
}
const result=JSON.stringify(study(),null,2)+"\n";
if(process.argv.includes("--verify")) {const fs=require("node:fs"); if(fs.readFileSync(require("node:path").join(__dirname,"receipt.json"),"utf8")!==result)throw Error("receipt mismatch"); console.log("TGB23_RECEIPT_VERIFIED");} else process.stdout.write(result);
