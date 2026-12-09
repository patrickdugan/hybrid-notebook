// CBC11 joint routing and lifetime pattern databases.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
function study(A,B,D,C,P,Q,T,selection={kind:"all",start:0,stop:Infinity}){
 const ck=(v,m)=>{if(!v)throw Error(m)},scale=1e12,delay=1.684,round=x=>Number(x.toPrecision(12));
 const ids=Object.keys(C.qubit_properties).map(Number).sort((a,b)=>a-b),N=ids.length,p=C.instruction_properties,t2=ids.map(q=>1/(1e6*C.qubit_properties[q].t2));
 const gate=(x,z=0,h=0)=>({d:x.duration_seconds*1e6,c:-Math.log1p(-x.error),z,h}),add=(...a)=>({d:a.reduce((s,x)=>s+x.d,0),c:a.reduce((s,x)=>s+x.c,0),z:a.reduce((s,x)=>s+x.z,0),h:a.reduce((s,x)=>s+x.h,0)});
 const one=ids.map(q=>gate(p[`sx:${q}`],0,1)),zero={d:0,c:0,z:0,h:0};
 const cz=ids.map(a=>ids.map(b=>{const x=p[`cz:${a},${b}`]??p[`cz:${b},${a}`];return x?gate(x,1):null;}));
 const cx=cz.map((r,a)=>r.map((x,b)=>x?add(one[b],x,one[b]):null)),sw=cx.map((r,a)=>r.map((x,b)=>x?add(x,cx[b][a],x):null));
 const units=(x,rate)=>Math.round(scale*(x.c+x.d*rate)),pop=x=>{let n=0;while(x){x&=x-1;n++;}return n;},less=(a,b,c,d)=>a<c||(a===c&&b<d);
 ck(N===7&&B.schema==="cbc06-v1"&&D.schema==="cbc07-v1"&&C.backend==="ibm_fez"&&P.schema==="cbc08-v1"&&Q.schema==="cbc09-v1"&&T.schema==="cbc10-v1","scope");
 const jointLibraries=new Map();
function buildJoint(sites,links,fixed,minCZ){
 const m=sites.length,W=4096,E=links.length,ps=[],pb=Array.from({length:4},()=>Array(4).fill(0)),active=new Uint8Array(64);
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){pb[i][j]=pb[j][i]=1<<ps.length;ps.push([i,j]);}
 for(let P=1;P<64;P++)for(let e=0;e<6;e++)if(P>>e&1)active[P]|=(1<<ps[e][0])|(1<<ps[e][1]);
 const physical=Array.from({length:m},()=>new Uint8Array(m));for(const [i,j] of links)physical[i][j]=physical[j][i]=1;
 const by=Array.from({length:16},()=>[]),occ=new Uint8Array(W),near=new Uint8Array(W),relHalf=new Float64Array(W),moves=new Int16Array(W*E).fill(-1),wf=new Float64Array(W*E),ws=new Float64Array(W*E),gc=new Float64Array(W*6);
 for(let c=0;c<W;c++){
   const pos=Array.from({length:4},(_,i)=>(c>>(3*i))&7);let L=0,O=0,r=0,ok=true;
   for(let i=0;i<4;i++)if(pos[i]){const b=1<<(pos[i]-1);if(pos[i]>m||(O&b)){ok=false;break;}L|=1<<i;O|=b;r+=t2[sites[pos[i]-1]];}
   if(!ok)continue;
   by[L].push(c);occ[c]=O;
   relHalf[c]=Math.floor(units({c:0,d:delay},r)/2);
   for(let e=0;e<6;e++){const [i,j]=ps[e];if(pos[i]&&pos[j]&&physical[pos[i]-1][pos[j]-1]){
     near[c]|=1<<e;const residual=units(cz[sites[pos[i]-1]][sites[pos[j]-1]],r)-minCZ;ck(residual>=0,"joint nonnegative CZ residual");gc[c*6+e]=residual;}}
   for(let e=0;e<E;e++){
     const [i,j]=links[e],a=i+1,b=j+1;let q=c,k=0;
     for(let l=0;l<4;l++){if(pos[l]===a){q^=(a^b)<<(3*l);k++;}else if(pos[l]===b){q^=(a^b)<<(3*l);k++;}}
     if(!k)continue;
     const x=sw[sites[i]][sites[j]],y=sw[sites[j]][sites[i]],f=c*E+e;
     moves[f]=q;wf[f]=Math.min(units(x,r),units(y,r));
     // Split the unrounded gate-error charge by the moved endpoints. Charge only
     // tracked live rates, even when a second pattern is using the same SWAP.
     ws[f]=Math.min(Math.floor(scale*(x.c*k/2+x.d*r)),Math.floor(scale*(y.c*k/2+y.d*r)));
     ck(Number.isSafeInteger(wf[f])&&Number.isSafeInteger(ws[f])&&ws[f]>0&&ws[f]<=wf[f],"integer SWAP partition");
   }
 }
 const offsets=new Int32Array(1024).fill(-1),layers=[];let count=0;
 for(let F=0;F<16;F++)for(let P=0;P<64;P++)if((active[P]&F)===active[P]){offsets[F*64+P]=count*W;count++;layers.push([F,P]);}
 const at=(F,P,c)=>{const t=offsets[F*64+P];ck(t>=0,"joint layer");return t+c;};
 const stats={sites:sites.map(i=>ids[i]),fixed,tables:3,states:0,finite:0,unreachable:0,settled:0,bellman:0,seeds:0,swapArcs:0,witnesses:0,pointwise:0};
 function table(split,half){
   const V=new Float64Array(count*W).fill(Infinity);V[at(0,0,0)]=0;
   const weight=split?ws:wf;
   function allowed(F,L,P){let a=L&~active[P];if(fixed)a&=F&-F;return a;}
   for(const [F,P] of layers){if(!F)continue;const off=offsets[F*64+P];for(let L=F;;L=(L-1)&F){
     const states=by[L],heap=[];
     function push(c,d){let i=heap.length;heap.push([c,d]);while(i){const j=(i-1)>>1,y=heap[j];if(y[1]<d||(y[1]===d&&y[0]<=c))break;heap[i]=y;i=j;}heap[i]=[c,d];}
     function popHeap(){const x=heap[0],v=heap.pop();if(heap.length){let i=0;for(;;){let j=2*i+1;if(j>=heap.length)break;if(j+1<heap.length&&(heap[j+1][1]<heap[j][1]||(heap[j+1][1]===heap[j][1]&&heap[j+1][0]<heap[j][0])))j++;const y=heap[j];if(v[1]<y[1]||(v[1]===y[1]&&v[0]<=y[0]))break;heap[i]=y;i=j;}heap[i]=v;}return x;}
     function seeds(c,visit){
       for(let r=P&near[c];r;r&=r-1){const b=r&-r,e=31-Math.clz32(b);visit(gc[c*6+e]+V[at(F,P^b,c)]);}
       for(let r=F^L;r;r&=r-1){const u=31-Math.clz32(r&-r);for(let j=0;j<m;j++)if(!(occ[c]>>j&1))visit(V[off+(c|((j+1)<<(3*u)))]);}
       for(let r=allowed(F,L,P);r;r&=r-1){const b=r&-r,u=31-Math.clz32(b);visit((half?relHalf[c]:0)+V[at(F^b,P,c&~(7<<(3*u)))]);}
     }
     for(const c of states){let d=Infinity;seeds(c,x=>{d=Math.min(d,x);});if(Number.isFinite(d)){V[off+c]=d;push(c,d);}}
     while(heap.length){const [c,d]=popHeap();if(d!==V[off+c])continue;stats.settled++;
       // Reverse Dijkstra uses the predecessor's live-rate charge, not the successor's.
       for(let e=0;e<E;e++){const q=moves[c*E+e];if(q<0)continue;const t=d+weight[q*E+e];if(t<V[off+q]){V[off+q]=t;push(q,t);}}}
     for(const c of states){const d=V[off+c];stats.states++;if(Number.isFinite(d)){ck(Number.isSafeInteger(d)&&d>=0,"joint table integer");stats.finite++;}else stats.unreachable++;
       let best=Infinity;
       seeds(c,x=>{ck(d<=x,"joint seed Bellman");best=Math.min(best,x);stats.bellman++;stats.seeds++;});
       for(let e=0;e<E;e++){const q=moves[c*E+e];if(q<0)continue;ck(moves[q*E+e]===c,"joint inverse SWAP");const x=weight[c*E+e]+V[off+q];ck(d<=x,"joint swap Bellman");best=Math.min(best,x);stats.bellman++;stats.swapArcs++;}
       ck(best===d,"joint recurrence witness");if(Number.isFinite(d))stats.witnesses++;
     }
     if(!L)break;
   }}
   return V;
 }
 const full=table(false,false),split=table(true,false),half=table(true,true);
 for(let i=0;i<full.length;i++){ck(split[i]<=full[i]&&split[i]<=half[i],"joint table ordering");stats.pointwise++;}
 const single=at(1,0,0),low=Math.min(...sites.map(i=>Math.floor(units({c:0,d:delay},t2[i])/2)));
 ck(full[single]===0&&split[single]===0&&half[single]===low,"single release control");
 const tri=pb[0][1]|pb[0][2]|pb[1][2];
 if(m===3&&links.length===2){ck(full[at(7,tri,0)]>0&&split[at(7,tri,0)]>0,"triangle routed residual");}
 return {W,offsets,pb,full,split,half,stats,at};
}
function jointFactory(a,sites,links,pair,minCZ){
 const m=sites.length,n=a.n,fixed=!!a.order,key=sites.join(",")+"|"+Number(fixed);
 let db=jointLibraries.get(key);if(!db){db=buildJoint(sites,links,fixed,minCZ);jointLibraries.set(key,db);}
 const {W,offsets,pb,full,split,half,at}=db,neighbors=Array(n).fill(0);
 for(const [u,v] of a.edges){neighbors[u]|=1<<v;neighbors[v]|=1<<u;}
 const rank=Array.from({length:n},(_,i)=>a.order?a.order.indexOf(i):i),candidates=[],singletons=[];
 function make(labels){const ls=labels.slice().sort((u,v)=>rank[u]-rank[v]);let P=0,es=[],mask=0,F=(1<<ls.length)-1;
   for(let i=0;i<ls.length;i++){mask|=1<<ls[i];for(let j=i+1;j<ls.length;j++)if(neighbors[ls[i]]&(1<<ls[j])){const b=pb[i][j];P|=b;es.push([ls[i],ls[j],b]);}}
   if(!P&&ls.length>1)return null;const index=at(F,P,0),rf=full[index],rs=split[index],rh=half[index];
   ck(Number.isFinite(rf)&&Number.isFinite(rs)&&Number.isFinite(rh),"joint feasible abstract root "+a.name);
   return {ls,es,mask,rf,rs,rh};
 }
 for(let i=0;i<n;i++)singletons.push(make([i]));
 function enumerate(start,ls){if(ls.length>=2){const p=make(ls);if(p)candidates.push(p);}if(ls.length<4)for(let i=start;i<n;i++)enumerate(i+1,[...ls,i]);}
 enumerate(0,[]);
 const selected=new Map(),parts0=[],seen=new Set();
 function cmp(a,b,f){const x=f(a),y=f(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return y[i]-x[i];return a.mask-b.mask;}
 const fs=[p=>[p.rs,p.rf,p.es.length],p=>[p.rf,p.rs,p.es.length],p=>[p.rs/p.ls.length,p.es.length/p.ls.length,p.rf],p=>[p.es.length/p.ls.length,p.rs,p.rf]];
 for(const f of fs){
   let used=0,part=[];for(const p of candidates.slice().sort((a,b)=>cmp(a,b,f)))if(!(used&p.mask)){used|=p.mask;part.push(p);}
   for(const p of singletons)if(!(used&p.mask)){used|=p.mask;part.push(p);}
   ck(used===(1<<n)-1,"joint partition covers labels");
   const k=part.map(p=>p.mask).sort((a,b)=>a-b).join(",");if(seen.has(k))continue;seen.add(k);
   let mask=0;for(const p of part){ck(!(mask&p.mask),"joint disjoint labels");mask|=p.mask;selected.set(p.mask,p);}parts0.push(part.map(p=>p.mask));
 }
 for(const p of candidates.slice().sort((a,b)=>cmp(a,b,fs[1])).slice(0,3))selected.set(p.mask,p);
 const patterns=[...selected.values()],index=new Map(patterns.map((p,i)=>[p.mask,i])),parts=parts0.map(p=>p.map(k=>index.get(k)));
 const pos=new Int8Array(n),v0=new Float64Array(patterns.length),vh=new Float64Array(patterns.length),stats={queries:0,positive:0,additiveWins:0,halfPositive:0,largestJoint:0,largestHalf:0};
 function query(o,E,D){
   stats.queries++;pos.fill(-1);for(let i=0;i<m;i++)if(o[i])pos[(o[i]&31)-1]=i;
   let f=0,s=0,h=0;
   for(let i=0;i<patterns.length;i++){
     const p=patterns[i];let F=0,P=0,c=0;
     for(let j=0;j<p.ls.length;j++){const u=p.ls[j];if(E>>u&1)continue;F|=1<<j;if(pos[u]>=0)c|=(pos[u]+1)<<(3*j);}
     for(const [u,v,b] of p.es){if((E>>u&1)||(E>>v&1))continue;const x=pos[u],y=pos[v];if(x>=0&&y>=0&&(D&pair[x][y]))continue;P|=b;}
     const z=offsets[F*64+P]+c;ck(offsets[F*64+P]>=0,"joint projected layer");
     f=Math.max(f,full[z]);v0[i]=split[z];vh[i]=half[z];
   }
   for(const part of parts){let x=0,y=0;for(const i of part){x+=v0[i];y+=vh[i];}s=Math.max(s,x);h=Math.max(h,y);}
   const J=Math.max(f,s);if(J>0)stats.positive++;if(s>f)stats.additiveWins++;if(h>0)stats.halfPositive++;
   if(Number.isFinite(J))stats.largestJoint=Math.max(stats.largestJoint,J);if(Number.isFinite(h))stats.largestHalf=Math.max(stats.largestHalf,h);
   return [J,h];
 }
 return {query,stats,table:db.stats,info:{candidatePatterns:candidates.length,selectedPatterns:patterns.length,partitions:parts.map(p=>p.map(i=>patterns[i].ls)),root:{full:Math.max(0,...patterns.map(p=>p.rf)),split:Math.max(0,...parts.map(p=>p.reduce((z,i)=>z+patterns[i].rs,0))),half:Math.max(0,...parts.map(p=>p.reduce((z,i)=>z+patterns[i].rh,0)))}}};
}
function verifyJointTrace(a,G,trace,expected){
 const o=Array(G.m).fill(0),position=new Map(G.sites.map((x,i)=>[x,i]));let E=0,D=0,g=0,routing=0,czRes=0,halfRel=0,rows=[];
 for(const ev of trace){
   const b=G.bound(o,E,D,true);ck(b&&Number.isSafeInteger(b.h),"joint trace bound");
   rows.push([b.h,b.routingCost,b.nonroutingLower,b.jointCost,b.jointHalfCost,g,routing,czRes,halfRel]);
   const [op,u,v,w,y]=ev,j=position.get(u);ck(j!==undefined,"trace site");const r=G.rate[b.occ];
   if(op==="init")o[j]=v+1;
   else if(op==="SWAP"){const l=position.get(v),x=units(sw[u][v],r);g+=x;routing+=x;[o[j],o[l]]=[o[l],o[j]];D=G.swapped(D,j,l);}
   else if(op==="CZ"){const l=position.get(v),x=units(cz[u][v],r);g+=x;czRes+=x-G.minCZ;D|=G.pair[j][l];}
   else if(op==="emit"){const x=Math.round(scale*delay*r);g+=x;halfRel+=Math.floor(x/2);E|=1<<v;o[j]=0;D&=~G.incident[j];}
   else{g+=units(op.startsWith("RZ")?zero:one[u],r);o[j]+=32;}
 }
 const b=G.bound(o,E,D,true);ck(b&&b.h===0&&E===G.F&&g===expected,"joint terminal");
 for(const [h,R,L,J,Jh,c,rc,zc,ec] of rows){
   ck(h<=g-c,"total suffix admissibility");
   ck(R<=routing-rc,"routing suffix admissibility");
   ck(L<=g-c-(routing-rc),"CBC10 nonrouting suffix admissibility");
   ck(J<=routing-rc+czRes-zc,"joint route/CZ suffix admissibility");
   ck(Jh<=routing-rc+czRes-zc+halfRel-ec,"half-release joint suffix admissibility");
 }
 return rows.length+1;
}
 const lifeLibraries=new Map();
function lifetimeFactory(a,sites,links,pair,adj,union,rel,release,prefix,minH,minCZ,sxNeed){
 const n=a.n,m=sites.length,F=(1<<n)-1,S=F+1;
 const hc=new Float64Array(m+1).fill(Infinity),cc=new Float64Array(m+1).fill(Infinity);
 for(let mask=1;mask<1<<m;mask++){
   const k=pop(mask),rate=sites.reduce((s,q,j)=>s+((mask>>j&1)?t2[q]:0),0);
   for(let j=0;j<m;j++)if(mask>>j&1)hc[k]=Math.min(hc[k],units(one[sites[j]],rate));
   for(const [i,j] of links)if((mask>>i&1)&&(mask>>j&1))cc[k]=Math.min(cc[k],units(cz[sites[i]][sites[j]],rate));
 }
 ck(hc[1]===minH&&cc[2]===minCZ,"base gate cost parity");
 for(let k=2;k<=m;k++)ck(hc[k]>=hc[k-1],"H monotonicity");
 for(let k=3;k<=m;k++)ck(cc[k]>=cc[k-1],"CZ monotonicity");
 const dh=Array.from(hc,x=>x-minH),dc=Array.from(cc,x=>x-minCZ);
 const key=sites.join(",");let db=lifeLibraries.get(key);
 if(!db){
   const edges=[],pbit=Array.from({length:4},()=>Array(4).fill(0)),active=new Uint8Array(64);
   for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){pbit[i][j]=pbit[j][i]=1<<edges.length;edges.push([i,j]);}
   for(let P=1;P<64;P++)for(let e=0;e<6;e++)if(P>>e&1){const [i,j]=edges[e];active[P]|=(1<<i)|(1<<j);}
   const V=new Float64Array(1024).fill(Infinity);V[0]=0;let states=1,finite=1,bellman=0,witnesses=0;
   function arcs(P,L,visit){const A=active[P],k=pop(L);
     if(k<m)for(let x=A^L;x;x&=x-1)visit(V[P*16+(L|(x&-x))]);
     for(let e=0;e<6;e++)if(P>>e&1){const [i,j]=edges[e];if((L>>i&1)&&(L>>j&1)){const Q=P^(1<<e);visit(dc[k]+V[Q*16+(L&active[Q])]);}}
   }
   for(let P=1;P<64;P++){const A=active[P];for(let L=A;;L=(L-1)&A){if(pop(L)<=m){let v=Infinity;arcs(P,L,x=>{v=Math.min(v,x);});V[P*16+L]=v;states++;if(Number.isFinite(v))finite++;}if(!L)break;}}
   for(let P=1;P<64;P++){const A=active[P];for(let L=A;;L=(L-1)&A){if(pop(L)<=m){const d=V[P*16+L];let v=Infinity;arcs(P,L,x=>{ck(d<=x,"spectator Bellman");v=Math.min(v,x);bellman++;});ck(d===v,"spectator witness");if(Number.isFinite(d)){ck(Number.isSafeInteger(d)&&d>=0,"exact residual");witnesses++;}}if(!L)break;}}
   if(m>=3){const tri=pbit[0][1]|pbit[0][2]|pbit[1][2];ck(V[tri*16]===dc[3],"triangle residual control");ck(V[(pbit[0][1]|pbit[1][2])*16]===0,"path residual control");}
   db={V,pbit,active,stats:{sites:sites.map(i=>ids[i]),states,finite,bellman,witnesses}};lifeLibraries.set(key,db);
 }
 const {V,pbit,active}=db,edgeIds=Array.from({length:n},()=>new Int16Array(n).fill(-1));
 a.edges.forEach(([u,v],i)=>{edgeIds[u][v]=edgeIds[v][u]=i;});
 const candidates=[];
 function make(ls){let P=0,es=[],mask=0n;for(let i=0;i<ls.length;i++)for(let j=i+1;j<ls.length;j++){const e=edgeIds[ls[i]][ls[j]];if(e>=0){const b=pbit[i][j];P|=b;es.push([ls[i],ls[j],b]);mask|=1n<<BigInt(e);}}if(es.length>=2){const root=V[P*16];ck(Number.isFinite(root),"feasible pattern root");candidates.push({ls,es,mask,root});}}
 function enumerate(start,ls){if(ls.length>=3)make(ls);if(ls.length<4)for(let i=start;i<n;i++)enumerate(i+1,[...ls,i]);}enumerate(0,[]);
 const selected=new Map(),partitions=[],seenParts=new Set();
 for(const f of [p=>[p.root,p.es.length],p=>[p.root/p.es.length,p.root,p.es.length],p=>[p.es.length/p.ls.length,p.root,p.es.length]]){
   const sorted=candidates.slice().sort((a,b)=>{const x=f(a),y=f(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return y[i]-x[i];return a.mask<b.mask?-1:a.mask>b.mask?1:0;});
   let mask=0n,part=[];for(const p of sorted)if((mask&p.mask)===0n){mask|=p.mask;part.push(p);}
   const k=part.map(p=>p.mask.toString(16)).sort().join(",");if(seenParts.has(k))continue;seenParts.add(k);
   let charged=0n;for(const p of part){ck((charged&p.mask)===0n,"edge disjoint");charged|=p.mask;selected.set(p.mask,p);}partitions.push(part.map(p=>p.mask));
 }
 const patterns=[...selected.values()],index=new Map(patterns.map((p,i)=>[p.mask,i])),parts=partitions.map(p=>p.map(k=>index.get(k))),vals=new Float64Array(patterns.length);
 const pending=new Uint16Array(n),status=new Int8Array(n),ordered=new Int8Array(m),memo=[new Map(),new Map(),new Map(),new Map()],fixedMemo=new Map(),cache=new Map();
 const stats={queries:0,evaluated:0,cacheHits:0,strict:0,releaseStrict:0,patternPositive:0,firstGatePositive:0,patternWins:0,maxExtra:0,suffixCacheHits:0,suffixCacheMisses:0,jointStrict:0,halfStrict:0,maxJointExtra:0};
 const B=E=>union[E]&(F^E);
 // Free-order lookahead tracks up to three additional releases. Fixed order tracks every remaining release.
 function suffix(E,X,depth){
   X&=F^E;X&=F^B(E);if(!X||E===F||depth===0)return rel[E];
   const memoMap=a.order?fixedMemo:memo[depth],key=E*S+X;
   if(memoMap.has(key)){stats.suffixCacheHits++;return memoMap.get(key);}stats.suffixCacheMisses++;
   let best=Infinity,R=a.order?1<<a.order[prefix[E]]:F^E;
   for(let r=R;r;r&=r-1){const b=r&-r,T=E|b,k=1+pop((B(T)|X)&(F^T));if(k<=m)best=Math.min(best,release[k]+suffix(T,X,a.order?depth:depth-1));}
   memoMap.set(key,best);return best;
 }
 function record(answer,old,R,J,Jh){
   const [z,rel0,pattern,fg,pwin,choices]=answer;
   if(rel0>old)stats.releaseStrict++;if(pattern>0)stats.patternPositive++;if(fg>0)stats.firstGatePositive++;if(pwin)stats.patternWins++;if(z>old){stats.strict++;if(Number.isFinite(z))stats.maxExtra=Math.max(stats.maxExtra,z-old);}
   let b=Infinity,b0=Infinity;
   for(const [rc,h,c] of choices){const x=rc+Math.max(R+Math.max(c,pattern),J);b0=Math.min(b0,h+x);b=Math.min(b,h+Math.max(x,Math.floor(rc/2)+Jh));}
   ck(b>=b0&&b0>=z+R,"joint dominance");
   if(b>z+R){stats.jointStrict++;if(Number.isFinite(b))stats.maxJointExtra=Math.max(stats.maxJointExtra,b-z-R);}
   if(b>b0)stats.halfStrict++;
   return {old:z,combined:b};
 }
 function query(o,E,D,L,oldRelease,R,J,Jh){
   stats.queries++;if(E===F)return {old:0,combined:0};
   // The relaxation depends on labels and completed logical pairs, not physical wire assignment.
   status.fill(-1);let needH=F^E,t=0;
   for(let i=0;i<m;i++)if(o[i]){const v=(o[i]&31)-1;status[v]=o[i]>>5;if(status[v]>0)needH&=F^(1<<v);}
   let K=0,progress=0;
   for(let v=0;v<n;v++)if(L>>v&1){let i=o.findIndex(x=>x&&(x&31)===v+1);ordered[t]=i;progress|=status[v]<<(3*t);t++;}
   let kbit=0;for(let i=0;i<t;i++)for(let j=i+1;j<t;j++){if(D&pair[ordered[i]][ordered[j]])K|=1<<kbit;kbit++;}
   const k=String.fromCharCode(E,L,K&65535,K>>>16,progress&65535,progress>>>16);
   if(cache.has(k)){stats.cacheHits++;return record(cache.get(k),oldRelease,R,J,Jh);}
   stats.evaluated++;const remaining=F^E,count=pop(L);
   for(let u=0;u<n;u++)pending[u]=(remaining>>u&1)?adj[u]&remaining:0;
   for(let i=0;i<m;i++)if(o[i])for(let j=i+1;j<m;j++)if(o[j]&&(D&pair[i][j])){const u=(o[i]&31)-1,v=(o[j]&31)-1;pending[u]&=F^(1<<v);pending[v]&=F^(1<<u);}
   let pattern=0;
   for(let i=0;i<patterns.length;i++){const p=patterns[i];let P=0,Lp=0;for(const [u,v,b] of p.es)if(pending[u]&(1<<v))P|=b;const act=active[P];for(let j=0;j<p.ls.length;j++)if((act>>j&1)&&(L>>p.ls[j]&1))Lp|=1<<j;vals[i]=V[P*16+Lp];}
   for(const part of parts){let z=0;for(const i of part)z+=vals[i];pattern=Math.max(pattern,z);}
   let best=Infinity,bestRelease=Infinity,fg=0,pwin=0,options=a.order?1<<a.order[prefix[E]]:remaining;const choices=[];
   if(Number.isFinite(pattern))for(let r=options;r;r&=r-1){
     const b=r&-r,v=31-Math.clz32(b),T=E|b,live=L|b|B(T),k=pop(live);
     if(k>m||!Number.isFinite(rel[T]))continue;
     const rc=release[k]+suffix(T,live&(F^T),3);if(!Number.isFinite(rc))continue;bestRelease=Math.min(bestRelease,rc);
     let h=0,c=0;
     for(let x=needH&(b|(adj[v]&remaining));x;x&=x-1)h+=dh[Math.max(1,count+Number(!(L&(x&-x))))];
     const st=Math.max(0,status[v]),rx=sxNeed[v][st]-Number(st===0);ck(rx>=0,"RX count");h+=rx*dh[k];
     for(let x=pending[v];x;x&=x-1)c+=dc[count+Number(!(L&b))+Number(!(L&(x&-x)))];
     choices.push([rc,h,c]);const f=rc+h+Math.max(c,pattern);
     if(f<best){best=f;fg=h+c;pwin=Number(pattern>c);}
   }
   ck(bestRelease>=oldRelease&&best>=oldRelease,"lifetime dominance");
   const answer=[best,bestRelease,pattern,fg,pwin,choices];cache.set(k,answer);return record(answer,oldRelease,R,J,Jh);
 }
 const root=Math.max(0,...parts.map(p=>p.reduce((s,i)=>s+patterns[i].root,0)));
 return {query,stats,table:db.stats,info:{rootPatternUnits:root,candidatePatterns:candidates.length,selectedPatterns:patterns.length,partitions:parts.map(p=>p.map(i=>patterns[i].ls)),minHByOccupancy:Array.from(hc,x=>Number.isFinite(x)?x:null),minCZByOccupancy:Array.from(cc,x=>Number.isFinite(x)?x:null),freeHorizon:4,fixedHorizon:n}};
}
 const pdbLibraries=new Map();
function buildPDB(sites,links){
 const m=sites.length,W=4096,E=links.length,ps=[],pbit=Array.from({length:4},()=>Array(4).fill(0));
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){pbit[i][j]=pbit[j][i]=1<<ps.length;ps.push([i,j]);}
 const active=new Uint8Array(64),keep=new Uint16Array(16);
 for(let a=0;a<16;a++)for(let i=0;i<4;i++)if(a>>i&1)keep[a]|=7<<(3*i);
 for(let P=1;P<64;P++)for(let e=0;e<6;e++)if(P>>e&1)active[P]|=(1<<ps[e][0])|(1<<ps[e][1]);
 const base=links.map(([i,j])=>Math.min(units(sw[sites[i]][sites[j]],Math.min(t2[sites[i]],t2[sites[j]])),units(sw[sites[j]][sites[i]],Math.min(t2[sites[i]],t2[sites[j]]))));
 const adj=Array.from({length:m},()=>new Uint8Array(m));for(const [i,j] of links)adj[i][j]=adj[j][i]=1;
 const by=Array.from({length:16},()=>[]),occupied=new Uint8Array(W),near=new Uint8Array(W),moves=new Int16Array(W*E).fill(-1),count=new Uint8Array(W*E);
 for(let c=0;c<W;c++){
   const pos=Array.from({length:4},(_,i)=>(c>>(3*i))&7);let L=0,O=0,valid=true;
   for(let i=0;i<4;i++)if(pos[i]){const b=1<<(pos[i]-1);if(pos[i]>m||O&b){valid=false;break;}L|=1<<i;O|=b;}
   if(!valid)continue;
   by[L].push(c);occupied[c]=O;
   for(let e=0;e<6;e++){const [i,j]=ps[e];if(pos[i]&&pos[j]&&adj[pos[i]-1][pos[j]-1])near[c]|=1<<e;}
   for(let e=0;e<E;e++){const [i,j]=links[e],a=i+1,b=j+1;let q=c,k=0;for(let l=0;l<4;l++){if(pos[l]===a){q^=(a^b)<<(3*l);k++;}else if(pos[l]===b){q^=(a^b)<<(3*l);k++;}}if(k){moves[c*E+e]=q;count[c*E+e]=k;}}
 }
 const stats={sites:sites.map(i=>ids[i]),tables:2,reachable:0,unreachable:0,bellman:0,settled:0,abstractStates:0,seedTransitions:0,swapTransitions:0};
 function table(split){
   const V=new Float64Array(64*W).fill(Infinity);V[0]=0;
   function edgeWeight(c,e){return split?Math.floor(base[e]/2)*count[c*E+e]:base[e];}
   for(let P=1;P<64;P++){const A=active[P],off=P*W;for(let L=A;;L=(L-1)&A){
     const states=by[L],heap=[];
     function push(c,d){let i=heap.length;const x=[c,d];heap.push(x);while(i){const j=(i-1)>>1,y=heap[j];if(y[1]<d||(y[1]===d&&y[0]<=c))break;heap[i]=y;i=j;}heap[i]=x;}
     function popHeap(){const x=heap[0],v=heap.pop();if(heap.length){let i=0;for(;;){let j=2*i+1;if(j>=heap.length)break;if(j+1<heap.length&&(heap[j+1][1]<heap[j][1]||(heap[j+1][1]===heap[j][1]&&heap[j+1][0]<heap[j][0])))j++;const y=heap[j];if(v[1]<y[1]||(v[1]===y[1]&&v[0]<=y[0]))break;heap[i]=y;i=j;}heap[i]=v;}return x;}
     function seeds(c,visit){
       for(let r=P&near[c];r;r&=r-1){const Q=P^(r&-r);visit(V[Q*W+(c&keep[active[Q]])]);}
       for(let r=A^L;r;r&=r-1){const l=31-Math.clz32(r&-r);for(let j=0;j<m;j++)if(!(occupied[c]>>j&1))visit(V[off+(c|((j+1)<<(3*l)))]);}
     }
     for(const c of states){let d=Infinity;seeds(c,x=>{d=Math.min(d,x);});if(Number.isFinite(d)){V[off+c]=d;push(c,d);}}
     while(heap.length){const [c,d]=popHeap();if(d!==V[off+c])continue;stats.settled++;for(let e=0;e<E;e++){const q=moves[c*E+e];if(q<0)continue;const x=d+edgeWeight(c,e);if(x<V[off+q]){V[off+q]=x;push(q,x);}}}
     for(const c of states){const d=V[off+c];stats.abstractStates++;if(Number.isFinite(d)){ck(Number.isSafeInteger(d)&&d>=0,"PDB exact integer");stats.reachable++;}else stats.unreachable++;
       seeds(c,x=>{ck(d<=x,"PDB allocation/interaction Bellman");stats.bellman++;stats.seedTransitions++;});
       for(let e=0;e<E;e++){const q=moves[c*E+e];if(q<0)continue;ck(d<=edgeWeight(c,e)+V[off+q],"PDB swap Bellman");ck(moves[q*E+e]===c&&count[c*E+e]===count[q*E+e],"PDB inverse SWAP");stats.bellman++;stats.swapTransitions++;}
     }
     if(L===0)break;
   }}
   return V;
 }
 const full=table(false),split=table(true);
 for(let P=0;P<64;P++)for(let c=0;c<W;c++)ck(split[P*W+c]<=full[P*W+c],"partition <= full");
 // Triangle on a three-site path: one full-price adjacent SWAP suffices and is necessary.
 const triangle=(1<<0)|(1<<1)|(1<<3);
 if(m===3&&links.length===2)ck(full[triangle*W]===Math.min(...base),"triangle root control");
 return {W,full,split,active,pbit,ps,stats};
}
function patternFactory(a,sites,links,pair){
 const cacheKey=sites.join(",");let db=pdbLibraries.get(cacheKey);if(!db){db=buildPDB(sites,links);pdbLibraries.set(cacheKey,db);}
 const {W,full,split,active,pbit}=db,n=a.n,m=sites.length;
 const edgeMasks=Array(n).fill(0);for(const [u,v] of a.edges){edgeMasks[u]|=1<<v;edgeMasks[v]|=1<<u;}
 function make(labels){
   let P=0,mask=0,es=[];for(let i=0;i<labels.length;i++){mask|=1<<labels[i];for(let j=i+1;j<labels.length;j++)if(edgeMasks[labels[i]]&(1<<labels[j])){const bit=pbit[i][j];P|=bit;es.push([labels[i],labels[j],bit]);}}
   if(!P)return null;const rootFull=full[P*W],rootSplit=split[P*W];ck(Number.isFinite(rootFull)&&Number.isFinite(rootSplit),"feasible pattern root");
   return {labels,mask,P,es,rootFull,rootSplit};
 }
 const candidates=[];
 function enumSets(start,ls){if(ls.length>=2){const p=make(ls);if(p)candidates.push(p);}if(ls.length<4)for(let i=start;i<n;i++)enumSets(i+1,[...ls,i]);}
 enumSets(0,[]);
 const partitions=[],keys=new Set(),selected=new Map();
 const selectors=[
   p=>[p.rootSplit,p.rootFull,p.es.length,-p.labels.length],
   p=>[p.rootFull,p.rootSplit,p.es.length,p.labels.length],
   p=>[p.rootSplit/p.labels.length,p.es.length/p.labels.length,p.rootFull,-p.labels.length],
   p=>[p.es.length/p.labels.length,p.rootSplit,p.rootFull,p.labels.length],
   p=>[p.rootSplit,p.es.length,p.rootFull,p.labels.length]
 ];
 function compare(x,y,fn,reverse){const u=fn(x),v=fn(y);for(let i=0;i<u.length;i++)if(u[i]!==v[i])return v[i]-u[i];return reverse?y.mask-x.mask:x.mask-y.mask;}
 for(let r=0;r<selectors.length;r++){
   let used=0,part=[];for(const p of candidates.slice().sort((x,y)=>compare(x,y,selectors[r],r%2===1)))if(!(used&p.mask)){part.push(p);used|=p.mask;}
   const key=part.map(x=>x.mask).sort((a,b)=>a-b).join(",");if(keys.has(key))continue;keys.add(key);
   let verify=0;for(const p of part){ck(!(verify&p.mask),"partition disjoint");verify|=p.mask;selected.set(p.mask,p);}partitions.push(part.map(p=>p.mask));
 }
 // Include best individual root patterns even when a greedy partition leaves them out.
 for(const p of candidates.slice().sort((x,y)=>compare(x,y,selectors[1],false)).slice(0,3))selected.set(p.mask,p);
 const patterns=[...selected.values()],index=new Map(patterns.map((p,i)=>[p.mask,i])),parts=partitions.map(p=>p.map(x=>index.get(x)));
 const position=new Int8Array(n),sv=new Float64Array(patterns.length),dynamicCache=new Map();
 const pmasks=[];for(let s=1;s<1<<m;s++){const k=pop(s);if(k<2||k>4)continue;const ls=[];for(let i=0;i<m;i++)if(s>>i&1)ls.push(i);
   let es=[],bits=0;for(let i=0;i<ls.length;i++)for(let j=i+1;j<ls.length;j++){let b=pair[ls[i]][ls[j]];bits|=b;es.push([b,pbit[i][j]]);}
   pmasks.push({mask:s,ls,es,bits});
 }
 const stats={queries:0,stronger:0,positive:0,staticPositive:0,dynamicPositive:0,additiveWins:0,dynamicHits:0,dynamicMisses:0,maxExtra:0};
 function dynamic(bad){
   if(!bad)return [0,0];if(dynamicCache.has(bad)){stats.dynamicHits++;return dynamicCache.get(bad);}stats.dynamicMisses++;
   let live=0;for(let i=0;i<m;i++)for(let j=i+1;j<m;j++)if(bad&pair[i][j])live|=(1<<i)|(1<<j);
   const weights=new Float64Array(1<<m),dp=new Float64Array(1<<m);let f=0;
   for(const p of pmasks){if((p.mask&live)!==p.mask||!(bad&p.bits))continue;let P=0;for(const [b,d] of p.es)if(bad&b)P|=d;let c=0;for(let i=0;i<p.ls.length;i++)if(active[P]>>i&1)c|=(p.ls[i]+1)<<(3*i);
     f=Math.max(f,full[P*W+c]);weights[p.mask]=split[P*W+c];}
   for(let S=1;S<1<<m;S++){if(S&~live)continue;const b=S&-S;let v=dp[S^b];for(let T=S;T;T=(T-1)&S)if((T&b)&&weights[T])v=Math.max(v,weights[T]+dp[S^T]);dp[S]=v;}
   const r=[f,dp[live]];dynamicCache.set(bad,r);return r;
 }
 function query(o,E,D,bad,old){
   stats.queries++;position.fill(-1);for(let i=0;i<m;i++)if(o[i])position[(o[i]&31)-1]=i;
   let sf=0,ss=0;
   for(let i=0;i<patterns.length;i++){
     const p=patterns[i];let P=0;for(const [u,v,bit] of p.es){if((E>>u&1)||(E>>v&1))continue;const a=position[u],b=position[v];if(a>=0&&b>=0&&(D&pair[a][b]))continue;P|=bit;}
     let c=0;for(let j=0;j<p.labels.length;j++)if(active[P]>>j&1){const pos=position[p.labels[j]];if(pos>=0)c|=(pos+1)<<(3*j);}
     sf=Math.max(sf,full[P*W+c]);sv[i]=split[P*W+c];
   }
   for(const part of parts){let s=0;for(const i of part)s+=sv[i];ss=Math.max(ss,s);}
   const [df,ds]=dynamic(bad),val=Math.max(old,sf,ss,df,ds);
   if(Math.max(sf,ss)>0)stats.staticPositive++;if(Math.max(df,ds)>0)stats.dynamicPositive++;
   if(Math.max(ss,ds)>Math.max(old,sf,df))stats.additiveWins++;
   if(val>0)stats.positive++;if(val>old){stats.stronger++;if(Number.isFinite(val))stats.maxExtra=Math.max(stats.maxExtra,val-old);}
   return val;
 }
 const root={full:Math.max(0,...patterns.map(p=>p.rootFull)),split:Math.max(0,...parts.map(p=>p.reduce((s,i)=>s+patterns[i].rootSplit,0)))};
 return {query,stats,info:{candidatePatterns:candidates.length,patterns:patterns.map(p=>({labels:p.labels,edges:p.es.length,rootFull:p.rootFull,rootSplit:p.rootSplit})),partitions,root}};
}
function verifyBoundTrace(a,G,trace,expected){
 const o=Array(G.m).fill(0),position=new Map(G.sites.map((x,i)=>[x,i]));let E=0,D=0,g=0,routing=0,rows=[];
 for(const ev of trace){const b=G.bound(o,E,D,true);ck(b&&Number.isSafeInteger(b.h),"trace bound state");rows.push([b.h,b.routingCost??0,g,routing]);const [op,u,v,w,y]=ev,j=position.get(u);ck(j!==undefined,"trace physical slot");const r=G.rate[b.occ];
   if(op==="init")o[j]=v+1;
   else if(op==="SWAP"){const l=position.get(v),x=units(sw[u][v],r);g+=x;routing+=x;[o[j],o[l]]=[o[l],o[j]];D=G.swapped(D,j,l);}
   else if(op==="CZ"){const l=position.get(v);g+=units(cz[u][v],r);D|=G.pair[j][l];}
   else if(op==="emit"){g+=Math.round(scale*delay*r);E|=1<<v;o[j]=0;D&=~G.incident[j];}
   else{g+=units(op.startsWith("RZ")?zero:one[u],r);o[j]+=32;}
 }
 const b=G.bound(o,E,D,true);ck(b&&b.h===0&&E===G.F&&g===expected,"bound trace terminal");
 for(const [h,r,c,rc] of rows){ck(h<=g-c,"total admissibility along trace");ck(r<=routing-rc,"routing cost partition along trace");ck(h-r<=g-c-(routing-rc),"gate/release partition along trace");}
 return rows.length+1;
}
 function arm(x){
   const row=A.rows.find(r=>r.name===x.name),c=row.certificates.find(c=>c.id===(x.id==="direct"?"lc00000":x.id));
   ck(c,"retained representation");const words=Array.from({length:row.n},()=>[]);
   for(const [g,v] of c.free.events)if(g.startsWith("RX")||g.startsWith("RZ"))words[v].push(g);
   ck(words.every(w=>w.length<=6),"correction status range");
   return {name:x.name,mode:x.mode,id:x.id,n:row.n,sites:x.sites,edges:c.graphEdges,orig:row.certificates.find(c=>c.id==="lc00000").graphEdges,words,order:x.mode==="fixed"?row.fixedOutputOrder:null};
 }
 function setup(a,symmetry=true,usePatterns=true){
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
   const patterns=usePatterns?patternFactory(a,sites,links,pair):null;
   const life=lifetimeFactory(a,sites,links,pair,adj,union,rel,release,prefix,minH,minCZ,sxNeed);
   const joint=jointFactory(a,sites,links,pair,minCZ);
   function bound(o,E,D,strong=true){
     let L=0,sx=sumSX[F^E],occ=0,bad=0,far=0,badMask=0;
     for(let i=0;i<m;i++)if(o[i]){const u=(o[i]&31)-1;L|=1<<u;occ|=1<<i;sx-=sxNeed[u][0]-sxNeed[u][o[i]>>5];}
     if(!can[E|L])return null;
     const k=pop(occ);if(boundary[E]>k)return null;
     const r=strong?first(E,L):rel[E];if(!Number.isFinite(r))return null;
     const e=induced[F^E]-pop(D);ck(e>=0&&sx>=0,"remaining gate count");
     if(strong)for(let i=0;i<m;i++)if(o[i])for(let j=i+1;j<m;j++)if(o[j]&&!(D&pair[i][j])&&(adj[(o[i]&31)-1]&(1<<((o[j]&31)-1)))&&dist[i][j]>1){bad++;badMask|=pair[i][j];far=Math.max(far,dist[i][j]-1);}
     const moves=Math.max(far,Math.ceil(bad/maxNew));
     const old=moves*minSwap,routingCost=patterns&&strong?patterns.query(o,E,D,badMask,old):old;if(!Number.isFinite(routingCost))return null;
     const [J,Jh]=strong?joint.query(o,E,D):[0,0];if(!Number.isFinite(J)||!Number.isFinite(Jh))return null;
     const lc=strong?life.query(o,E,D,L,r,routingCost,J,Jh):{old:r,combined:r+routingCost};if(!Number.isFinite(lc.combined))return null;
     const base=e*minCZ+sx*minH;
     return {h:lc.combined+base,nonroutingLower:lc.old+base,L,occ,moves,routingCost,jointCost:J,jointHalfCost:Jh};
   }
   function swapped(D,i,j){let x=D;for(let k=0;k<m;k++)if(k!==i&&k!==j){const a=pair[i][k],b=pair[j][k];if(Boolean(D&a)!==Boolean(D&b))x^=a|b;}return x;}
   return {n,m,F,sites,adj,rate,links,dist,pair,incident,can,rel,boundary,groups,canonical,bound,swapped,minSwap,firstCache,patterns,life,joint,minCZ};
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
     generated++;const K=canonical(o,E,D),old=seen.get(K);if(old!==undefined){const q=nodes[old];if(q.E!==E||q.o.some((x,i)=>x!==o[i]))merges++;if(!less(g,k,q.g,q.swaps))return;}
     const b=bound(o,E,D,strong);if(!b){pruned++;return;}const f=g+b.h;ck(Number.isSafeInteger(g)&&Number.isSafeInteger(b.h)&&Number.isSafeInteger(f),"integer");
     if(incumbent&&!less(f,k,incumbent.cost,incumbent.swaps)){pruned++;return;}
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


 const controls=[],rows=[];
 function incumbent(a,G,trace,cost,swaps){const t=decode(trace),r=replay(a,G,t,{cost,swaps}),s=signed(a,t);ck(s===N+a.n,"signed witness");return {inc:{cost,swaps,trace:t},metrics:r,signedChecks:s,boundChecks:verifyJointTrace(a,G,t,cost)};}
 const small=B.cases.filter(x=>!x.id.startsWith("suffix")&&A.rows.find(r=>r.name===x.name).n<=8).map(x=>({source:"CBC07",row:D.rows.find(r=>r.name===x.name&&r.mode===x.mode&&r.id===x.id&&r.sites.join(",")===x.sites.join(","))}));
 const known=[...small,...P.rows.filter(x=>x.status==="optimal").map(row=>({source:"CBC08",row}))];
 function includes(kind,i){return selection.kind==="all"||(selection.kind===kind&&i>=selection.start&&i<selection.stop);}
 for(let i=0;i<known.length;i++)if(includes("control",i)){
   const {source,row:p}=known[i],a=arm(p),G=setup(a),trace=source==="CBC07"?p.result.trace:p.trace,cost=source==="CBC07"?p.result.costUnits:p.result.costUnits,swaps=source==="CBC07"?p.result.swaps:p.result.swaps,cap=source==="CBC07"?65000:p.stats.cap;
   const b=incumbent(a,G,trace,cost,swaps),s=search(a,G,b.inc,cap,1,true);ck(s.status==="optimal"&&s.incumbent.cost===b.inc.cost&&s.incumbent.swaps===b.inc.swaps,"known exact parity "+a.name);
   controls.push({index:i,name:a.name,mode:a.mode,id:a.id,sites:a.sites,source,status:s.status,costUnits:b.inc.cost,expanded:s.stats.expanded,signedChecks:b.signedChecks,boundChecks:b.boundChecks,life:G.life.stats,joint:G.joint.stats,table:G.joint.table});
 }
 for(let i=0;i<T.rows.length;i++)if(includes("case",i)){
   const p=T.rows[i],a=arm(p),G=setup(a),b=incumbent(a,G,p.trace,p.result.costUnits,p.result.swaps),e=search(a,G,b.inc,p.stats.cap,1,true),r=replay(a,G,e.incumbent.trace,e.incumbent),s=signed(a,e.incumbent.trace);ck(s===N+a.n,"result signed");const checks=verifyJointTrace(a,G,e.incumbent.trace,r.costUnits);
   const lower=Math.max(p.lowerUnits,e.lowerUnits);ck(lower<=r.costUnits&&r.costUnits<=b.inc.cost,"nested bounds");
   const oldGap=100*(1-p.lowerUnits/b.inc.cost),gap=100*(1-lower/r.costUnits);
   rows.push({index:i,name:a.name,mode:a.mode,id:a.id,n:a.n,sites:a.sites,previous:{lowerUnits:p.lowerUnits,costUnits:b.inc.cost,swaps:b.inc.swaps,gapPercent:round(oldGap),expanded:p.stats.expanded},status:e.status,rawLowerUnits:e.lowerUnits,lowerUnits:lower,result:r,trace:encode(e.incumbent.trace),stats:e.stats,life:G.life.info,lifeStats:G.life.stats,joint:G.joint.info,jointStats:G.joint.stats,table:G.joint.table,signedChecks:b.signedChecks+s,boundChecks:b.boundChecks+checks,gapPercent:round(gap),gapClosurePoints:round(oldGap-gap)});
 }
 return {schema:"cbc11-parts-v1",controls,rows};
}
function aggregate(parts){
 const ck=(v,m)=>{if(!v)throw Error(m)},round=x=>Number(x.toPrecision(12));
 const controls=parts.flatMap(x=>x.controls).sort((a,b)=>a.index-b.index),rows=parts.flatMap(x=>x.rows).sort((a,b)=>a.index-b.index);
 ck(controls.length===41&&controls.every((x,i)=>x.index===i&&x.status==="optimal"),"complete exact controls");
 ck(rows.length===14&&rows.every((x,i)=>x.index===i),"complete capped roster");
 const summary={cases:14,optimal:rows.filter(x=>x.status==="optimal").length,bounded:rows.filter(x=>x.status==="bounded").length,rawLowerImproved:rows.filter(x=>x.rawLowerUnits>x.previous.lowerUnits).length,rawLowerRegressed:rows.filter(x=>x.rawLowerUnits<x.previous.lowerUnits).length,combinedLowerImproved:rows.filter(x=>x.lowerUnits>x.previous.lowerUnits).length,upperImproved:rows.filter(x=>x.result.costUnits<x.previous.costUnits).length,oldGapMean:round(rows.reduce((s,x)=>s+x.previous.gapPercent,0)/14),newGapMean:round(rows.reduce((s,x)=>s+x.gapPercent,0)/14),maxGapClosure:round(Math.max(...rows.map(x=>x.gapClosurePoints))),expanded:rows.reduce((s,x)=>s+x.stats.expanded,0),generated:rows.reduce((s,x)=>s+x.stats.generated,0)};
 for(const k of ["queries","jointStrict","halfStrict"])summary[k]=rows.reduce((s,x)=>s+x.lifeStats[k],0);
 summary.maxJointExtra=Math.max(...rows.map(x=>x.lifeStats.maxJointExtra));summary.patternAdditiveWins=rows.reduce((s,x)=>s+x.jointStats.additiveWins,0);
 const tables=[...new Map([...controls,...rows].map(x=>[x.table.sites.join(",")+"|"+Number(x.table.fixed),x.table])).values()].sort((a,b)=>a.sites.length-b.sites.length||(a.sites.join(",")<b.sites.join(",")?-1:a.sites.join(",")>b.sites.join(",")?1:Number(a.fixed)-Number(b.fixed)));
 const tableSummary={};for(const t of tables)for(const k of ["tables","states","finite","unreachable","settled","bellman","seeds","swapArcs","witnesses","pointwise"])tableSummary[k]=(tableSummary[k]??0)+t[k];
 return {schema:"cbc11-v1",scope:"Joint routing, physical placement, CZ residual and ordered release pattern databases for matched public graph-state serial search. Ideal receiver.",scale:1e12,delayUs:1.684,summary,tableSummary,tables,controls:{cases:controls.length,closed:controls.length,signedChecks:[...controls,...rows].reduce((s,x)=>s+x.signedChecks,0),boundChecks:[...controls,...rows].reduce((s,x)=>s+x.boundChecks,0),rows:controls},rows,qpuSeconds:0};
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
  ],
  [
    "../cbc08/receipt.json",
    "d0f59cab8e468f6531a9cf2ab6062ef8f9d3b9df"
  ],
  [
    "../cbc09/receipt.json",
    "eb35660d29b12948c765e4db2689f1aa9415149a"
  ],
  [
    "../cbc10/receipt.json",
    "75ebc4e57aa81cbaa383ff009aa4224781e49493"
  ]
];
const blobId=b=>createHash("sha1").update("blob "+b.length).update(Buffer.from([0])).update(b).digest("hex");
const inputs=sources.map(([path,sha])=>{
  let b=readFileSync(new URL(path,import.meta.url)),actual=blobId(b);
  if(actual!==sha){
    console.error("Working-tree blob mismatch",path,"expected",sha,"actual",actual,"bytes",b.length);
    // The checked-in object, not a filtered working-tree representation, is the pinned input.
    const object=execFileSync("git",["cat-file","blob",sha],{cwd:new URL(".",import.meta.url),maxBuffer:32*1024*1024});
    const objectId=blobId(object);
    if(objectId!==sha)throw Error("pinned Git object hash mismatch "+path+" expected "+sha+" actual "+objectId+" bytes "+object.length);
    console.error("Using hash-verified pinned Git object",sha,"bytes",object.length);
    b=object;
  }
  return JSON.parse(b);
});
const [kind,start,stop]=process.argv.slice(2);
const result=kind?study(...inputs,{kind,start:Number(start),stop:Number(stop)}):aggregate([study(...inputs)]);
console.log(JSON.stringify(result));
