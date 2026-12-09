// CBC07 joint schedule and physical placement search.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
function study(A,B,C){
 const ck=(v,m)=>{if(!v)throw Error(m)},scale=1e12,delay=1.684,round=x=>Number(x.toPrecision(12));
 const ids=Object.keys(C.qubit_properties).map(Number).sort((a,b)=>a-b),N=ids.length,p=C.instruction_properties,t2=ids.map(q=>1/(1e6*C.qubit_properties[q].t2));
 const cost=(x,z=0,h=0)=>({d:x.duration_seconds*1e6,c:-Math.log1p(-x.error),z,h}),add=(...a)=>({d:a.reduce((s,x)=>s+x.d,0),c:a.reduce((s,x)=>s+x.c,0),z:a.reduce((s,x)=>s+x.z,0),h:a.reduce((s,x)=>s+x.h,0)});
 const one=ids.map(q=>cost(p[`sx:${q}`],0,1)),zero={d:0,c:0,z:0,h:0};
 const cz=ids.map(a=>ids.map(b=>{const x=p[`cz:${a},${b}`]??p[`cz:${b},${a}`];return x?cost(x,1):null;}));
 const cx=cz.map((r,a)=>r.map((x,b)=>x?add(one[b],x,one[b]):null)),sw=cx.map((r,a)=>r.map((x,b)=>x?add(x,cx[b][a],x):null));
 const units=(x,rate)=>Math.round(scale*(x.c+x.d*rate)),pop=x=>{let n=0;while(x){x&=x-1;n++;}return n;},less=(a,b,c,d)=>a<c||(a===c&&b<d);
 ck(N===7&&B.schema==="cbc06-v1"&&C.backend==="ibm_fez","scope");
 function from(row,c,mode,sites){
   const words=Array.from({length:row.n},()=>[]);
   for(const [g,v] of c.free.events)if(g.startsWith("RX")||g.startsWith("RZ"))words[v].push(g);
   ck(words.every(w=>w.length<=6),"status encoding");
   const id=c.id==="lc00000"?"direct":c.id,orig=row.certificates.find(x=>x.id==="lc00000").graphEdges;
   return {name:row.name,n:row.n,id,mode,sites,edges:c.graphEdges,orig,words,order:mode==="fixed"?row.fixedOutputOrder:null,reportedWidth:c[mode].width};
 }
 function setup(a){
   const {n,edges,orig,words}=a,m=a.sites.length,F=(1<<n)-1,M=(1<<edges.length)-1,sites=a.sites.map(x=>ids.indexOf(x)),base=128**m,Ebase=2**n;
   ck(Number.isSafeInteger(base*Ebase*(M+1)-1)&&m<=4&&n<=8,"packed state range");
   const inc=Array(n).fill(0),adj=Array(n).fill(0),oa=Array(n).fill(0);
   edges.forEach(([u,v],i)=>{inc[u]|=1<<i;inc[v]|=1<<i;adj[u]|=1<<v;adj[v]|=1<<u;});for(const [u,v] of orig){oa[u]|=1<<v;oa[v]|=1<<u;}
   const rate=Array.from({length:1<<m},(_,s)=>sites.reduce((v,q,i)=>v+((s>>i&1)?t2[q]:0),0)),minRate=[0];const sr=sites.map(q=>t2[q]).sort((a,b)=>a-b);for(const v of sr)minRate.push(minRate.at(-1)+v);
   const links=[];for(let i=0;i<m;i++)for(let j=i+1;j<m;j++)if(cz[sites[i]][sites[j]])links.push([i,j]);
   ck(links.length>=m-1,"connected sites");
   const minH=Math.min(...sites.map(q=>units(one[q],t2[q]))),minCZ=Math.min(...links.map(([i,j])=>units(cz[sites[i]][sites[j]],t2[sites[i]]+t2[sites[j]])));
   const rank=new Uint8Array(F+1),boundary=new Uint8Array(F+1),frontier=new Uint8Array(F+1),prefix=new Int16Array(F+1).fill(-1);
   let x=0;prefix[0]=0;if(a.order)for(let i=0;i<n;i++){x|=1<<a.order[i];prefix[x]=i+1;}
   for(let S=0;S<=F;S++){let bs=Array(n).fill(0),R=F^S,out=0,k=0;for(let v=0;v<n;v++)if(S>>v&1){out|=adj[v]&R;if(adj[v]&R)k++;let z=oa[v]&R;while(z){let j=31-Math.clz32(z);if(bs[j])z^=bs[j];else{bs[j]=z;rank[S]++;break;}}}boundary[S]=pop(out);frontier[S]=k;}
   const rel=new Float64Array(F+1).fill(Infinity);rel[F]=0;
   for(let S=F-1;S>=0;S--){if(a.order&&prefix[S]<0)continue;for(let v=0;v<n;v++)if(!(S>>v&1)&&(!a.order||a.order[prefix[S]]===v)){const T=S|1<<v,r=Math.max(rank[S],1+rank[T],1+boundary[T]);if(r<=m)rel[S]=Math.min(rel[S],Math.round(scale*delay*minRate[r])+rel[T]);}}
   const can=new Uint8Array(F+1);can[F]=1;
   for(let S=F-1;S>=0;S--){let mandatory=frontier[S];if(a.order){let e=0;for(const v of a.order){if(((adj[v]|1<<v)&S)!==(adj[v]|1<<v))break;e++;}mandatory=pop(S)-e;}if(mandatory<m){for(let v=0;v<n;v++)if(!(S>>v&1)&&can[S|1<<v]){can[S]=1;break;}}}
   const sxNeed=words.map(w=>{const q=Array(w.length+2).fill(0);for(let s=w.length;s>=1;s--)q[s]=q[s+1]+Number(w[s-1].startsWith("RX"));q[0]=q[1]+1;return q;});
   const initialH=rel[0]+edges.length*minCZ+sxNeed.reduce((s,w)=>s+w[0]*minH,0);
   return {n,m,F,M,sites,base,Ebase,inc,adj,rate,links,minH,minCZ,rank,boundary,rel,can,sxNeed,initialH};
 }
 function replay(a,G,trace,expect=null){
   const {n,m,F,M,sites,inc,rank,boundary}=G,{words,edges}=a;
   const o=Array(N).fill(-1),st=Array(n).fill(-1);let E=0,D=0,live=0,maxLive=0,g=0,swapCount=0,nativeCZ=0,sx=0,serial=0,gateCost=0,exposure=0,releaseExposure=0,output=[];
   const liveRate=()=>o.reduce((s,v,i)=>s+(v>=0?t2[i]:0),0);
   function gate(x){ck(x,"native edge");const r=liveRate();g+=units(x,r);serial+=x.d;gateCost+=x.c;exposure+=x.d*r;nativeCZ+=x.z;sx+=x.h;}
   for(const [op,u,v,w,y] of trace){ck(sites.includes(u),"trace site");
     if(op==="init"){ck(o[u]<0&&st[v]<0&&!(E>>v&1),"trace init");o[u]=v;st[v]=0;live++;maxLive=Math.max(maxLive,live);continue;}
     if(op==="SWAP"){ck(sites.includes(v)&&u!==v&&(o[u]>=0||o[v]>=0),"trace swap");gate(sw[u][v]);[o[u],o[v]]=[o[v],o[u]];swapCount++;continue;}
     if(op==="CZ"){ck(o[u]===w&&o[v]===y&&st[w]===1&&st[y]===1,"trace CZ labels");const i=edges.findIndex(([x,z])=>(x===w&&z===y)||(x===y&&z===w));ck(i>=0&&!(D>>i&1),"trace edge uniqueness");gate(cz[u][v]);D|=1<<i;continue;}
     if(op==="H"){ck(o[u]===v&&st[v]===0,"trace H");gate(one[u]);st[v]=1;continue;}
     if(op==="emit"){const q=w??v;ck(q===v&&o[u]===q&&st[q]===words[q].length+1&&(D&inc[q])===inc[q]&&(!a.order||a.order[output.length]===q),"trace emission");const T=E|1<<q,r=liveRate();g+=Math.round(scale*delay*r);releaseExposure+=r;E=T;o[u]=-1;st[q]=-2;live--;output.push(q);ck(rank[E]<=live&&boundary[E]<=live,"trace boundary");continue;}
     ck(o[u]===v&&st[v]>=1&&(D&inc[v])===inc[v]&&words[v][st[v]-1]===op,"trace local correction");gate(op.startsWith("RX")?one[u]:zero);st[v]++;
   }
   ck(E===F&&D===M&&live===0&&o.every(v=>v<0)&&maxLive<=m,"trace completion");ck(nativeCZ===edges.length+3*swapCount,"CZ ledger");
   if(expect)ck(g===expect.cost&&swapCount===expect.swaps,"integer witness");
   const f=gateCost+exposure+delay*releaseExposure;ck(Math.abs(f-g/scale)<(trace.length+1)*0.51/scale+1e-12,"float ledger");
   return {costUnits:g,swaps:swapCount,nativeCZ,sx,peakLive:maxLive,serialGateUs:round(serial),totalSerialUs:round(serial+n*delay),gateCost:round(gateCost),serialT2:round(exposure),releaseT2:round(releaseExposure),serialScore:round(f),outputOrder:output};
 }
 function signed(a,trace){
   const native=[];function H(u){native.push(["RZ+",u],["SX",u],["RZ+",u]);}function CX(u,v){H(v);native.push(["CZ",u,v]);H(v);}function SW(u,v){CX(u,v);CX(v,u);CX(u,v);}
   for(const [g,u,v] of trace){if(g==="init")continue;if(g==="emit")SW(u,N+v);else if(g==="SWAP")SW(u,v);else if(g==="H")H(u);else if(g==="RX+")native.push(["SX",u]);else if(g==="RX-")native.push(["RZ+",u],["RZ+",u],["SX",u],["RZ-",u],["RZ-",u]);else native.push([g,u,v]);}
   const tests=[];for(let v=0;v<a.n;v++){let z=0;for(const [u,w] of a.orig){if(u===v)z^=1<<(N+w);if(w===v)z^=1<<(N+u);}tests.push([1<<(N+v),z]);}for(let q=0;q<N;q++)tests.push([0,1<<q]);
   for(let [x,z] of tests){let phase=0;for(let i=native.length-1;i>=0;i--){const [g,a,b]=native[i],u=1<<a,v=1<<b;if(g==="SX"){if(z&u){x^=u;phase++;}}else if(g==="RZ+"||g==="RZ-"){if(x&u){z^=u;phase+=g==="RZ+"?3:1;}}else if(g==="CZ"){const xa=!!(x&u),xb=!!(x&v);if(xa&&xb)phase+=2;if(xa)z^=v;if(xb)z^=u;}else throw Error("native");}if(x||(phase&3))return -1;}return tests.length;
 }
 function decode(trace){return trace.map(e=>{let x=e.slice();x[1]=ids.indexOf(x[1]);if(["SWAP","CZ"].includes(x[0]))x[2]=ids.indexOf(x[2]);return x;});}
 function encode(trace){return trace.map(e=>{let x=e.slice();x[1]=ids[x[1]];if(["SWAP","CZ"].includes(x[0]))x[2]=ids[x[2]];return x;});}
 class Heap{constructor(nodes){this.nodes=nodes;this.a=[];}less(i,j){const a=this.nodes[i],b=this.nodes[j];return a.f<b.f||(a.f===b.f&&(a.swaps<b.swaps||(a.swaps===b.swaps&&(a.g>b.g||(a.g===b.g&&a.key<b.key)))));}push(x){let a=this.a,i=a.length;a.push(x);while(i){let j=(i-1)>>1;if(!this.less(x,a[j]))break;a[i]=a[j];i=j;}a[i]=x;}pop(){let a=this.a,x=a[0],v=a.pop();if(a.length){let i=0;for(;;){let j=2*i+1;if(j>=a.length)break;if(j+1<a.length&&this.less(a[j+1],a[j]))j++;if(!this.less(a[j],v))break;a[i]=a[j];i=j;}a[i]=v;}return x;}}
 function solve(a,G,baseline=null,cap=100000,heuristic=true){
   const {n,m,F,M,sites,base,Ebase,inc,rate,links,minH,minCZ,rank,boundary,rel,can,sxNeed,initialH}=G,{words,edges}=a;
   if(!can[0]||!Number.isFinite(rel[0])){ck(!baseline,"feasible parent");return {status:"infeasible",reason:"introduction/output boundary width",expanded:0,generated:0,unique:0,relaxations:0,pruned:0};}
   let incumbent=baseline?{cost:baseline.metrics.costUnits,swaps:baseline.metrics.swaps,trace:baseline.trace}:null;
   const nodes=[],best=new Map(),heap=new Heap(nodes);let expanded=0,generated=0,relaxations=0,pruned=0,stale=0,lower=0,stop="exhausted";
   const key=(o,E,D)=>o+base*(E+Ebase*D);
   function push(o,E,D,g,k,h,prev,op){
     generated++;ck(Number.isSafeInteger(g)&&Number.isSafeInteger(h),"integer cost");const f=g+(heuristic?h:0);
     if(incumbent&&!less(f,k,incumbent.cost,incumbent.swaps)){pruned++;return;}
     const K=key(o,E,D),old=best.get(K);if(old!==undefined&&!less(g,k,nodes[old].g,nodes[old].swaps))return;
     const i=nodes.length;nodes.push({key:K,g,swaps:k,h,f,prev,op});best.set(K,i);heap.push(i);relaxations++;
   }
   const O=Array(m).fill(0),position=new Int8Array(n),status=new Int8Array(n);
   push(0,0,0,0,0,initialH,-1,null);
   while(heap.a.length){
     const i=heap.pop(),v=nodes[i];if(best.get(v.key)!==i){stale++;continue;}
     lower=v.f;
     if(incumbent&&!less(v.f,v.swaps,incumbent.cost,incumbent.swaps)){stop="frontier";break;}
     if(expanded>=cap){stop="cap";break;}
     expanded++;
     const o=v.key%base,rest=(v.key-o)/base,E=rest%Ebase,D=(rest-E)/Ebase;
     if(E===F){ck(o===0&&D===M&&v.h===0,"terminal");let trace=[];for(let j=i;nodes[j].prev>=0;j=nodes[j].prev)trace.push(nodes[j].op);trace.reverse();incumbent={cost:v.g,swaps:v.swaps,trace};stop="goal";break;}
     let occupied=0,L=0;position.fill(-1);status.fill(-1);
     for(let j=0;j<m;j++){const x=(o>>>(7*j))&127;O[j]=x;if(x){const u=(x&15)-1;ck(u>=0&&u<n&&!(E>>u&1)&&position[u]<0,"state label");position[u]=j;status[u]=x>>4;L|=1<<u;occupied|=1<<j;}}
     const U=E|L,k=pop(occupied),r=rate[occupied],H=v.h;
     let rem=rel[E]+(edges.length-pop(D))*minCZ;for(let u=0;u<n;u++)if(!(E>>u&1))rem+=sxNeed[u][Math.max(0,status[u])]*minH;ck(rem===H&&can[U]&&rank[E]<=k&&boundary[E]<=k,"state lower bound");
     const offer=(o,E,D,c,ns,h,op)=>push(o,E,D,v.g+c,v.swaps+ns,h,i,op);
     if(k<m)for(let u=0;u<n;u++)if(!(U>>u&1)&&can[U|1<<u])for(let j=0;j<m;j++)if(!O[j])offer(o|((u+1)<<(7*j)),E,D,0,0,H,["init",sites[j],u]);
     for(const [j,l] of links){const x=O[j],y=O[l];if(!x&&!y)continue;const d=x^y,aa=sites[j],bb=sites[l],a1=units(sw[aa][bb],r),a2=units(sw[bb][aa],r),rev=a2<a1;offer(o^(d<<(7*j))^(d<<(7*l)),E,D,Math.min(a1,a2),1,H,["SWAP",rev?bb:aa,rev?aa:bb]);}
     for(let u=0;u<n;u++)if(position[u]>=0){const j=position[u],s=status[u],q=sites[j];if(s===0){offer(o+(16<<(7*j)),E,D,units(one[q],r),0,H-minH,["H",q,u]);continue;}
       if((D&inc[u])===inc[u]){
         if(s<=words[u].length){const op=words[u][s-1],x=op.startsWith("RX")?one[q]:zero;offer(o+(16<<(7*j)),E,D,units(x,r),0,H-(op.startsWith("RX")?minH:0),[op,q,u]);}
         else if(!a.order||a.order[pop(E)]===u){const T=E|1<<u;if(Number.isFinite(rel[T])&&rank[T]<=k-1&&boundary[T]<=k-1)offer(o^(O[j]<<(7*j)),T,D,Math.round(scale*delay*r),0,H-rel[E]+rel[T],["emit",q,u,u]);}
       }
     }
     for(let e=0;e<edges.length;e++)if(!(D>>e&1)){const [u,w]=edges[e],j=position[u],l=position[w];if(j>=0&&l>=0&&status[u]===1&&status[w]===1&&cz[sites[j]][sites[l]])offer(o,E,D|1<<e,units(cz[sites[j]][sites[l]],r),0,H-minCZ,["CZ",sites[j],sites[l],u,w]);}
   }
   if(stop==="exhausted"&&!incumbent)return {status:"infeasible",reason:"exhaustive physical search",expanded,generated,unique:best.size,relaxations,pruned,stale};
   const exact=stop!=="cap";if(exact)ck(incumbent,"terminal witness");
   const bound=exact?incumbent.cost:Math.min(lower,incumbent?.cost??Infinity);
   const out={status:exact?"optimal":incumbent?"bounded":"unfinished",expanded,generated,unique:best.size,relaxations,pruned,stale,stop,lowerUnits:bound};
   if(incumbent){out.costUnits=incumbent.cost;out.swaps=incumbent.swaps;out.trace=incumbent.trace;out.metrics=replay(a,G,incumbent.trace,incumbent);const n=signed(a,incumbent.trace);ck(n===N+a.n,"signed state witness "+a.name+" "+a.id);out.signedChecks=n;}
   return out;
 }
 const cases=new Map(),key=a=>[a.name,a.mode,a.id,a.sites.join(",")].join("|");
 function register(a,kind,baseline=null){const k=key(a);let c=cases.get(k);if(!c){c={arm:a,kinds:[],baseline:null};cases.set(k,c);}if(!c.kinds.includes(kind))c.kinds.push(kind);if(baseline)c.baseline=baseline;}
 for(const x of B.cases){const row=A.rows.find(r=>r.name===x.name);if(row.n>8||x.id.startsWith("suffix"))continue;const c=row.certificates.find(z=>z.id===(x.id==="direct"?"lc00000":x.id));ck(c&&x.sites.length<=4,"matched roster");register(from(row,c,x.mode,x.sites),"matched",x.minCost);}
 const ladder=[[143,144],[142,143,144],[136,142,143,144]];
 for(const row of A.rows.filter(x=>x.n===4))for(const c of row.certificates)for(const mode of ["free","fixed"])for(const sites of ladder)register(from(row,c,mode,sites),"four_vertex_frontier");
 for(const row of A.rows.filter(x=>["grid2x4","random8_1","random8_2"].includes(x.name)))for(const c of row.certificates)for(const mode of ["free","fixed"])if(c[mode].width<=3)register(from(row,c,mode,ladder[1]),"three_site_representation");
 const rows=[],summary={cases:cases.size,optimal:0,infeasible:0,bounded:0,unfinished:0,matched:0,matchedOptimal:0,matchedImproved:0,matchedSwapReduced:0,matchedLowerTime:0,expanded:0,generated:0,unique:0,relaxations:0,pruned:0,signedChecks:0,baselineSignedChecks:0,maxMatchedReduction:0};
 for(const {arm:a,kinds,baseline:b} of cases.values()){
   const G=setup(a);let baseline=null;
   if(b){const trace=decode(b.trace),metrics=replay(a,G,trace,{cost:b.optimalUnits,swaps:b.optimalSwaps});ck(Math.abs(metrics.serialScore-b.metrics.serialScore)<1e-9,"parent replay");const signedN=signed(a,trace);ck(signedN===N+a.n,"parent signed");summary.baselineSignedChecks+=signedN;baseline={trace,metrics};summary.matched++;}
   const result=solve(a,G,baseline,a.n===4?160000:110000);
   summary[result.status]++;for(const f of ["expanded","generated","unique","relaxations","pruned","signedChecks"])summary[f]+=result[f]??0;
   if(baseline){ck(result.metrics&&result.costUnits<=baseline.metrics.costUnits,"matched upper bound");if(result.status==="optimal")summary.matchedOptimal++;if(result.costUnits<baseline.metrics.costUnits){summary.matchedImproved++;summary.maxMatchedReduction=Math.max(summary.maxMatchedReduction,100*(baseline.metrics.costUnits-result.costUnits)/baseline.metrics.costUnits);}if(result.swaps<baseline.metrics.swaps)summary.matchedSwapReduced++;if(result.metrics.serialGateUs<baseline.metrics.serialGateUs-1e-10)summary.matchedLowerTime++;}
   rows.push({name:a.name,n:a.n,mode:a.mode,id:a.id,sites:a.sites,kinds,baseline:baseline?.metrics??null,initialLowerUnits:Number.isFinite(G.initialH)?G.initialH:null,result:{...result,trace:result.trace?encode(result.trace):undefined}});
 }
 const row=A.rows.find(x=>x.name==="ring4"),c=row.certificates.find(x=>x.id==="lc00000"),fixture=from(row,c,"free",ladder[1]),G=setup(fixture);
 const h=solve(fixture,G,null,200000,true),d=solve(fixture,G,null,200000,false);
 ck(h.status==="optimal"&&d.status==="optimal"&&h.costUnits===d.costUnits&&h.swaps===d.swaps,"zero-heuristic crosscheck");
 const missing=h.trace.filter((e,i)=>i!==h.trace.findIndex(x=>x[0]==="CZ"));ck(signed(fixture,missing)<0,"CZ mutation");
 const mutated=h.trace.slice(),at=mutated.findIndex(x=>x[0]==="emit");mutated.splice(at,0,["RZ+",mutated[at][1]]);ck(signed(fixture,mutated)<0,"phase mutation");
 const frontier=[];
 for(const name of ["path4","ring4","star4","complete4"])for(const mode of ["free","fixed"]){
   const r=rows.filter(x=>x.name===name&&x.mode===mode&&x.kinds.includes("four_vertex_frontier")),budgets=[];
   for(let m=2;m<=4;m++){
     const eligible=r.filter(x=>x.sites.length<=m),pool=eligible.filter(x=>x.result.metrics);
     ck(eligible.every(x=>["optimal","infeasible"].includes(x.result.status)),"frontier exact");
     if(!pool.length){ck(eligible.every(x=>x.result.status==="infeasible"),"infeasible budget");budgets.push({m,status:"infeasible"});continue;}
     const best=pool.slice().sort((a,b)=>a.result.costUnits-b.result.costUnits||a.result.swaps-b.result.swaps||(a.id<b.id?-1:a.id>b.id?1:0))[0];
     budgets.push({m,status:"optimal",id:best.id,sites:best.sites,costUnits:best.result.costUnits,score:best.result.metrics.serialScore,swaps:best.result.swaps,nativeCZ:best.result.metrics.nativeCZ,peakLive:best.result.metrics.peakLive});
   }frontier.push({name,mode,budgets});
 }
 summary.maxMatchedReduction=round(summary.maxMatchedReduction);
 return {schema:"cbc07-v1",scope:"Joint exact serial direct-edge graph-state scheduling, local Clifford corrections, and physical routing over retained representations and specified Fez site sets. Bounded larger-case search. Ideal external receiver.",parent:B.schema,delayUs:delay,scale,summary,controls:{ring4AStarExpanded:h.expanded,ring4DijkstraExpanded:d.expanded,matchedCostUnits:h.costUnits,missingCZRejected:true,phaseMutationRejected:true},frontier,rows,qpuSeconds:0};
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
    "../../../paper/strategy9/ix43q_phase_depth/results/calibration.json",
    "711fabd5e5c9d1fd9376e643bfce9217b9f4f29b"
  ]
];
const inputs=sources.map(([path,sha])=>{const b=readFileSync(new URL(path,import.meta.url));if(createHash("sha1").update("blob "+b.length).update(Buffer.from([0])).update(b).digest("hex")!==sha)throw Error("source blob mismatch "+path);return JSON.parse(b);});
console.log(JSON.stringify(study(...inputs)));
