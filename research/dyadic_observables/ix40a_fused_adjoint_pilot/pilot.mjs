// IX-40a generic exact-integer adjoint prototype; no oracle, recovery predicate or key material.
function insist(ok,msg){if(!ok)throw Error(msg);}

function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x;};}

function prepare(L,dirs,queries){
  insist(Number.isSafeInteger(L)&&L>=2&&L<=512&&(L&(L-1))===0,"grid");
  insist(dirs.length>0&&dirs.length<=1600&&queries.length>0&&queries.length<=8,"caps");
  let B=0n;
  for(const d of dirs){
    const {M,a,b,c}=d;
    insist(Number.isSafeInteger(M)&&M>=2&&M<=L&&(M&(M-1))===0&&Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&a>=0&&b>=0&&a<M&&b<M&&((a|b)&1)&&c.length===M,"direction");
    let m=0n;for(const v of c){insist(Number.isSafeInteger(v),"coefficient");let q=BigInt(v);if(q<0n)q=-q;if(q>m)m=q;}B+=m;
  }
  let H=1;
  for(const q of queries){insist(q.sign===1||q.sign===-1,"sign");insist(q.cells.length<=L*L,"mass");let seen=new Set();for(const i of q.cells){insist(Number.isSafeInteger(i)&&i>=0&&i<L*L&&!seen.has(i),"cell");seen.add(i);}H=Math.max(H,q.cells.length);}
  insist(B*BigInt(H)<=BigInt(Number.MAX_SAFE_INTEGER),"integer guard");
  return B.toString();
}

function invOdd(u,M){for(let i=1;i<M;i+=2)if((u*i&(M-1))===1)return i;throw Error("inverse");}

function makeGroups(dirs,w){
  const groups=new Map();
  for(const d of dirs){
    const {M,a,b,c}=d,chart=(a&1)?0:1,u=chart?b:a,v=chart?a:b,t=(v*invOdd(u,M))&(M-1),key=M+":"+chart;
    if(!groups.has(key))groups.set(key,{M,chart,coeff:new Map()});
    const g=groups.get(key);if(!g.coeff.has(t))g.coeff.set(t,new Float64Array(M));
    const dest=g.coeff.get(t);
    for(let r=0;r<M;r++){dest[r]+=c[(u*r)&(M-1)];w.normalize++;}
  }
  return [...groups.values()];
}

function back(N,coeff,w){
  w.nodes++;const out=new Float64Array(N*N);
  if(N<=4){
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      let z=0;for(const [t,c] of coeff){z+=c[(x+t*y)&(N-1)];w.leaf++;}
      out[x+N*y]=z;
    }
    return out;
  }
  const H=N/2;
  for(let f=0;f<2;f++)for(let e=0;e<2;e++){
    const child=new Map();
    for(const [t,c] of coeff){
      const v=t&(H-1);if(!child.has(v))child.set(v,new Float64Array(H));
      const a=child.get(v);
      for(let r=0;r<H;r++){a[r]+=c[(2*r+e+t*f)&(N-1)];w.pullback++;}
    }
    const g=back(H,child,w);
    for(let y=0;y<H;y++)for(let x=0;x<H;x++){out[2*x+e+N*(2*y+f)]=g[x+H*y];w.scatter++;}
  }
  return out;
}

function fused(L,dirs,queries){
  const guard=prepare(L,dirs,queries),w={normalize:0,pullback:0,leaf:0,scatter:0,query:0,nodes:0,fields:0};
  const groups=makeGroups(dirs,w);
  for(const g of groups){g.field=back(g.M,g.coeff,w);w.fields+=g.field.length;}
  const values=queries.map(q=>{let z=0;for(const i of q.cells){let x=i%L,y=Math.floor(i/L);for(const g of groups){const X=(g.chart?y:x)&(g.M-1),Y=(g.chart?x:y)&(g.M-1);z+=g.field[X+g.M*Y];w.query++;}}return BigInt(q.sign*z);});
  return {guard,values,w,groups};
}

function histogramReference(L,dirs,q){
  let z=0n;for(const d of dirs){const h=new Int32Array(d.M);for(const i of q.cells){const x=i%L,y=Math.floor(i/L);h[(d.a*x+d.b*y)&(d.M-1)]++;}for(let r=0;r<d.M;r++)z+=BigInt(h[r])*BigInt(d.c[r]);}return BigInt(q.sign)*z;
}

function pointReference(L,dirs,q){
  let z=0;for(const i of q.cells){const x=i%L,y=Math.floor(i/L);for(const d of dirs)z+=d.c[(d.a*x+d.b*y)&(d.M-1)];}return BigInt(q.sign*z);
}

