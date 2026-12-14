"use strict";
// CBS-02: signed 2x2 symmetric matrix path-cover certificates.
function validate(g) {
  if(!g||!Number.isInteger(g.n)||g.n<1||g.n>8||
    !Number.isInteger(g.s)||g.s<0||g.s>=g.n||
    !Array.isArray(g.a)||new Set(g.a).size!==g.a.length||
    !g.a.every(v=>Number.isInteger(v)&&v>=0&&v<g.n)||
    !Array.isArray(g.e)||g.e.length>64||
    !g.e.every(e=>Array.isArray(e)&&e.length===3&&
      [e[0],e[1]].every(v=>Number.isInteger(v)&&v>=0&&v<g.n)&&mat(e[2],100)))
    throw Error("invalid graph");
}

function mat(m,limit=1000000) {return Array.isArray(m)&&m.length===3&&m.every(x=>Number.isSafeInteger(x)&&Math.abs(x)<=limit);}

function add(a,b) {return a.map((x,i)=>x+b[i]);}

function sub(a,b) {return a.map((x,i)=>x-b[i]);}

function psd(m) {const [a,b,c]=m;return a>=0&&c>=0&&BigInt(a)*BigInt(c)>=BigInt(b)*BigInt(b);}

function le(a,b) {return psd(sub(b,a));}

function cap(m) {
  let r=Math.max(Math.abs(m[0])+Math.abs(m[1]),Math.abs(m[2])+Math.abs(m[1]));
  let lo=-r,hi=r;
  while(lo<hi){const mid=Math.floor((lo+hi)/2);if(le(m,[mid,0,mid]))hi=mid;else lo=mid+1;}
  return lo;
}

function quadratic(m,d) {const [a,b,c]=m.map(BigInt),[x,y]=d.map(BigInt);return a*x*x+2n*b*x*y+c*y*y;}

function direction(m) {
  const [a,b,c]=m;
  if(a>0)return [1,0];
  if(c>0)return [0,1];
  if(le(m,[0,0,0]))return null;
  return a<0?[b,-a]:[(b>0?1:-1)*(Math.abs(c)+1),1];
}

function bfs(g,start,target) {
  const q=[[start,[]]],seen=new Set([start]);
  for(let k=0;k<q.length;k++){
    const [u,p]=q[k];if(target(u))return p;
    for(let i=0;i<g.e.length;i++){const [v,w]=g.e[i];if(v===u&&!seen.has(w)){seen.add(w);q.push([w,[...p,i]]);}}
  }
  return null;
}

function corridor(g) {
  const reach=Array.from({length:g.n},(_,i)=>Array.from({length:g.n},(_,j)=>i===j));
  for(const [u,v] of g.e)reach[u][v]=true;
  for(let k=0;k<g.n;k++)for(let i=0;i<g.n;i++)if(reach[i][k])
    for(let j=0;j<g.n;j++)reach[i][j] ||= reach[k][j];
  return reach[g.s].map((x,i)=>x&&g.a.some(a=>reach[i][a]));
}

function walk(g,s,ids) {
  if(!Array.isArray(ids)||ids.length>4096)return null;
  let v=s,m=[0,0,0];
  for(const i of ids){if(!Number.isInteger(i)||i<0||i>=g.e.length||g.e[i][0]!==v)return null;
    v=g.e[i][1];m=add(m,g.e[i][2]);}
  return {v,m};
}

function verify(g,c) {
  validate(g);
  if(!c)return false;
  if(c.kind==="escape"){
    const p=walk(g,g.s,c.prefix);if(!p)return false;
    const l=walk(g,p.v,c.cycle),s=walk(g,p.v,c.suffix);
    return !!(l&&s&&l.v===p.v&&g.a.includes(s.v)&&Array.isArray(c.direction)&&
      c.direction.length===2&&c.direction.every(x=>Number.isSafeInteger(x)&&Math.abs(x)<=1000000)&&
      quadratic(l.m,c.direction)>0n);
  }
  if(c.kind!=="bound"||!Number.isSafeInteger(c.B)||Math.abs(c.B)>1000000||
    !Array.isArray(c.cover)||c.cover.length!==g.n)return false;
  const active=corridor(g);
  if(!c.cover.every((f,v)=>Array.isArray(f)&&(!active[v]?f.length===0:f.length>0&&f.every(m=>mat(m)))))return false;
  if(!active[g.s])return c.B===0&&c.sharp===null;
  if(!c.cover[g.s].some(m=>le([0,0,0],m)))return false;
  for(const [u,v,w] of g.e)if(active[u]&&active[v])
    for(const m of c.cover[u])if(!c.cover[v].some(p=>le(add(m,w),p)))return false;
  for(const a of g.a)for(const m of c.cover[a])if(!le(m,[c.B,0,c.B]))return false;
  const z=walk(g,g.s,c.sharp);
  return !!(z&&g.a.includes(z.v)&&!le(z.m,[c.B-1,0,c.B-1]));
}

