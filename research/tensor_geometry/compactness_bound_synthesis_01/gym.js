"use strict";
// CBS-01: deterministic finite-state bound synthesis. See README.md.
function validate(g) {
  if (!g || !Number.isInteger(g.n) || g.n < 1 || g.n > 64 ||
      !Number.isInteger(g.s) || g.s < 0 || g.s >= g.n ||
      !Array.isArray(g.a) || g.a.length !== new Set(g.a).size ||
      !g.a.every(v => Number.isInteger(v) && v >= 0 && v < g.n) ||
      !Array.isArray(g.e) || g.e.length > 4096 ||
      !g.e.every(e => Array.isArray(e) && e.length === 3 &&
        e.every(Number.isInteger) && e[0] >= 0 && e[0] < g.n &&
        e[1] >= 0 && e[1] < g.n && e[2] >= 0 && e[2] <= 1000000))
    throw Error("invalid graph");
}

function closure(g) {
  const r = Array.from({length:g.n}, (_,u) =>
    Array.from({length:g.n}, (_,v) => u === v));
  for (const [u,v] of g.e) r[u][v] = true;
  for (let k=0;k<g.n;k++) for(let u=0;u<g.n;u++)
    if(r[u][k]) for(let v=0;v<g.n;v++) r[u][v] ||= r[k][v];
  return r;
}

function corridor(g) {
  const r = closure(g);
  return Array.from({length:g.n},(_,v) =>
    r[g.s][v] && g.a.some(a=>r[v][a]));
}

function walk(g, start, ids) {
  if (!Array.isArray(ids) || ids.length > 1000000) return null;
  let v=start,w=0;
  for (const i of ids) {
    if (!Number.isInteger(i) || i<0 || i>=g.e.length || g.e[i][0]!==v)
      return null;
    v=g.e[i][1]; w+=g.e[i][2];
  }
  return {v,w};
}

function checkBound(g,c) {
  validate(g);
  if (!c || c.kind!=="bound" || !Number.isSafeInteger(c.B) || c.B<0 ||
      !Array.isArray(c.p) || c.p.length!==g.n) return false;
  const active=corridor(g);
  if(!active.some(Boolean)) return c.B===0 && c.p.every(p=>p===null);
  if(c.p[g.s]!==0) return false;
  for(let v=0;v<g.n;v++) {
    const p=c.p[v];
    if(active[v] ? (!Number.isSafeInteger(p)||p<0||p>c.B) : p!==null) return false;
  }
  for(const [u,v,w] of g.e)
    if(active[u]&&active[v]&&c.p[v]-c.p[u]<w) return false;
  return true;
}

function verify(g,c) {
  validate(g);
  if(!c) return false;
  if(c.kind==="bound") {
    if(!checkBound(g,c)) return false;
    if(c.p.every(p=>p===null)) return c.witness===null;
    const z=walk(g,g.s,c.witness);
    return z!==null && g.a.includes(z.v) && z.w===c.B;
  }
  if(c.kind==="escape") {
    const x=walk(g,g.s,c.prefix);
    if(!x) return false;
    const y=walk(g,x.v,c.cycle);
    if(!y || y.v!==x.v || y.w<=0) return false;
    const z=walk(g,x.v,c.suffix);
    return z!==null && g.a.includes(z.v);
  }
  return false;
}

function path(g,start,target) {
  const seen=new Set([start]),q=[[start,[]]];
  for(let k=0;k<q.length;k++) {
    const [u,p]=q[k];
    if(target(u)) return p;
    for(let i=0;i<g.e.length;i++) {
      const [v,w]=g.e[i];
      if(v===u&&!seen.has(w)) { seen.add(w);q.push([w,[...p,i]]); }
    }
  }
  return null;
}

function solve(g) {
  validate(g);
  // Solver uses BFS rather than the verifier's transitive closure.
  const active=Array.from({length:g.n},(_,v)=>
    path(g,g.s,u=>u===v)!==null && path(g,v,u=>g.a.includes(u))!==null);
  if(!active.some(Boolean)) return {kind:"bound",B:0,p:Array(g.n).fill(null),witness:null};
  for(let i=0;i<g.e.length;i++) {
    const [u,v,w]=g.e[i];
    if(w===0||!active[u]||!active[v]) continue;
    const ret=path(g,v,x=>x===u);
    if(ret!==null) return {kind:"escape",prefix:path(g,g.s,x=>x===u),
      cycle:[i,...ret],suffix:path(g,u,x=>g.a.includes(x))};
  }
  let p=Array(g.n).fill(null),paths=Array(g.n).fill(null);
  p[g.s]=0; paths[g.s]=[];
  for(let k=0;k<g.n-1;k++) {
    const next=p.slice(),np=paths.slice();
    for(let i=0;i<g.e.length;i++) {
      const [u,v,w]=g.e[i];
      if(active[u]&&active[v]&&p[u]!==null&&(next[v]===null||next[v]<p[u]+w)) {
        next[v]=p[u]+w; np[v]=[...paths[u],i];
      }
    }
    p=next; paths=np;
  }
  let a=g.a.find(v=>p[v]!==null);
  for(const v of g.a) if(p[v]!==null&&p[v]>p[a]) a=v;
  return {kind:"bound",B:p[a],p,witness:paths[a]};
}