function primitive(M){const v=[];for(let t=0;t<M;t++)v.push([M,1,t]);for(let t=0;t<M;t+=2)v.push([M,t,1]);return v;}

function fixture(L,shape,geom,seed,horizon){
  const next=rng(seed);let ds=[];
  if(shape==="full")ds=primitive(L);
  if(shape==="few"){const p=primitive(L);for(let k=0;k<Math.min(8,p.length);k++){const i=(next()>>>8)%p.length;ds.push(p.splice(i,1)[0]);}}
  if(shape==="cluster"){for(let t=0;t<L;t+=4)ds.push([L,1,t]);}
  if(shape==="mixed"){for(let M=2;M<=L;M*=2)ds.push(...primitive(M));}
  const dirs=ds.map(([M,a,b])=>{const u=1+2*((next()>>>8)%(M/2));return {M,a:(a*u)&(M-1),b:(b*u)&(M-1),c:Array.from({length:M},()=>((next()>>>8)%65)-32)};});
  if(dirs.length>1){const d=dirs[0];dirs.push({M:d.M,a:d.a,b:d.b,c:d.c.map(x=>-x)});}
  const queries=[];
  for(let j=0;j<horizon;j++){let cells=[];const ox=(next()>>>8)%L,oy=(next()>>>8)%L;
    if(geom==="dense"){for(let i=0;i<L*L;i++)if((next()>>>24)<128)cells.push(i);}
    if(geom==="rectangle"){for(let y=0;y<L/2;y++)for(let x=0;x<L/2;x++)cells.push(((x+ox)&(L-1))+L*((y+oy)&(L-1)));}
    if(geom==="sparse"){const s=new Set();while(s.size<L)s.add((next()>>>8)%(L*L));cells=[...s];}
    queries.push({cells,sign:j%2?-1:1});
  }
  return {L,dirs,queries};
}

function test(){
  const cases=[];for(const L of [8,16,32,64])for(const [si,shape] of ["full","few","cluster","mixed"].entries())for(const [gi,geom] of ["dense","rectangle","sparse"].entries())cases.push({shape,geom,...fixture(L,shape,geom,400923+101*L+31*si+17*gi,[1,2,4,8][(si+gi+Math.log2(L))%4])});
  for(const shape of ["full","few"])cases.push({shape,geom:"dense",...fixture(128,shape,"dense",401113+(shape==="few"?1:0),2)});
  cases.push({shape:"edge",geom:"empty",L:8,dirs:[{M:2,a:1,b:1,c:[0,-7]},{M:8,a:2,b:3,c:[0,1,2,3,4,5,6,7]}],queries:[{cells:[],sign:1},{cells:[0,1,8,63],sign:-1}]});
  const report={cases:0,queries:0,point_checks:0,cell_checks:0,guard_rejections:0,by_shape:{},rows:[]};
  for(const k of cases){const {L,dirs,queries,shape,geom}=k;const f=fused(L,dirs,queries);report.cases++;let direct=0;
    for(let i=0;i<queries.length;i++){const q=queries[i],r=histogramReference(L,dirs,q);insist(f.values[i]===r,"histogram parity");insist(pointReference(L,dirs,q)===r,"point parity");direct+=q.cells.length*dirs.length;report.queries++;report.point_checks++;}
    if(L<=16){for(let i=0;i<L*L;i++){let x=i%L,y=Math.floor(i/L),z=0;for(const g of f.groups){const X=(g.chart?y:x)&(g.M-1),Y=(g.chart?x:y)&(g.M-1);z+=g.field[X+g.M*Y];}insist(BigInt(z)===histogramReference(L,dirs,{cells:[i],sign:1}),"cell parity");report.cell_checks++;}}
    const {normalize,pullback,leaf,scatter,query}=f.w,work=normalize+pullback+leaf+scatter+query;const b=report.by_shape[shape]??{cases:0,direct:0,fused:0,wins:0};b.cases++;b.direct+=direct;b.fused+=work;b.wins+=Number(work<direct);report.by_shape[shape]=b;report.rows.push({L,shape,geom,horizon:queries.length,direct,fused:work,...f.w});
  }
  for(const [dirs,queries] of [[[{M:2,a:1,b:0,c:[Number.MAX_SAFE_INTEGER,0]}],[{cells:[0,1],sign:1}]],[ [{M:2,a:0,b:0,c:[1,0]}],[{cells:[0],sign:1}]],[ [{M:2,a:1,b:0,c:[1,0]}],[{cells:[0,0],sign:1}]]]){let rejected=false;try{fused(2,dirs,queries);}catch(e){rejected=true;}insist(rejected,"guard expected");report.guard_rejections++;}
  return report;
}

console.log(JSON.stringify(test(), null, 2));
