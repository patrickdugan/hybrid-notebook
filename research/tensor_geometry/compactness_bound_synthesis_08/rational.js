"use strict";
// CBS-08: exact rational inverse maintenance; matrix work counts exclude certificate audits and RHS evaluation.
function ok(x,m){if(!x)throw Error("FAIL "+m);}

function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){const t=a%b;a=b;b=t;}return a;}

function R(n,d=1n){n=BigInt(n);d=BigInt(d);ok(d!==0n,"zero denominator");if(d<0n){n=-n;d=-d;}const g=gcd(n,d);return [n/g,d/g];}

function add(a,b){return R(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);}

function sub(a,b){return R(a[0]*b[1]-b[0]*a[1],a[1]*b[1]);}

function mul(a,b){return R(a[0]*b[0],a[1]*b[1]);}

function div(a,b){return R(a[0]*b[1],a[1]*b[0]);}

function cmp(a,b){const v=a[0]*b[1]-b[0]*a[1];return v<0n?-1:v>0n?1:0;}

function fmt(a){return a[1]===1n?String(a[0]):a[0]+"/"+a[1];}

function parse(s){const [a,b="1"]=s.split("/");return R(a,b);}

function sum(xs){return xs.reduce(add,R(0));}

function dot(a,b){return sum(a.map((v,i)=>mul(v,b[i])));}

function eqvec(a,b){return a.length===b.length&&a.every((v,i)=>cmp(v,b[i])===0);}

function eqmat(a,b){return a.length===b.length&&a.every((v,i)=>eqvec(v,b[i]));}

function validate(g){
  ok(Number.isInteger(g.n)&&g.n>=2&&g.n<=32&&Number.isInteger(g.start)&&g.start>=0&&g.start<g.n-1&&g.actions.length===g.n&&g.actions[g.n-1].length===0,"graph");
  for(let u=0;u<g.n-1;u++){
    ok(g.actions[u].length>0&&g.actions[u].length<=1000,"actions");
    for(const a of g.actions[u]){
      ok(Number.isSafeInteger(a.c)&&a.c>=1&&a.c<=1000&&Number.isSafeInteger(a.d)&&a.d>=1&&a.d<=1024&&a.out.length>0,"fee/probability");
      ok(a.out.every(x=>Array.isArray(x)&&x.length===2&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<g.n&&Number.isInteger(x[1])&&x[1]>0)&&a.out.reduce((s,x)=>s+x[1],0)===a.d,"mass");
    }
  }
}

function actionRow(g,a){
  const w=Array(g.n-1).fill(0);for(const [v,p] of a.out)if(v<g.n-1)w[v]+=p;
  return w.map(x=>R(x,a.d));
}

function avalue(g,a,L){return add(R(a.c),sum(a.out.map(([v,w])=>mul(R(w,a.d),L[v]))));}

function supportSeed(g,allowed=null){
  const terminal=g.n-1,pi=Array(g.n).fill(-1),seen=new Set([terminal]),order=[];
  let changed=true;
  while(changed){changed=false;
    for(let u=0;u<terminal;u++)if(!seen.has(u)){
      const candidates=allowed?allowed[u]:g.actions[u].map((_,i)=>i);
      const a=candidates.find(i=>g.actions[u][i].out.some(([v])=>seen.has(v)));
      if(a!==undefined){seen.add(u);pi[u]=a;order.push(u);changed=true;}
    }
  }
  return {pi,order,bad:Array.from({length:terminal},(_,i)=>i).filter(i=>!seen.has(i)),proper:seen.size===g.n};
}

function chosenSupport(g,pi){return supportSeed(g,pi.slice(0,-1).map(a=>[a]));}

function rowProper(rows){
  const n=rows.length,seen=new Set();let change=true;
  while(change){change=false;for(let i=0;i<n;i++)if(!seen.has(i)&&(cmp(sum(rows[i]),R(1))<0||rows[i].some((p,j)=>p[0]>0n&&seen.has(j)))){seen.add(i);change=true;}}
  return seen.size===n;
}

function meter(sparse=false){return {add_sub:0,multiply:0,divide:0,inversions:0,row_updates:0,clones:0,rhs_only:0,unchanged:0,...(sparse?{sparse:true}:{})};}