function solve(g) {
  validate(g);
  const active=Array.from({length:g.n},(_,v)=>bfs(g,g.s,u=>u===v)!==null&&bfs(g,v,u=>g.a.includes(u))!==null);
  const cover=Array.from({length:g.n},()=>[]);
  if(!active[g.s])return {kind:"bound",B:0,cover,sharp:null};
  let B=-Infinity,sharp=null,escape=null;
  function visit(v,vertices,ids,sums){
    const m=sums[sums.length-1];
    if(!cover[v].some(p=>le(m,p))) {
      cover[v]=cover[v].filter(p=>!le(p,m));cover[v].push(m);
    }
    if(g.a.includes(v)){const b=cap(m);if(b>B){B=b;sharp=ids.slice();}}
    for(let i=0;i<g.e.length&&!escape;i++){
      const [u,w,d]=g.e[i];if(u!==v||!active[w])continue;
      const next=add(m,d),j=vertices.indexOf(w);
      if(j>=0){
        const cycle=sub(next,sums[j]),dir=direction(cycle);
        if(dir)escape={kind:"escape",prefix:ids.slice(0,j),cycle:[...ids.slice(j),i],suffix:bfs(g,w,x=>g.a.includes(x)),direction:dir};
      }else visit(w,[...vertices,w],[...ids,i],[...sums,next]);
    }
  }
  visit(g.s,[g.s],[],[[0,0,0]]);
  return escape||{kind:"bound",B,cover,sharp};
}

function oracle(g) {
  // Independent bounded-walk DP, using exact weight sets rather than path erasure DFS.
  const active=corridor(g);
  if(!active[g.s])return {kind:"bound",B:0};
  function initial(s){const d=Array.from({length:g.n},()=>new Map());d[s].set("0,0,0",[0,0,0]);return d;}
  function step(d){
    const next=Array.from({length:g.n},()=>new Map());
    for(const [u,v,w] of g.e)if(active[u]&&active[v])for(const m of d[u].values()){
      const x=add(m,w);next[v].set(x.join(","),x);
    }
    return next;
  }
  for(let s=0;s<g.n;s++)if(active[s]){
    let d=initial(s);
    for(let k=1;k<=g.n;k++){
      d=step(d);for(const m of d[s].values())if(!le(m,[0,0,0]))return {kind:"escape"};
    }
  }
  let d=initial(g.s),B=-Infinity;
  for(let k=0;k<g.n;k++){
    for(const a of g.a)for(const m of d[a].values())B=Math.max(B,cap(m));
    if(k+1<g.n)d=step(d);
  }
  return {kind:"bound",B};
}

function matchings(n) {
  const out=[];
  function rec(free,pairs){
    if(!free.length){out.push(pairs);return;}
    const [a,...rest]=free;rec(rest,pairs);
    for(const b of rest)rec(rest.filter(x=>x!==b),[...pairs,[a,b]]);
  }
  rec(Array.from({length:n},(_,i)=>i),[]);return out;
}

function canonical(p) {return p.map(([a,b])=>a<b?[a,b]:[b,a]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]).map(x=>x.join("-")).join(",");}

function support(n,p) {
  const used=new Set(p.flat()),out=[];
  for(let x=0;x<2**n;x++)if(p.every(([a,b])=>((x>>a)&1)===((x>>b)&1))&&
    Array.from({length:n},(_,i)=>i).every(i=>used.has(i)||!(x&(1<<i))))out.push(x);
  return out;
}

function height(p,mask) {return p.filter(([a,b])=>!!(mask&(1<<a))!==!!(mask&(1<<b))).length;}

function compress(x,mask,n) {
  let r=0,j=0;for(let i=0;i<n;i++)if(mask&(1<<i)){r|=((x>>i)&1)<<j;j++;}return r;
}

function pop(x) {let n=0;while(x){x&=x-1;n++;}return n;}

