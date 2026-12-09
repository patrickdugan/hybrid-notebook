// CBC03 bounded local Clifford representation search, exact signed certificate.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
function study(A,B,P){
const ck=(v,m)=>{if(!v)throw Error(m)};
const pop=x=>{let n=0;while(x){x&=x-1;n++}return n};
const par=x=>pop(x)&1,lsb=x=>31-Math.clz32(x&-x);
const lex=(a,b)=>{for(let i=0;i<Math.min(a.length,b.length);i++)if(a[i]!==b[i])return a[i]<b[i]?-1:1;return a.length-b.length};
const full=n=>(1<<n)-1;
const adjOf=g=>{let a=Array(g.n).fill(0);for(const [u,v] of g.edges){a[u]|=1<<v;a[v]|=1<<u}return a};
const edges=a=>{let e=[];for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(a[i]&(1<<j))e.push([i,j]);return e};
const key=a=>a.join(",");
function lc(a,v){const b=a.slice(),N=a[v];for(let x=N;x;x&=x-1){let j=lsb(x);b[j]^=N^(1<<j)}return b}
function mul(a,b){return [(a[0]+b[0]+2*par(a[2]&b[1]))&3,a[1]^b[1],a[2]^b[2]]}
const axis={ "RX+":[[0,1,0],[3,1,1]],"RX-":[[0,1,0],[1,1,1]],"RZ+":[[1,1,1],[0,0,1]],"RZ-":[[3,1,1],[0,0,1]]};
function conjLocal(p,g,q){const b=1<<q,x=(p[1]&b)!==0,z=(p[2]&b)!==0;
 let t=[0,0,0];if(x)t=mul(t,axis[g][0]);if(z)t=mul(t,axis[g][1]);
 return [(p[0]+t[0])&3,(p[1]&~b)|(t[1]?b:0),(p[2]&~b)|(t[2]?b:0)]}
function mapWord(word){let X=[0,1,0],Z=[0,0,1];for(const g of word){X=conjLocal(X,g,0);Z=conjLocal(Z,g,0)}return JSON.stringify([X,Z])}
const shortest=new Map([[mapWord([]),[]]]),queue=[[]];
for(let j=0;j<queue.length;j++)for(const g of P.search.correctionAlphabet){const w=[...queue[j],g],k=mapWord(w);if(!shortest.has(k)){shortest.set(k,w);queue.push(w)}}ck(shortest.size===24,"single-qubit Clifford group");
function inverseWords(original,seq){let a=original.slice(),trace=[];for(const v of seq){trace.push({v,N:a[v]});a=lc(a,v)}
 const raw=Array.from({length:a.length},()=>[]);
 for(const {v,N} of trace.reverse()){raw[v].push("RX-");for(let b=N;b;b&=b-1)raw[lsb(b)].push("RZ+")}
 const words=raw.map(w=>shortest.get(mapWord(w)));
 ck(words.every((w,i)=>w&&mapWord(w)===mapWord(raw[i])),"local word equivalence");
 return {a,words,rawCount:raw.reduce((s,x)=>s+x.length,0),count:words.reduce((s,x)=>s+x.length,0)}
}
function stabilizerCheck(a,orig,words){let checks=0;for(let v=0;v<a.length;v++){
 let p=[0,1<<v,a[v]];for(let q=0;q<a.length;q++)for(const g of words[q])p=conjLocal(p,g,q);
 let expect=[0,0,0];for(let x=p[1];x;x&=x-1){let q=lsb(x);expect=mul(expect,[0,1<<q,orig[q]])}
 if(p.some((x,i)=>x!==expect[i]))return -1;checks++;
 }return checks}
const triangle=[6,5,3],test=inverseWords(triangle,[0]);ck(stabilizerCheck(test.a,triangle,test.words)===3,"LC test");const wrong=test.words.map(x=>x.slice());wrong[0]=["RX+"];ck(stabilizerCheck(test.a,triangle,wrong)<0,"sign mutation");
function frontier(a,S){let f=0,T=full(a.length)^S;for(let x=S;x;x&=x-1)if(a[lsb(x)]&T)f++;return f}
function rank(a,S){let b=Array(a.length).fill(0),r=0,T=full(a.length)^S;for(let s=S;s;s&=s-1){let x=a[lsb(s)]&T;while(x){const j=31-Math.clz32(x);if(b[j])x^=b[j];else{b[j]=x;r++;break}}}return r}
function greedy(a){let S=0,peak=0,order=[];while(order.length<a.length){let b=null;for(let i=0;i<a.length;i++)if(!(S&(1<<i))){let v=[frontier(a,S|(1<<i)),pop(a[i]&~S),i];if(!b||lex(v,b)<0)b=v}peak=Math.max(peak,b[0]);order.push(b[2]);S|=1<<b[2]}return {width:peak+1,order}}
function exact(a){const n=a.length,N=1<<n,d=new Uint8Array(N),last=new Int8Array(N);d.fill(127);d[0]=0;for(let S=1;S<N;S++){const f=frontier(a,S);for(let x=S;x;x&=x-1){let v=lsb(x),k=Math.max(d[S^(1<<v)],f);if(k<d[S]){d[S]=k;last[S]=v}}}let S=N-1,o=[];while(S){let v=last[S];o.push(v);S^=1<<v}return {width:d[N-1]+1,order:o.reverse(),states:N}}
function lateGroups(a,o){const time=Array(a.length);o.forEach((v,i)=>time[v]=i);const groups=Array.from({length:a.length},()=>[]);for(let v=0;v<a.length;v++){let k=time[v];for(let x=a[v];x;x&=x-1)k=Math.min(k,time[lsb(x)]);groups[k].push(v)}return groups}
function fixedWidth(a,o){const groups=lateGroups(a,o);let l=0,w=0;for(const g of groups){l+=g.length;w=Math.max(w,l);l--}ck(l===0,"fixed groups");return w}
function schedule(a,orig,words,order,mode){let live=[],introduced=0,emitted=0,w=0,events=[],made=new Set(),output=[],maxRank=0,totalPeak=0;const n=a.length;
 function intro(v){ck(!(introduced&(1<<v)),"duplicate intro");live.push(v);w=Math.max(w,live.length);totalPeak=Math.max(totalPeak,live.length+pop(emitted));events.push(["H",v]);for(let x=a[v]&introduced;x;x&=x-1){let u=lsb(x);ck(live.includes(u),"edge after emission");const k=Math.min(u,v)+":"+Math.max(u,v);ck(!made.has(k),"duplicate edge");made.add(k);events.push(["CZ",u,v])}introduced|=1<<v}
 function emit(v){ck(live.includes(v)&&!(a[v]&~introduced),"premature output");for(const g of words[v])events.push([g,v]);events.push(["emit",v]);live=live.filter(u=>u!==v);emitted|=1<<v;output.push(v);const k=rank(orig,emitted);ck(k<=live.length,"emitted cut rank exceeds live memory");maxRank=Math.max(maxRank,k)}
 if(mode==="free"){for(const v of order){intro(v);for(const u of live.slice())if(!(a[u]&~introduced))emit(u)}}
 else{const g=lateGroups(a,order);for(let i=0;i<n;i++){for(const v of g[i])intro(v);emit(order[i])}ck(key(output)===key(order),"fixed emission order")}
 ck(introduced===full(n)&&emitted===full(n)&&live.length===0&&made.size===edges(a).length,"complete schedule");
 const single=events.filter(x=>x[0]!=="CZ"&&x[0]!=="emit").length;
 return {width:w,entangling:made.size,single,outputOrder:output,peakEmittedCutRank:maxRank,peakProcessorPlusReceiverQubits:totalPeak,events}
}
function pareto(candidates,three=false){
 const fields=three?["width","entangling","single"]:["width","entangling"];
 const sorted=candidates.slice().sort((a,b)=>lex([a.width,a.entangling,a.single,a.id],[b.width,b.entangling,b.single,b.id]));
 const unique=[];for(const c of sorted)if(!unique.some(a=>fields.every(k=>a[k]===c[k])))unique.push(c);
 return unique.filter(c=>!unique.some(a=>fields.every(k=>a[k]<=c[k])&&fields.some(k=>a[k]<c[k]))).map(x=>x.id)
}
function score(c,i){const a=c.cheap;switch(i){case 0:return [a.greedyWidth,a.edges,a.correction,c.id];case 1:return [a.edges,a.greedyWidth,a.correction,c.id];case 2:return [a.edges+8*a.greedyWidth,a.fixedWidth,a.correction,c.id];default:return [a.fixedWidth,a.edges,a.correction,c.id]}}
const rows=[];let stabilizerChecks=3,subsetStates=0,uniqueGraphs=0,exactGraphs=0,gateCertificates=0;
for(const g of A.rows){
 const b=B.rows.find(x=>x.name===g.name);ck(b&&b.n===g.n,"parent pairing");
 const orig=adjOf(g),fixed=b.matched.order,seen=new Set([key(orig)]);
 let ordinal=0,all=[],evaluated=[];
 function candidate(a,seq){let c=inverseWords(orig,seq);ck(key(a)===key(c.a),"LC replay");return {id:"lc"+String(ordinal++).padStart(5,"0"),seq,a,words:c.words,rawCorrection:c.rawCount,cheap:{greedyWidth:greedy(a).width,edges:edges(a).length,correction:c.count,fixedWidth:fixedWidth(a,fixed)}}}
 function evaluate(c){
   const check=stabilizerCheck(c.a,orig,c.words);ck(check===g.n,"signed stabilizer equivalence");stabilizerChecks+=check;
   const ex=exact(c.a);subsetStates+=ex.states;exactGraphs++;
   const fr=schedule(c.a,orig,c.words,ex.order,"free"),fx=schedule(c.a,orig,c.words,fixed,"fixed");gateCertificates+=2;
   ck(fr.width===ex.width&&fx.width===c.cheap.fixedWidth&&fr.width<=c.cheap.greedyWidth,"schedule widths");
   ck(fr.width>=g.minimumPeakSchmidtLog2+1&&fx.width>=b.matched.maxBoundaryQubits+1,"rank consistency");
   ck(fr.single===g.n+c.cheap.correction&&fx.single===fr.single,"single-qubit ledger");
   evaluated.push({id:c.id,seq:c.seq,a:c.a,correctionWords:c.words,rawCorrection:c.rawCorrection,cheap:c.cheap,free:fr,fixed:fx});
 }
 const initial=candidate(orig,[]);evaluate(initial);let beam=[initial],generated=0,screened=0,levels=[];
 for(let d=1;d<=P.search.maxLocalComplementDepth;d++){
   let layer=[];for(const c of beam)for(let v=0;v<g.n;v++){generated++;const a=lc(c.a,v),k=key(a);if(seen.has(k))continue;seen.add(k);layer.push(candidate(a,[...c.seq,v]))}
   screened+=layer.length;
   const chosen=new Map();for(let j=0;j<4;j++){for(const c of layer.slice().sort((x,y)=>lex(score(x,j),score(y,j))).slice(0,2))chosen.set(c.id,c)}
   beam=[...chosen.values()];
   const exactLayer=d===1?layer:beam;for(const c of exactLayer)evaluate(c);
   levels.push({depth:d,newGraphs:layer.length,beam:beam.length,exact:exactLayer.length});
   if(!beam.length)break;
 }
 uniqueGraphs+=seen.size;
 const e0=evaluated[0];ck(e0.free.width===b.directWidth&&e0.free.entangling===b.directCZ,"CBC01 baseline exact");
 ck(e0.fixed.width===b.directWidth,"fixed direct baseline");
 const comp=(x,id)=>({id,width:x.peakWorkingQubits,entangling:x.entanglingGates,single:x.gateCounts.H,method:"suffix",outputOrder:x.order});
 const baselineFree=[{id:"direct",width:e0.free.width,entangling:e0.free.entangling,single:e0.free.single,method:"direct"},comp(b.rank,"suffix_rank"),comp(b.matched,"suffix_matched")];
 const baselineFixed=[{id:"direct",width:e0.fixed.width,entangling:e0.fixed.entangling,single:e0.fixed.single,method:"direct"},comp(b.matched,"suffix_matched")];
 function compare(mode,baseline){
   const candidates=[...baseline,...evaluated.slice(1).map(c=>({id:c.id,width:c[mode].width,entangling:c[mode].entangling,single:c[mode].single,method:"local_clifford"}))];
   const two=pareto(candidates),three=pareto(candidates,true);
   const budgets=[];let min=Math.min(...candidates.map(c=>c.width)),max=Math.max(...baseline.map(c=>c.width));
   for(let w=min;w<=max;w++){const best=pool=>pool.filter(x=>x.width<=w).sort((a,b)=>lex([a.entangling,a.single,a.width,a.id],[b.entangling,b.single,b.width,b.id]))[0]??null;budgets.push({widthBudget:w,prior:best(baseline),selected:best(candidates)})}
   return {baseline,candidates,frontier2D:two,frontier3D:three,budgets}
 }
 const free=compare("free",baselineFree),matched=compare("fixed",baselineFixed);
 const retain=new Set([...free.frontier2D,...free.frontier3D,...matched.frontier2D,...matched.frontier3D,...free.budgets.map(x=>x.selected.id),...matched.budgets.map(x=>x.selected.id),"lc00000"]);
 const certificates=evaluated.filter(c=>retain.has(c.id)).map(c=>({id:c.id,sequence:c.seq,graphEdges:edges(c.a),correctionWords:c.words,rawCorrectionCount:c.rawCorrection,free:c.free,fixed:c.fixed}));
 rows.push({name:g.name,n:g.n,minimumBoundaryRank:g.minimumPeakSchmidtLog2,fixedOutputOrder:fixed,search:{generated,screened,unique:seen.size,levels,exact:evaluated.length},free,matched,certificates});
}
return {schema:"cbc03-v1",scope:P.scope,protocol:P,graphs:rows.length,uniqueGraphs,exactGraphs,subsetStates,stabilizerChecks,gateCertificates,localCliffordGroupSize:shortest.size,signMutationRejected:true,rows,qpuSeconds:0};
}
const P=JSON.parse(readFileSync(new URL("protocol.json",import.meta.url),"utf8"));
const inputs=Object.entries(P.sourceBlobs).map(([path,sha])=>{const raw=readFileSync(new URL(path,import.meta.url));if(createHash("sha1").update("blob "+raw.length).update(Buffer.from([0])).update(raw).digest("hex")!==sha)throw Error("parent mismatch");return JSON.parse(raw)});
console.log(JSON.stringify(study(...inputs,P),null,2));