function ma(a,b,m){if(m.sparse){if(a[0]===0n)return b;if(b[0]===0n)return a;}m.add_sub++;return add(a,b);}

function ms(a,b,m){if(m.sparse){if(b[0]===0n)return a;if(a[0]===0n)return [-b[0],b[1]];}m.add_sub++;return sub(a,b);}

function mm(a,b,m){if(m.sparse){if(a[0]===0n||b[0]===0n)return R(0);if(a[0]===a[1])return b;if(b[0]===b[1])return a;}m.multiply++;return mul(a,b);}

function md(a,b,m){ok(b[0]!==0n,"division");if(m.sparse){if(a[0]===0n)return R(0);if(b[0]===b[1])return a;}m.divide++;return div(a,b);}

function mt(a,b,m){let x=R(0);for(let i=0;i<a.length;i++)x=ma(x,mm(a[i],b[i],m),m);return x;}

function inverse(rows,m){
  const n=rows.length,A=rows.map((r,i)=>[...r.map((p,j)=>ms(R(Number(i===j)),p,m)),...Array.from({length:n},(_,j)=>R(Number(i===j)))]);
  m.inversions++;
  for(let j=0;j<n;j++){
    const k=A.findIndex((r,i)=>i>=j&&r[j][0]!==0n);ok(k>=0,"singular policy matrix");
    [A[k],A[j]]=[A[j],A[k]];
    const d=A[j][j];for(let l=j;l<2*n;l++)A[j][l]=md(A[j][l],d,m);
    for(let i=0;i<n;i++)if(i!==j&&A[i][j][0]!==0n){
      const p=A[i][j];for(let l=j;l<2*n;l++)A[i][l]=ms(A[i][l],mm(p,A[j][l],m),m);
    }
  }
  return A.map(r=>r.slice(n));
}

function buildCache(g,pi,m){
  const rows=pi.slice(0,-1).map((a,i)=>actionRow(g,g.actions[i][a])),c=pi.slice(0,-1).map((a,i)=>g.actions[i][a].c);
  ok(rowProper(rows),"proper cache seed");
  return {rows,c,F:inverse(rows,m)};
}

function updateRow(cache,i,row,c,m){
  const {rows,F}=cache,n=rows.length;
  ok(row.length===n&&row.every(x=>cmp(x,R(0))>=0)&&cmp(sum(row),R(1))<=0,"row valid");
  if(eqvec(rows[i],row)){if(cache.c[i]===c)m.unchanged++;else m.rhs_only++;cache.c[i]=c;return {den:"1",changed:false};}
  const v=rows[i].map((p,j)=>ms(p,row[j],m)),col=F.map(r=>r[i]),right=Array.from({length:n},(_,j)=>mt(v,F.map(r=>r[j]),m));
  const den=ma(R(1),right[i],m);
  if(den[0]===0n)return {singular:true};
  const scaled=col.map(x=>md(x,den,m));
  const next=F.map((r,j)=>r.map((x,k)=>ms(x,mm(scaled[j],right[k],m),m)));
  cache.F=next;rows[i]=row;cache.c[i]=c;m.row_updates++;
  return {den:fmt(den),changed:true};
}

function appendClone(cache,parent,m){
  const n=cache.rows.length,row=cache.rows[parent].slice(),F=cache.F;
  // A clone starts with the parent's old selected action, pointing only
  // into the old graph, so the expanded policy is automatically proper.
  const bottom=Array.from({length:n},(_,j)=>mt(row,F.map(r=>r[j]),m));
  cache.rows=cache.rows.map(r=>[...r,R(0)]);cache.rows.push([...row,R(0)]);
  cache.F=F.map(r=>[...r,R(0)]);cache.F.push([...bottom,R(1)]);
  cache.c.push(cache.c[parent]);m.clones++;
}

function migrate(cache,g,pi,order,m){
  const details=[];
  for(const i of order){
    const a=g.actions[i][pi[i]],x=updateRow(cache,i,actionRow(g,a),a.c,m);
    ok(!x.singular&&rowProper(cache.rows),"safe migration proper");
    if(x.changed)details.push({state:i,den:x.den});
  }
  return details;
}