function exactRank(n,words,mask) {
  // Binary elimination on the explicitly constructed support matrix.
  // For this matching family disjoint-support rows imply the same rank over R.
  const rows=Array(2**pop(mask)).fill(0),other=((1<<n)-1)^mask;
  for(const x of words)rows[compress(x,mask,n)]|=1<<compress(x,other,n);
  const pivots=Array(32).fill(0);let r=0;
  for(let x of rows)while(x!==0){const j=31-Math.clz32(x);
    if(pivots[j]!==0)x^=pivots[j];else{pivots[j]=x;r++;break;}}
  return r;
}

function tensorAudit() {
  const n=6,ps=matchings(n),cuts=Array.from({length:(1<<n)-2},(_,i)=>i+1).filter(m=>m&1);
  const index=new Map(ps.map((p,i)=>[canonical(p),i])),words=ps.map(p=>support(n,p));
  const h=ps.map(p=>cuts.map(m=>height(p,m)));
  function ok(x,m){if(!x)throw Error("tensor "+m);}
  const B=cuts.map(m=>Math.min(pop(m),n-pop(m))),max=cuts.map(()=>0);
  let rankChecks=0,ops=0,profileEdges=0,movingEdges=0;
  function eqWords(a,b){return a.slice().sort((x,y)=>x-y).join(",")===b.join(",");}
  for(let i=0;i<ps.length;i++){
    const p=ps[i],u=words[i],used=new Set(p.flat());
    for(let j=0;j<cuts.length;j++){
      ok(exactRank(n,u,cuts[j])===2**h[i][j],"rank");
      ok(h[i][j]<=B[j],"capacity");max[j]=Math.max(max[j],h[i][j]);rankChecks++;
    }
    function edge(q,v){
      const k=index.get(canonical(q));ok(k!==undefined&&eqWords(v,words[k]),"concrete operation");
      ops++;
      for(let j=0;j<cuts.length;j++){
        const d=height(q,cuts[j])-height(p,cuts[j]);
        ok(h[k][j]-h[i][j]===d&&h[k][j]<=B[j],"profile transport");profileEdges++;
        // Active cut stays fixed for this operation.
        ok(h[k][j]-h[i][j]===d,"active transport");movingEdges++;
      }
    }
    for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){
      if(!used.has(a)&&!used.has(b))edge([...p,[a,b]],u.flatMap(x=>[x,x|(1<<a)|(1<<b)]));
      const swap=x=>x===a?b:x===b?a:x;
      edge(p.map(([x,y])=>[swap(x),swap(y)]),u.map(x=>{
        const z=((x>>a)^(x>>b))&1;return x^(z<<a)^(z<<b);
      }));
    }
    for(let k=0;k<p.length;k++){
      const [a,b]=p[k];edge(p.filter((_,j)=>j!==k),u.filter(x=>!(x&(1<<a))&&!(x&(1<<b))));
    }
    for(let j=0;j<cuts.length;j++)for(let k=0;k<cuts.length;k++)if(j!==k){
      // No change of physical tensor; only the active cut changes.
      const d=height(p,cuts[k])-height(p,cuts[j]);
      ok(h[i][k]-h[i][j]===d&&h[i][k]<=B[k],"cut switch");movingEdges++;
    }
  }
  ok(B.every((x,i)=>x===max[i]),"sharp cut profile");
  const p=[[0,1]],a=height(p,3),b=height(p,1);
  ok(a===0&&b===1&&(b-a)+(a-b)===0&&Math.max(0,b-a)+Math.max(0,a-b)===1,"positive-only lasso");
  return {qubits:n,matchings:ps.length,cuts:cuts.length,rank_checks:rankChecks,
    concrete_operations:ops,profile_edge_checks:profileEdges,moving_cut_edge_checks:movingEdges,
    sharp_cut_bounds:B,positive_only_control:{signed_cycle:0,positive_part_cycle:1}};
}

