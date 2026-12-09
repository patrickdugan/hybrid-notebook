// CBC08 compressed joint graph-state search.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
function study(A,B,D,C){
 const ck=(v,m)=>{if(!v)throw Error(m)},scale=1e12,delay=1.684,round=x=>Number(x.toPrecision(12));
 const ids=Object.keys(C.qubit_properties).map(Number).sort((a,b)=>a-b),N=ids.length,p=C.instruction_properties,t2=ids.map(q=>1/(1e6*C.qubit_properties[q].t2));
 const gate=(x,z=0,h=0)=>({d:x.duration_seconds*1e6,c:-Math.log1p(-x.error),z,h}),add=(...a)=>({d:a.reduce((s,x)=>s+x.d,0),c:a.reduce((s,x)=>s+x.c,0),z:a.reduce((s,x)=>s+x.z,0),h:a.reduce((s,x)=>s+x.h,0)});
 const one=ids.map(q=>gate(p[`sx:${q}`],0,1)),zero={d:0,c:0,z:0,h:0};
 const cz=ids.map(a=>ids.map(b=>{const x=p[`cz:${a},${b}`]??p[`cz:${b},${a}`];return x?gate(x,1):null;}));
 const cx=cz.map((r,a)=>r.map((x,b)=>x?add(one[b],x,one[b]):null)),sw=cx.map((r,a)=>r.map((x,b)=>x?add(x,cx[b][a],x):null));
 const units=(x,rate)=>Math.round(scale*(x.c+x.d*rate)),pop=x=>{let n=0;while(x){x&=x-1;n++;}return n;},less=(a,b,c,d)=>a<c||(a===c&&b<d);
 ck(N===7&&B.schema==="cbc06-v1"&&D.schema==="cbc07-v1"&&C.backend==="ibm_fez","scope");
 function arm(x){
   const row=A.rows.find(r=>r.name===x.name),c=row.certificates.find(c=>c.id===(x.id==="direct"?"lc00000":x.id));
   ck(c,"retained representation");const words=Array.from({length:row.n},()=>[]);
   for(const [g,v] of c.free.events)if(g.startsWith("RX")||g.startsWith("RZ"))words[v].push(g);
   ck(words.every(w=>w.length<=6),"correction status range");
   return {name:x.name,mode:x.mode,id:x.id,n:row.n,sites:x.sites,edges:c.graphEdges,orig:row.certificates.find(c=>c.id==="lc00000").graphEdges,words,order:x.mode==="fixed"?row.fixedOutputOrder:null};
 }
 function setup(a,symmetry=true){
   const {n,edges,orig,words}=a,m=a.sites.length,F=(1<<n)-1,S=F+1,sites=a.sites.map(x=>ids.indexOf(x));
   ck(n<=16&&m<=7&&n+N<31,"bit range");const adj=Array(n).fill(0),oa=Array(n).fill(0);
   for(const [u,v] of edges){adj[u]|=1<<v;adj[v]|=1<<u;}for(const [u,v] of orig){oa[u]|=1<<v;oa[v]|=1<<u;}
   const rate=Array.from({length:1<<m},(_,s)=>sites.reduce((v,q,i)=>v+((s>>i&1)?t2[q]:0),0)),minRate=[0];
   for(const x of sites.map(q=>t2[q]).sort((a,b)=>a-b))minRate.push(minRate.at(-1)+x);
   const links=[],dist=Array.from({length:m},(_,i)=>Array.from({length:m},(_,j)=>i===j?0:cz[sites[i]][sites[j]]?1:100));
   const pair=Array.from({length:m},()=>Array(m).fill(0)),incident=Array(m).fill(0);let pi=0;
   for(let i=0;i<m;i++)for(let j=i+1;j<m;j++){pair[i][j]=pair[j][i]=1<<pi++;incident[i]|=pair[i][j];incident[j]|=pair[i][j];if(dist[i][j]===1)links.push([i,j]);}
   for(let k=0;k<m;k++)for(let i=0;i<m;i++)for(let j=0;j<m;j++)dist[i][j]=Math.min(dist[i][j],dist[i][k]+dist[k][j]);
   ck(dist.every(r=>r.every(x=>x<100)),"connected");
   const maxNew=Math.max(1,...links.map(([i,j])=>dist[i].filter(x=>x===1).length+dist[j].filter(x=>x===1).length-2));
   const minH=Math.min(...sites.map(q=>units(one[q],t2[q]))),minCZ=Math.min(...links.map(([i,j])=>units(cz[sites[i]][sites[j]],t2[sites[i]]+t2[sites[j]]))),minSwap=Math.min(...links.flatMap(([i,j])=>[units(sw[sites[i]][sites[j]],Math.min(t2[sites[i]],t2[sites[j]])),units(sw[sites[j]][sites[i]],Math.min(t2[sites[i]],t2[sites[j]]))]));
   const union=new Uint16Array(S),boundary=new Uint8Array(S),frontier=new Uint8Array(S),induced=new Uint8Array(S),prefix=new Int8Array(S).fill(-1),can=new Uint8Array(S);
   let mask=0;prefix[0]=0;if(a.order)for(let i=0;i<n;i++){mask|=1<<a.order[i];prefix[mask]=i+1;}
   for(let U=1;U<S;U++){const b=U&-U,u=31-Math.clz32(b),T=U^b;union[U]=union[T]|adj[u];boundary[U]=pop(union[U]&(F^U));induced[U]=induced[T]+pop(adj[u]&T);let k=0;for(let x=U;x;x&=x-1){const v=31-Math.clz32(x&-x);if(adj[v]&(F^U))k++;}frontier[U]=k;}
   const release=minRate.map(r=>Math.round(scale*delay*r)),rel=new Float64Array(S).fill(Infinity);rel[F]=0;can[F]=1;
   for(let E=F-1;E>=0;E--){
     if(!a.order||prefix[E]>=0){for(let x=F^E;x;x&=x-1){const b=x&-x,v=31-Math.clz32(b);if(a.order&&a.order[prefix[E]]!==v)continue;const T=E|b,k=1+boundary[T];if(k<=m)rel[E]=Math.min(rel[E],release[k]+rel[T]);}}
     let mandatory=frontier[E];if(a.order){let e=0;for(const v of a.order){const need=adj[v]|1<<v;if((need&E)!==need)break;e++;}mandatory=pop(E)-e;}
     if(mandatory<m)for(let x=F^E;x;x&=x-1)if(can[E|(x&-x)]){can[E]=1;break;}
   }
   const sxNeed=words.map(w=>{const q=Array(w.length+2).fill(0);for(let s=w.length;s>=1;s--)q[s]=q[s+1]+Number(w[s-1].startsWith("RX"));q[0]=q[1]+1;return q;});
   const sumSX=new Uint16Array(S);for(let U=1;U<S;U++){const b=U&-U;sumSX[U]=sumSX[U^b]+sxNeed[31-Math.clz32(b)][0];}
   const groups=[],used=new Set();
   if(symmetry&&!a.order)for(let u=0;u<n;u++)if(!used.has(u)){const g=[u];used.add(u);for(let v=u+1;v<n;v++)if(!used.has(v)&&g.every(w=>{const mask=F^((1<<w)|(1<<v));return (adj[w]&mask)===(adj[v]&mask)&&(oa[w]&mask)===(oa[v]&mask)&&words[w].join(",")===words[v].join(",");})){g.push(v);used.add(v);}if(g.length>1)groups.push({members:g,mask:g.reduce((x,v)=>x|(1<<v),0)});}
   const groupOf=new Int8Array(n).fill(-1);groups.forEach((g,i)=>g.members.forEach(v=>groupOf[v]=i));
   const firstCache=new Map();
   function first(E,L){
     if(E===F)return 0;
     const key=E*S+L;if(firstCache.has(key))return firstCache.get(key);
     let best=Infinity;
     for(let x=F^E;x;x&=x-1){const b=x&-x,v=31-Math.clz32(b);if(a.order&&a.order[prefix[E]]!==v)continue;const T=E|b,k=Math.max(pop(L|b|(adj[v]&(F^E))),1+boundary[T]);if(k<=m)best=Math.min(best,release[k]+rel[T]);}
     firstCache.set(key,best);return best;
   }
   function canonical(o,E,D){
     if(!groups.length)return String.fromCharCode(E,D&65535,D>>>16,...o);
     let e=E;const counts=groups.map(g=>pop(E&g.mask));
     for(let i=0;i<groups.length;i++){const g=groups[i];e&=F^g.mask;for(let j=0;j<counts[i];j++)e|=1<<g.members[j];}
     const q=o.map(x=>{if(!x)return 0;const u=(x&31)-1,i=groupOf[u];return i<0?x:(x&224)|(groups[i].members[counts[i]++]+1);});
     return String.fromCharCode(e,D&65535,D>>>16,...q);
   }
   function bound(o,E,D,strong=true){
     let L=0,sx=sumSX[F^E],occ=0,bad=0,far=0;
     for(let i=0;i<m;i++)if(o[i]){const u=(o[i]&31)-1;L|=1<<u;occ|=1<<i;sx-=sxNeed[u][0]-sxNeed[u][o[i]>>5];}
     if(!can[E|L])return null;
     const k=pop(occ);if(boundary[E]>k)return null;
     const r=strong?first(E,L):rel[E];if(!Number.isFinite(r))return null;
     const e=induced[F^E]-pop(D);ck(e>=0&&sx>=0,"remaining gate count");
     if(strong)for(let i=0;i<m;i++)if(o[i])for(let j=i+1;j<m;j++)if(o[j]&&!(D&pair[i][j])&&(adj[(o[i]&31)-1]&(1<<((o[j]&31)-1)))&&dist[i][j]>1){bad++;far=Math.max(far,dist[i][j]-1);}
     const moves=Math.max(far,Math.ceil(bad/maxNew));
     return {h:r+e*minCZ+sx*minH+moves*minSwap,L,occ,moves};
   }
   function swapped(D,i,j){let x=D;for(let k=0;k<m;k++)if(k!==i&&k!==j){const a=pair[i][k],b=pair[j][k];if(Boolean(D&a)!==Boolean(D&b))x^=a|b;}return x;}
   return {n,m,F,sites,adj,rate,links,dist,pair,incident,can,rel,boundary,groups,canonical,bound,swapped,minSwap,firstCache};
 }
 function replay(a,G,trace,expect=null){
   const {n,F,sites,adj,boundary}=G,{words,edges}=a;
   const o=Array(N).fill(-1),status=Array(n).fill(-1),done=new Set();let E=0,live=0,peak=0,g=0,swaps=0,nativeCZ=0,sx=0,serial=0,gateCost=0,exposure=0,releaseExposure=0,output=[];
   const pairKey=(u,v)=>Math.min(u,v)*n+Math.max(u,v),targets=new Set(edges.map(([u,v])=>pairKey(u,v)));
   const liveRate=()=>o.reduce((s,v,i)=>s+(v>=0?t2[i]:0),0);
   function complete(v){for(let x=adj[v];x;x&=x-1)if(!done.has(pairKey(v,31-Math.clz32(x&-x))))return false;return true;}
   function tick(x){ck(x,"native edge");const r=liveRate();g+=units(x,r);serial+=x.d;gateCost+=x.c;exposure+=x.d*r;nativeCZ+=x.z;sx+=x.h;}
   for(const [op,u,v,w,y] of trace){
     ck(sites.includes(u),"trace site");
     if(op==="init"){ck(o[u]<0&&status[v]===-1&&!(E>>v&1),"init");o[u]=v;status[v]=0;live++;peak=Math.max(peak,live);continue;}
     if(op==="SWAP"){ck(sites.includes(v)&&u!==v&&(o[u]>=0||o[v]>=0),"swap");tick(sw[u][v]);[o[u],o[v]]=[o[v],o[u]];swaps++;continue;}
     if(op==="CZ"){ck(o[u]===w&&o[v]===y&&status[w]===1&&status[y]===1,"CZ labels");const k=pairKey(w,y);ck(targets.has(k)&&!done.has(k),"CZ uniqueness");tick(cz[u][v]);done.add(k);continue;}
     if(op==="H"){ck(o[u]===v&&status[v]===0,"H");tick(one[u]);status[v]=1;continue;}
     if(op==="emit"){ck((w??v)===v&&o[u]===v&&status[v]===words[v].length+1&&complete(v)&&(!a.order||a.order[output.length]===v),"emit");const r=liveRate();g+=Math.round(scale*delay*r);releaseExposure+=r;E|=1<<v;o[u]=-1;status[v]=-2;live--;output.push(v);ck(boundary[E]<=live,"boundary");continue;}
     ck(o[u]===v&&status[v]>=1&&complete(v)&&words[v][status[v]-1]===op,"local correction");tick(op.startsWith("RX")?one[u]:zero);status[v]++;
   }
   ck(E===F&&done.size===edges.length&&live===0&&o.every(v=>v<0)&&peak<=sites.length,"trace completion");ck(nativeCZ===edges.length+3*swaps,"native count");
   if(expect)ck(g===expect.cost&&swaps===expect.swaps,"integer objective");
   const f=gateCost+exposure+delay*releaseExposure;ck(Math.abs(f-g/scale)<(trace.length+1)*0.51/scale+1e-12,"quantization bound");
   return {costUnits:g,swaps,nativeCZ,sx,peakLive:peak,serialGateUs:round(serial),totalSerialUs:round(serial+n*delay),gateCost:round(gateCost),serialT2:round(exposure),releaseT2:round(releaseExposure),serialScore:round(f),outputOrder:output};
 }
 function signed(a,trace){
   const native=[];function H(u){native.push(["RZ+",u],["SX",u],["RZ+",u]);}function CX(u,v){H(v);native.push(["CZ",u,v]);H(v);}function SW(u,v){CX(u,v);CX(v,u);CX(u,v);}
   for(const [g,u,v] of trace){if(g==="init")continue;if(g==="emit")SW(u,N+v);else if(g==="SWAP")SW(u,v);else if(g==="H")H(u);else if(g==="RX+")native.push(["SX",u]);else if(g==="RX-")native.push(["RZ+",u],["RZ+",u],["SX",u],["RZ-",u],["RZ-",u]);else native.push([g,u,v]);}
   const tests=[];for(let v=0;v<a.n;v++){let z=0;for(const [u,w] of a.orig){if(u===v)z^=1<<(N+w);if(w===v)z^=1<<(N+u);}tests.push([1<<(N+v),z]);}for(let q=0;q<N;q++)tests.push([0,1<<q]);
   for(let [x,z] of tests){let phase=0;for(let i=native.length-1;i>=0;i--){const [g,a,b]=native[i],u=1<<a,v=1<<b;if(g==="SX"){if(z&u){x^=u;phase++;}}else if(g==="RZ+"||g==="RZ-"){if(x&u){z^=u;phase+=g==="RZ+"?3:1;}}else if(g==="CZ"){const xa=!!(x&u),xb=!!(x&v);if(xa&&xb)phase+=2;if(xa)z^=v;if(xb)z^=u;}else throw Error("native");}if(x||(phase&3))return -1;}return tests.length;
 }
 const decode=trace=>trace.map(e=>{let x=e.slice();x[1]=ids.indexOf(x[1]);if(["SWAP","CZ"].includes(x[0]))x[2]=ids.indexOf(x[2]);return x;});
 const encode=trace=>trace.map(e=>{let x=e.slice();x[1]=ids[x[1]];if(["SWAP","CZ"].includes(x[0]))x[2]=ids[x[2]];return x;});
 class Heap{constructor(nodes){this.nodes=nodes;this.a=[];}less(i,j){const a=this.nodes[i],b=this.nodes[j];return a.f<b.f||(a.f===b.f&&(a.swaps<b.swaps||(a.swaps===b.swaps&&(a.g>b.g||(a.g===b.g&&i<j)))));}push(x){let a=this.a,i=a.length;a.push(x);while(i){let j=(i-1)>>1;if(!this.less(x,a[j]))break;a[i]=a[j];i=j;}a[i]=x;}pop(){let a=this.a,x=a[0],v=a.pop();if(a.length){let i=0;for(;;){let j=2*i+1;if(j>=a.length)break;if(j+1<a.length&&this.less(a[j+1],a[j]))j++;if(!this.less(a[j],v))break;a[i]=a[j];i=j;}a[i]=v;}return x;}}
 function search(a,G,initial,cap,weight=1,strong=true){
   const {m,F,sites,adj,rate,links,pair,incident,canonical,bound,swapped}=G,{words}=a;
   let incumbent=initial,nodes=[],seen=new Map(),heap=new Heap(nodes),expanded=0,generated=0,relaxations=0,pruned=0,stale=0,merges=0,lower=0,stop="exhausted",routingBoundStates=0;
   function push(o,E,D,g,k,prev,op){
     generated++;const b=bound(o,E,D,strong);if(!b){pruned++;return;}const f=g+b.h;ck(Number.isSafeInteger(g)&&Number.isSafeInteger(b.h)&&Number.isSafeInteger(f),"integer");
     if(incumbent&&!less(f,k,incumbent.cost,incumbent.swaps)){pruned++;return;}
     const K=canonical(o,E,D),old=seen.get(K);if(old!==undefined){const q=nodes[old];if(q.E!==E||q.o.some((x,i)=>x!==o[i]))merges++;if(!less(g,k,q.g,q.swaps))return;}
     const i=nodes.length;nodes.push({o,E,D,g,swaps:k,h:b.h,f:g+weight*b.h,prev,op,K,L:b.L,occ:b.occ,moves:b.moves});seen.set(K,i);heap.push(i);relaxations++;
   }
   const empty=Array(m).fill(0),first=bound(empty,0,0,strong);ck(first&&first.h<=incumbent.cost,"initial lower bound");push(empty,0,0,0,0,-1,null);
   while(heap.a.length){
     const i=heap.pop(),v=nodes[i];if(seen.get(v.K)!==i){stale++;continue;}
     lower=v.g+v.h;if(weight===1&&incumbent&&!less(lower,v.swaps,incumbent.cost,incumbent.swaps)){stop="frontier";break;}
     if(expanded>=cap){stop="cap";break;}expanded++;if(v.moves)routingBoundStates++;
     if(v.E===F){ck(v.o.every(x=>x===0)&&v.D===0&&v.h===0,"terminal");let trace=[];for(let j=i;nodes[j].prev>=0;j=nodes[j].prev)trace.push(nodes[j].op);trace.reverse();incumbent={cost:v.g,swaps:v.swaps,trace};stop="goal";break;}
     const {o,E,D,L,occ}=v,U=E|L,r=rate[occ],k=pop(occ);
     function offer(q,e,d,c,s,op){push(q,e,d,v.g+c,v.swaps+s,i,op);}
     if(k<m)for(let x=F^U;x;x&=x-1){const b=x&-x,u=31-Math.clz32(b);if(!G.can[U|b])continue;for(let j=0;j<m;j++)if(!o[j]){const q=o.slice();q[j]=u+1;offer(q,E,D,0,0,["init",sites[j],u]);}}
     for(const [j,l] of links){if(!o[j]&&!o[l])continue;const aa=sites[j],bb=sites[l],x=units(sw[aa][bb],r),y=units(sw[bb][aa],r),q=o.slice();[q[j],q[l]]=[q[l],q[j]];offer(q,E,swapped(D,j,l),Math.min(x,y),1,["SWAP",y<x?bb:aa,y<x?aa:bb]);}
     for(let j=0;j<m;j++)if(o[j]){
       const u=(o[j]&31)-1,s=o[j]>>5,site=sites[j];
       if(s===0){const q=o.slice();q[j]+=32;offer(q,E,D,units(one[site],r),0,["H",site,u]);continue;}
       if(adj[u]&(F^U))continue;
       let pending=false;for(let l=0;l<m;l++)if(o[l]&&l!==j&&(adj[u]&(1<<((o[l]&31)-1)))&&!(D&pair[j][l])){pending=true;break;}if(pending)continue;
       if(s<=words[u].length){const op=words[u][s-1],x=op.startsWith("RX")?one[site]:zero,q=o.slice();q[j]+=32;offer(q,E,D,units(x,r),0,[op,site,u]);}
       else if(!a.order||a.order[pop(E)]===u){const T=E|1<<u;if(G.boundary[T]<=k-1&&Number.isFinite(G.rel[T])){const q=o.slice();q[j]=0;offer(q,T,D&~incident[j],Math.round(scale*delay*r),0,["emit",site,u,u]);}}
     }
     for(const [j,l] of links)if(o[j]&&o[l]&&(o[j]>>5)===1&&(o[l]>>5)===1&&!(D&pair[j][l])){
       const u=(o[j]&31)-1,w=(o[l]&31)-1;if(adj[u]&(1<<w))offer(o,E,D|pair[j][l],units(cz[sites[j]][sites[l]],r),0,["CZ",sites[j],sites[l],u,w]);
     }
   }
   const exact=weight===1&&stop!=="cap";
   const lowerUnits=weight===1?(exact?incumbent.cost:Math.min(lower,incumbent.cost)):null;
   return {incumbent,status:exact?"optimal":"bounded",lowerUnits,stats:{weight,cap,stop,expanded,generated,unique:seen.size,relaxations,pruned,stale,merges,routingBoundStates,initialLowerUnits:first.h}};
 }
 function testBaseline(a,G,x){const trace=decode(x.minCost.trace),metrics=replay(a,G,trace,{cost:x.minCost.optimalUnits,swaps:x.minCost.optimalSwaps});ck(Math.abs(metrics.serialScore-x.minCost.metrics.serialScore)<1e-9,"CBC06 replay");const checks=signed(a,trace);ck(checks===N+a.n,"CBC06 signed");return {inc:{cost:metrics.costUnits,swaps:metrics.swaps,trace},metrics,checks};}
 const controls=[];let controlChecks=0;
 const small=B.cases.filter(x=>!x.id.startsWith("suffix")&&A.rows.find(r=>r.name===x.name).n<=8);
 for(const x of small){const a=arm(x),G=setup(a),b=testBaseline(a,G,x),s=search(a,G,b.inc,65000,1,true),p=D.rows.find(r=>r.name===x.name&&r.mode===x.mode&&r.id===x.id&&r.sites.join(",")===x.sites.join(","));ck(p&&s.status==="optimal"&&s.incumbent.cost===p.result.costUnits&&s.incumbent.swaps===p.result.swaps,"CBC07 parity "+x.name+" "+x.mode);
   ck(signed(a,s.incumbent.trace)===N+a.n,"small signed");replay(a,G,s.incumbent.trace,s.incumbent);controlChecks+=2*(N+a.n);
   let raw=null;if(x.mode==="free"&&["star8","complete8","grid2x4","ring8"].includes(x.name)){const rawG=setup(a,false),r=search(a,rawG,b.inc,65000,1,false);ck(r.status==="optimal"&&r.incumbent.cost===s.incumbent.cost&&r.incumbent.swaps===s.incumbent.swaps,"unquotiented weak bound parity");raw=r.stats.expanded;}
   controls.push({name:x.name,mode:x.mode,id:x.id,sites:x.sites,costUnits:s.incumbent.cost,swaps:s.incumbent.swaps,expanded:s.stats.expanded,rawExpanded:raw,groups:G.groups.map(g=>g.members)});
 }
 const rows=[],summary={cases:0,optimal:0,bounded:0,improved:0,improvedOptimal:0,swapsReduced:0,gateTimeReduced:0,weightedImproved:0,exactImprovedAfterWeighted:0,expanded:0,weightedExpanded:0,generated:0,symmetryMerges:0,routingBoundStates:0,signedChecks:0,baselineChecks:0,maxReduction:0,meanReduction:0,maxGap:0,meanGap:0};
 const large=B.cases.filter(x=>!x.id.startsWith("suffix")&&A.rows.find(r=>r.name===x.name).n>=12);
 for(const x of large){
   const a=arm(x),G=setup(a),b=testBaseline(a,G,x);summary.baselineChecks+=b.checks;
   const weighted=G.m>=4?search(a,G,b.inc,G.m>=6?22000:14000,5,true):null;
   const start=weighted?.incumbent??b.inc,cap=G.m<=3?90000:G.m===4?50000:G.m===5?35000:24000;
   const e=search(a,G,start,cap,1,true),r=replay(a,G,e.incumbent.trace,e.incumbent),s=signed(a,e.incumbent.trace);
   ck(s===N+a.n&&e.lowerUnits<=r.costUnits&&r.costUnits<=b.metrics.costUnits,"large witness and bounds");
   if(weighted){ck(weighted.incumbent.cost<=b.inc.cost,"weighted incumbent");if(weighted.incumbent.cost<b.inc.cost){const q=replay(a,G,weighted.incumbent.trace,weighted.incumbent);ck(signed(a,weighted.incumbent.trace)===N+a.n&&q.costUnits===weighted.incumbent.cost,"weighted witness");summary.weightedImproved++;}if(r.costUnits<start.cost)summary.exactImprovedAfterWeighted++;}
   const reduction=100*(1-r.costUnits/b.metrics.costUnits),gap=100*(1-e.lowerUnits/r.costUnits);
   summary.cases++;summary[e.status]++;if(r.costUnits<b.metrics.costUnits){summary.improved++;if(e.status==="optimal")summary.improvedOptimal++;}if(r.swaps<b.metrics.swaps)summary.swapsReduced++;if(r.serialGateUs<b.metrics.serialGateUs-1e-10)summary.gateTimeReduced++;
   summary.expanded+=e.stats.expanded;summary.weightedExpanded+=weighted?.stats.expanded??0;summary.generated+=e.stats.generated+(weighted?.stats.generated??0);summary.symmetryMerges+=e.stats.merges+(weighted?.stats.merges??0);summary.routingBoundStates+=e.stats.routingBoundStates+(weighted?.stats.routingBoundStates??0);summary.signedChecks+=s;summary.maxReduction=Math.max(summary.maxReduction,reduction);summary.meanReduction+=reduction;summary.maxGap=Math.max(summary.maxGap,gap);summary.meanGap+=gap;
   rows.push({name:a.name,n:a.n,mode:a.mode,id:a.id,sites:a.sites,groups:G.groups.map(g=>g.members),baseline:b.metrics,weighted:weighted?{stats:weighted.stats,costUnits:weighted.incumbent.cost,swaps:weighted.incumbent.swaps,trace:weighted.incumbent.cost<b.inc.cost?encode(weighted.incumbent.trace):null}:null,status:e.status,lowerUnits:e.lowerUnits,result:r,trace:encode(e.incumbent.trace),stats:e.stats,reductionPercent:round(reduction),gapPercent:round(gap)});
 }
 summary.meanReduction=round(summary.meanReduction/summary.cases);summary.meanGap=round(summary.meanGap/summary.cases);summary.maxReduction=round(summary.maxReduction);summary.maxGap=round(summary.maxGap);
 const z=rows.find(x=>x.name==="complete16"&&x.mode==="free"),a=arm(z),trace=decode(z.trace),mut=trace.slice(),at=mut.findIndex(x=>x[0]==="emit");mut.splice(at,0,["RZ+",mut[at][1]]);ck(signed(a,mut)<0,"phase mutation");ck(signed(a,trace.filter((x,i)=>i!==trace.findIndex(y=>y[0]==="CZ")))<0,"missing edge mutation");
 return {schema:"cbc08-v1",scope:"Matched 12/16-vertex public graph-state direct/LC joint serial search, live-edge state compression and validated twin quotient, admissible bounds and capped larger searches. Ideal receiver.",parent:D.schema,delayUs:delay,scale,summary,controls:{cases:controls.length,checks:controlChecks,unquotientedCrossChecks:controls.filter(x=>x.rawExpanded!==null).length,phaseMutationRejected:true,missingEdgeRejected:true,rows:controls},rows,qpuSeconds:0};
}
const sources=[
  [
    "../cbc03/receipt.json",
    "cc6fceec93c606f4f98c22107c3da74b45d213e1"
  ],
  [
    "../cbc06/receipt.json",
    "0fbc6a038659a244161a80ea20cd9d31c1e808f0"
  ],
  [
    "../cbc07/receipt.json",
    "246bd51163b67462856e14c8f5a432fac761fc06"
  ],
  [
    "../../../paper/strategy9/ix43q_phase_depth/results/calibration.json",
    "711fabd5e5c9d1fd9376e643bfce9217b9f4f29b"
  ]
];
const inputs=sources.map(([path,sha])=>{const b=readFileSync(new URL(path,import.meta.url));if(createHash("sha1").update("blob "+b.length).update(Buffer.from([0])).update(b).digest("hex")!==sha)throw Error("source blob mismatch "+path);return JSON.parse(b);});
console.log(JSON.stringify(study(...inputs)));
