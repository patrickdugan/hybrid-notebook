// CBC01 public graph-state streaming benchmark. Run: node study.mjs
function study(){
const ck=(v,m)=>{if(!v)throw Error(m)};
const pop=x=>{let n=0;while(x){x&=x-1;n++}return n};
const graphs=[];
function graph(name,n,edges){const adj=Array(n).fill(0),seen=new Set();for(let [a,b] of edges){ck(a!==b&&a>=0&&b>=0&&a<n&&b<n,"edge");if(a>b)[a,b]=[b,a];const k=a+":"+b;if(seen.has(k))continue;seen.add(k);adj[a]|=1<<b;adj[b]|=1<<a}graphs.push({name,n,adj,edges:[...seen].map(x=>x.split(":").map(Number))})}
for(const n of [4,8,12,16]){
 const path=Array.from({length:n-1},(_,i)=>[i,i+1]);graph("path"+n,n,path);graph("ring"+n,n,[...path,[0,n-1]]);
 graph("star"+n,n,Array.from({length:n-1},(_,i)=>[0,i+1]));
 graph("complete"+n,n,Array.from({length:n},(_,i)=>Array.from({length:i},(_,j)=>[j,i])).flat());
}
for(const [a,b] of [[2,4],[3,4],[4,4]]){const e=[];for(let i=0;i<a;i++)for(let j=0;j<b;j++){if(i+1<a)e.push([i*b+j,(i+1)*b+j]);if(j+1<b)e.push([i*b+j,i*b+j+1])}graph("grid"+a+"x"+b,a*b,e)}
let seed=20261209>>>0;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(const n of [8,12,16])for(let j=0;j<3;j++){const e=[];for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)if(rnd()<.35)e.push([a,b]);graph("random"+n+"_"+j,n,e)}
function rank(rows,n){const basis=Array(n).fill(0);let r=0;for(let x of rows)while(x){const j=31-Math.clz32(x);if(basis[j])x^=basis[j];else{basis[j]=x;r++;break}}return r}
function cut(g,S){const T=((1<<g.n)-1)^S;let f=0,rows=[];for(let i=0;i<g.n;i++)if(S&(1<<i)){const r=g.adj[i]&T;rows.push(r);if(r)f++}return [f,rank(rows,g.n)]}
function evalOrder(g,order){const full=(1<<g.n)-1;let S=0,live=new Set(),made=new Set(),done=new Set(),peak=0,area=0,rankPeak=0;const cuts=[];for(const v of order){ck(!(S&(1<<v)),"reused input");live.add(v);peak=Math.max(peak,live.size);area+=live.size;for(let u=0;u<g.n;u++)if((S&(1<<u))&&(g.adj[v]&(1<<u))){ck(live.has(u),"premature emission");made.add(Math.min(u,v)+":"+Math.max(u,v))}S|=1<<v;for(const q of [...live])if(!(g.adj[q]&(full^S))){live.delete(q);done.add(q)}const [f,k]=cut(g,S);ck(f===live.size,"frontier mismatch");rankPeak=Math.max(rankPeak,k);cuts.push({after:v,retained:f,schmidtLog2:k})}ck(S===full&&done.size===g.n&&made.size===g.edges.length,"graph certificate");return {order,peakWorkingQubits:peak,peakBoundaryQubits:peak-1,rankLowerBound:rankPeak,workingQubitSteps:area,cutTrace:cuts,cz:g.edges.length}}
function dp(g,cost){const size=1<<g.n,dp=new Uint8Array(size),last=new Int8Array(size);dp.fill(127);dp[0]=0;for(let s=1;s<size;s++){const c=cost[s];let left=s;while(left){const b=left&-left,v=31-Math.clz32(b),value=Math.max(dp[s^b],c);if(value<dp[s]){dp[s]=value;last[s]=v}left^=b}}let s=size-1,order=[];while(s){const v=last[s];order.push(v);s^=1<<v}return {value:dp[size-1],order:order.reverse()}}
function greedy(g){let s=0,o=[];while(o.length<g.n){let best=null;for(let i=0;i<g.n;i++)if(!(s&(1<<i))){const [f,k]=cut(g,s|(1<<i));let a=[f,k,pop(g.adj[i]&~s),i];if(!best||a.some((v,j)=>v<best[j]&&a.slice(0,j).every((x,l)=>x===best[l])))best=a}o.push(best[3]);s|=1<<best[3]}return o}
const rows=[];let independentCuts=0;
for(const g of graphs){const size=1<<g.n,f=new Uint8Array(size),k=new Uint8Array(size);for(let s=0;s<size;s++){[f[s],k[s]]=cut(g,s);if(g.n<=8){const rr=[];for(let i=0;i<g.n;i++)if(s&(1<<i))rr.push(g.adj[i]&((size-1)^s));let space=new Set([0]);for(const r of rr)for(const v of [...space])space.add(v^r);ck(space.size===2**k[s],"independent row-space cardinality");independentCuts++}}
const opt=dp(g,f),low=dp(g,k),natural=evalOrder(g,Array.from({length:g.n},(_,i)=>i)),greedyResult=evalOrder(g,greedy(g)),frontier=evalOrder(g,opt.order),rankOrder=evalOrder(g,low.order);
ck(frontier.peakBoundaryQubits===opt.value&&rankOrder.rankLowerBound===low.value,"DP certificates");
ck(low.value<=opt.value&&frontier.peakWorkingQubits<=greedyResult.peakWorkingQubits,"optimality");
rows.push({name:g.name,n:g.n,edges:g.edges,subsetStates:size,minimumBoundaryFrontier:opt.value,minimumPeakSchmidtLog2:low.value,natural,greedy:greedyResult,optimalFrontier:frontier,optimalRankOrder:rankOrder})}
for(const x of rows){if(x.name.startsWith("complete"))ck(x.minimumBoundaryFrontier===x.n-1&&x.minimumPeakSchmidtLog2===1,"complete separation");if(x.name.startsWith("path")||x.name.startsWith("star"))ck(x.minimumBoundaryFrontier===1&&x.minimumPeakSchmidtLog2===1,"path/star known optimum")}
return {schema:"cbc01-v1",scope:"Public graph-state streaming, fixed exact pure quantum output, working memory excludes emitted quantum output at external receiver. No cryptographic workloads or circuit claims. Rank is a boundary lower bound, frontier is a constructive direct-edge schedule, not a globally optimal general protocol.",graphs:rows.length,subsetStates:rows.reduce((s,r)=>s+r.subsetStates,0),independentCuts,rows,qpuSeconds:0};
}
console.log(JSON.stringify(study(),null,2));