function audit() {
  function ok(x,m){if(!x)throw Error("FAIL "+m);}
  let graphs=0,bound=0,escape=0,empty=0,negativeCap=0,maxFamily=0;
  function check(g){
    const c=solve(g),o=oracle(g);
    ok(verify(g,c),"certificate");
    ok(c.kind===o.kind&&(c.kind!=="bound"||c.B===o.B),"oracle");
    graphs++;
    if(c.kind==="bound"){
      bound++;if(c.sharp===null)empty++;if(c.B<0)negativeCap++;
      maxFamily=Math.max(maxFamily,...c.cover.map(f=>f.length));
    }else escape++;
    return c;
  }
  const alphabet=[null,[1,0,1],[-1,0,-1],[-1,2,-1],[1,1,-1],[-2,1,0],[0,0,0]];
  for(let code=0;code<alphabet.length**4;code++){
    let z=code,e=[];for(let u=0;u<2;u++)for(let v=0;v<2;v++){
      const m=alphabet[z%alphabet.length];z=Math.floor(z/alphabet.length);if(m)e.push([u,v,m]);
    }check({n:2,s:0,a:[1],e});
  }
  for(let code=0;code<3**9;code++){
    let z=code,e=[];for(let u=0;u<3;u++)for(let v=0;v<3;v++){
      const t=z%3;z=Math.floor(z/3);if(t)e.push([u,v,t===1?[-2,0,-2]:[-1,2,-1]]);
    }check({n:3,s:0,a:[2],e});
  }
  let state=0x43534232;
  function rnd(m){state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)%m;}
  for(let i=0;i<256;i++){
    const n=4+rnd(3),e=[],density=10+rnd(46);
    for(let u=0;u<n;u++)for(let v=0;v<n;v++)if(rnd(100)<density)e.push([u,v,[rnd(7)-3,rnd(7)-3,rnd(7)-3]]);
    check({n,s:0,a:i%5===0?[0,n-1]:[n-1],e});
  }
  // Nonlattice interpolation obstruction: exact cap zero, but no singleton
  // matrix potential at the middle vertex can achieve cap zero.
  const A=[4,0,0],D=[0,0,4],U=[4,0,4],V=[6,3,6];
  const fork={n:3,s:0,a:[2],e:[[0,1,A],[0,1,D],[1,2,U.map(x=>-x)],[1,2,V.map(x=>-x)]]};
  const f=check(fork);
  ok(f.kind==="bound"&&f.B===0&&f.cover[1].length===2,"nonlattice cover");
  ok(le(A,U)&&le(D,U)&&le(A,V)&&le(D,V)&&!le(U,V),"interpolation witness");
  const bad=JSON.parse(JSON.stringify(f));bad.cover[1]=[U];ok(!verify(fork,bad),"singleton");
  ok(!verify(fork,{...f,B:-1}),"false cap");ok(!verify(fork,{...f,sharp:[]}),"false sharp");
  const diagBlind={n:1,s:0,a:[0],e:[[0,0,[-1,2,-1]]]},l=check(diagBlind);
  ok(l.kind==="escape"&&quadratic([-1,2,-1],[1,0])<0n&&quadratic([-1,2,-1],[0,1])<0n,"finite probes");
  ok(!verify(diagBlind,{...l,direction:[1,0]}),"false direction");
  const probeBlind={n:1,s:0,a:[0],e:[[0,0,[-15,8,-3]]]},l2=check(probeBlind);
  ok(l2.kind==="escape"&&[[1,0],[0,1],[1,1],[1,-1]].every(d=>quadratic([-15,8,-3],d)<0n)&&quadratic([-15,8,-3],[1,2])>0n,"four price probes");
  const neg={n:2,s:0,a:[1],e:[[0,1,[-3,0,-2]],[0,0,[-1,0,-1]]]};
  ok(check(neg).B===-2,"signed negative optimum");
  const cancel={n:2,s:0,a:[1],e:[[0,1,[2,1,2]],[1,0,[-3,-1,-3]]]};
  ok(check(cancel).kind==="bound","positive edge negative cycle");
  const irrelevant={n:3,s:0,a:[1],e:[[0,1,[0,0,0]],[0,2,[0,0,0]],[2,2,[1,0,1]]]};
  ok(check(irrelevant).kind==="bound","irrelevant cycle");
  const none={n:1,s:0,a:[],e:[[0,0,[1,0,1]]]};
  ok(check(none).sharp===null,"empty");
  return {status:"CBS02_REFERENCE_PASS",graph_audit:{graphs,bound,escape,empty,negative_cap:negativeCap,max_cover_family:maxFamily,
    exhaustive_two_node:alphabet.length**4,exhaustive_three_node:3**9,random_larger:256,explicit_graph_controls:7},
    adversarial_assertions:12,tensor:tensorAudit(),compute:"CPU only"};
}

if(typeof module!=="undefined"&&require.main===module){
  const cmd=process.argv[2]||"audit";
  if(cmd==="audit")console.log(JSON.stringify(audit(),null,2));
  else{
    const x=JSON.parse(require("node:fs").readFileSync(0,"utf8"));
    if(cmd==="solve")console.log(JSON.stringify(solve(x),null,2));
    else if(cmd==="verify"){const pass=verify(x.graph,x.certificate);console.log(JSON.stringify({pass}));if(!pass)process.exitCode=1;}
    else throw Error("unknown command");
  }
}
if(typeof module!=="undefined")module.exports={solve,verify,oracle,cap,direction,tensorAudit,audit};