function enumerateBound(g,maxB=8,maxTrials=100000) {
  validate(g);
  if(!Number.isSafeInteger(maxB)||maxB<0||!Number.isSafeInteger(maxTrials)||maxTrials<1)
    throw Error("invalid search limits");
  const active=corridor(g);
  const vs=Array.from({length:g.n},(_,i)=>i).filter(v=>active[v]&&v!==g.s);
  let trials=0;
  for(let B=0;B<=maxB;B++) {
    const p=Array(g.n).fill(null);
    if(active[g.s]) p[g.s]=0;
    function visit(k) {
      if(trials>=maxTrials) return null;
      if(k===vs.length) {
        trials++;
        const c={kind:"bound",B,p:p.slice()};
        return checkBound(g,c)?c:null;
      }
      for(let x=0;x<=B&&trials<maxTrials;x++) {
        p[vs[k]]=x;
        const c=visit(k+1); if(c) return c;
      }
      return null;
    }
    const c=visit(0);
    if(c) return {status:"CERTIFIED_BOUND",trials,certificate:c};
    if(trials>=maxTrials) break;
  }
  return {status:"UNKNOWN",trials};
}

function rankCut(k,forget=false) {
  if(!Number.isInteger(k)||k<0||k>62) throw Error("invalid k");
  const e=[];
  for(let v=0;v<=k;v++) {
    e.push([v,v,0]);
    if(v<k) e.push([v,v+1,1]);
  }
  if(forget) e.push(k===0?[0,0,1]:[k,0,0]);
  return {n:k+1,s:0,a:Array.from({length:k+1},(_,v)=>v),e};
}

function oracle(g) {
  // For nonnegative weights, a finite optimum is attained by a simple path.
  // A positive cycle on a corridor can be pumped beyond (n-1)*maxWeight.
  // Repeat it enough times, using a finite DP horizon that guarantees this.
  const W=Math.max(0,...g.e.map(e=>e[2]));
  const limit=(g.n-1)*W;
  const horizon=2*(g.n-1)+g.n*(limit+1);
  if(horizon>10000) throw Error("oracle horizon too large");
  let d=Array(g.n).fill(-1); d[g.s]=0;
  let best=g.a.includes(g.s)?0:-1;
  for(let k=0;k<horizon;k++) {
    const next=d.slice();
    for(const [u,v,w] of g.e) if(d[u]>=0) next[v]=Math.max(next[v],d[u]+w);
    d=next;
    for(const a of g.a) best=Math.max(best,d[a]);
    if(best>limit) return {kind:"escape"};
  }
  return {kind:"bound",B:Math.max(0,best)};
}

function tasks() {
  let state=0x43534231;
  function rnd(m) {
    state^=state<<13;state^=state>>>17;state^=state<<5;
    return (state>>>0)%m;
  }
  const out=[],seen=new Set();
  for(const [split,count] of [["train",128],["dev",64],["test",64]]) {
    let made=0;
    const quotas={empty:count/4,reachable:count/4,escape:count/2};
    for(let attempts=0;made<count;attempts++) {
      if(attempts>=200000) throw Error("corpus generation exhausted");
      const n=split==="train"?2+rnd(3):split==="dev"?5:6;
      const s=0,a=[n-1],e=[];
      const density=8+rnd(81);
      for(let u=0;u<n;u++) for(let v=0;v<n;v++)
        if(rnd(100)<density) e.push([u,v,rnd(3)]);
      const g={n,s,a,e},key=JSON.stringify(g);
      if(seen.has(key)) continue;
      const c=solve(g);
      const category=c.kind==="escape"?"escape":c.witness===null?"empty":"reachable";
      if(quotas[category]===0) continue;
      quotas[category]--; seen.add(key);
      const t={id:split+"-"+String(made).padStart(3,"0"),split,graph:g};
      if(split==="train") t.certificate=c;
      out.push(t); made++;
    }
  }
  return out;
}