function values(cache,start){
  const n=cache.rows.length,U=cache.F.map(r=>dot(r,cache.c.map(x=>R(x)))),W=cache.F.map(sum),d=cache.F[start].slice();
  for(let i=0;i<n;i++){
    ok(cmp(U[i],add(R(cache.c[i]),dot(cache.rows[i],U)))===0&&cmp(W[i],add(R(1),dot(cache.rows[i],W)))===0,"cost/duration equations");
    ok(cmp(d[i],R(0))>=0&&cmp(W[i],R(1))>=0,"nonnegative occupation");
    const flow=add(R(Number(i===start)),dot(d,cache.rows.map(r=>r[i])));
    ok(cmp(d[i],flow)===0,"occupancy equation");
  }
  ok(cmp(sum(d),W[start])===0,"occupation total");
  return {U:[...U,R(0)],W:[...W,R(0)],d};
}

function fullAudit(cache,m){
  const f=inverse(cache.rows,m);ok(eqmat(f,cache.F),"exact inverse parity");
}

function optimize(g,cache,work,full){
  validate(g);const seed=supportSeed(g);
  ok(seed.proper,"no all-state proper seed");
  let pi=seed.pi.slice(),migrations=[];
  if(!cache)cache=buildCache(g,pi,work);
  else migrations=migrate(cache,g,pi,seed.order,work);
  fullAudit(cache,full);
  const trace=[],seen=new Set();
  for(;;){
    const key=pi.join(",");ok(!seen.has(key),"policy iteration repeat");seen.add(key);
    const v=values(cache,g.start),next=pi.slice();let count=0;
    for(let i=0;i<g.n-1;i++){
      let best=v.U[i];
      for(let j=0;j<g.actions[i].length;j++){
        const x=avalue(g,g.actions[i][j],v.U);
        if(cmp(x,best)<0){next[i]=j;best=x;}
      }
      if(next[i]!==pi[i])count++;
    }
    trace.push({root:fmt(v.U[g.start]),changes:count});
    if(!count)return {cache,pi,...v,trace,migrations};
    // Every intermediate subset of strict improvements has old U as a
    // positive drift witness. Thus any row order is nonsingular here.
    for(let i=0;i<g.n-1;i++)if(next[i]!==pi[i]){
      const a=g.actions[i][next[i]],r=updateRow(cache,i,actionRow(g,a),a.c,work);
      ok(!r.singular&&rowProper(cache.rows),"strict improvement proper");
    }
    fullAudit(cache,full);
    const improved=values(cache,g.start);
    ok(improved.U.every((x,i)=>cmp(x,v.U[i])<=0)&&next.some((x,i)=>x!==pi[i]&&cmp(improved.U[i],v.U[i])<0),"strict policy improvement");
    pi=next;
  }
}

function ops(m){return m.add_sub+m.multiply+m.divide;}

function controls(){
  const g={n:3,start:0,actions:[
    [{c:1,d:1,out:[[2,1]]},{c:1,d:1,out:[[1,1]]}],
    [{c:1,d:1,out:[[0,1]]},{c:1,d:1,out:[[2,1]]}],[]]};
  const work=meter(),full=meter(),cache=buildCache(g,[0,0,-1],work);
  const before=cache.F.map(r=>r.map(fmt));
  const bad=updateRow(cache,0,actionRow(g,g.actions[0][1]),1,work);
  ok(bad.singular&&JSON.stringify(cache.F.map(r=>r.map(fmt)))===JSON.stringify(before),"singular update atomic");
  const target=[1,1,-1],s=chosenSupport(g,target);
  ok(s.proper&&s.order.join(",")==="1,0","safe target ordering");
  const migrated=migrate(cache,g,target,s.order,work);fullAudit(cache,full);
  const v=values(cache,0);
  ok(v.U.map(fmt).join(",")==="2,1,0","migration value");
  appendClone(cache,0,work);fullAudit(cache,full);ok(rowProper(cache.rows),"clone proper");
  return {unsafe_first_row_denominator:"0",safe_order:s.order,migrated,values:v.U.map(fmt),clone_inverse:cache.F.map(r=>r.map(fmt)),work,full};
}
if(typeof module!=="undefined")module.exports={ok,gcd,R,add,sub,mul,div,cmp,fmt,parse,sum,dot,eqvec,eqmat,validate,actionRow,avalue,supportSeed,chosenSupport,rowProper,meter,ma,ms,mm,md,mt,inverse,buildCache,updateRow,appendClone,migrate,values,fullAudit,optimize,ops,controls};