function audit() {
  function ok(x,label) {if(!x) throw Error("FAIL: "+label);}
  let finite=0,escape=0,disconnected=0,enumChecks=0;
  for(let code=0;code<3**9;code++) {
    let z=code,e=[];
    for(let u=0;u<3;u++) for(let v=0;v<3;v++) {
      const t=z%3;z=Math.floor(z/3);if(t) e.push([u,v,t-1]);
    }
    const g={n:3,s:0,a:[2],e};
    const c=solve(g),o=oracle(g);
    ok(verify(g,c),"certificate "+code);
    ok(c.kind===o.kind&&(c.kind!=="bound"||c.B===o.B),"oracle "+code);
    if(c.kind==="bound"){finite++;if(c.witness===null)disconnected++;}else escape++;
    // Dovetailing on every 97th instance, including negative controls.
    if(code%97===0) {
      const b=enumerateBound(g,2,10000);
      ok(c.kind==="bound"?b.status==="CERTIFIED_BOUND"&&b.certificate.B===c.B:
        b.status==="UNKNOWN","enumerator "+code);
      enumChecks++;
    }
  }
  let tensorChecks=0;
  for(let k=0;k<=12;k++) {
    const g=rankCut(k),c=solve(g);
    ok(verify(g,c)&&c.kind==="bound"&&c.B===k,"rank-cut "+k);
    const f=rankCut(k,true),l=solve(f);
    ok(verify(f,l)&&l.kind==="escape","rank-forget "+k);
    tensorChecks+=2;
  }
  const g=rankCut(2),c=solve(g),bad=JSON.parse(JSON.stringify(c));
  bad.p[1]=0;ok(!verify(g,bad),"forged potential");
  ok(!verify(g,{...c,B:1}),"forged bound");
  ok(!verify(g,{...c,witness:[]}),"forged sharpness");
  ok(!verify(g,{kind:"escape",prefix:[],cycle:[0],suffix:[]}),"zero cycle");
  ok(!verify(g,{kind:"escape",prefix:[],cycle:[999],suffix:[]}),"forged edge");
  ok(enumerateBound(rankCut(3),8,1).status==="UNKNOWN","budget exhaustion");
  const parallel={n:2,s:0,a:[0,1],e:[[0,1,1],[0,1,3],[1,1,0]]};
  ok(verify(parallel,solve(parallel))&&solve(parallel).B===3,"parallel edges and accepts");
  const empty={n:1,s:0,a:[],e:[[0,0,1]]};
  ok(verify(empty,solve(empty))&&solve(empty).witness===null,"empty acceptance");
  const corpus=tasks(),counts={train:{bound:0,escape:0},dev:{bound:0,escape:0},test:{bound:0,escape:0}};
  for(const t of corpus) {
    const x=solve(t.graph),o=oracle(t.graph);
    ok(verify(t.graph,x)&&x.kind===o.kind&&(x.kind!=="bound"||x.B===o.B),"corpus "+t.id);
    counts[t.split][x.kind]++; if(x.kind==="bound") counts[t.split][x.witness===null?"empty":"reachable"]=(counts[t.split][x.witness===null?"empty":"reachable"]||0)+1;
  }
  return {status:"CBS01_REFERENCE_PASS",exhaustive:{graphs:3**9,finite,escape,disconnected},
    enumerator_checks:enumChecks,rank_cut_checks:tensorChecks,adversarial_checks:8,
    corpus:{total:corpus.length,counts},compute:"CPU, no external solver or hardware"};
}

if (typeof module !== "undefined" && require.main === module) {
  const cmd=process.argv[2]||"audit";
  if(cmd==="audit") console.log(JSON.stringify(audit(),null,2));
  else if(cmd==="dataset") console.log(JSON.stringify(tasks(),null,2));
  else {
    const input=JSON.parse(require("node:fs").readFileSync(0,"utf8"));
    if(cmd==="solve") console.log(JSON.stringify(solve(input),null,2));
    else if(cmd==="verify") { const pass=verify(input.graph,input.certificate); console.log(JSON.stringify({pass})); if(!pass) process.exitCode=1; }
    else if(cmd==="enumerate") console.log(JSON.stringify(enumerateBound(input.graph,input.maxB,input.maxTrials),null,2));
    else throw Error("unknown command");
  }
}
if (typeof module !== "undefined") module.exports={solve,verify,checkBound,enumerateBound,rankCut,tasks,audit};
