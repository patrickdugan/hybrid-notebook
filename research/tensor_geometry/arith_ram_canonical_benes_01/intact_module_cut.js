"use strict";
// Cut response tensors of physically disjoint signed sort tiles.
// Compare grouping before absolute values with raw path mass.
function makeAudit(B,TABLE,G){
 const must=(x,s)=>{if(!x)throw Error(s);};
 const bits=(x,w)=>Array.from({length:w},(_,i)=>Math.floor(x/2**i)%2);
 const bit=(x,i)=>Math.floor(x/2**i)%2;
 const val=a=>a.reduce((s,x,i)=>s+x*2**i,0);
 function oriented(b,g){
   const drivers=Array(b.d.length).fill(-1),inputPorts=g.ports.slice(0,b.inputs.length),outputPorts=g.ports.slice(b.inputs.length);
   const set=(s,w)=>{must(drivers[s]===-1&&g.wmap[w]===s,"driver");drivers[s]=w;};
   b.inputs.forEach((s,i)=>set(s,inputPorts[i]));
   const initialized=new Set([...b.inputs,...b.frees]),free=new Set(b.frees);
   for(let i=0;i<b.g.length;i++){
     const x=b.g[i],p=g.g[i];must(p.kind===x.kind&&p.a.every((w,j)=>g.wmap[w]===x.a[j]),"factor alignment");
     if(x.gen){
       const o=x.a.at(-1);must(!initialized.has(o)&&x.a.slice(0,-1).every(s=>initialized.has(s)),"DAG");
       const t=TABLE[x.kind],H=t.length/2;for(let j=0;j<H;j++)must(t[j]+t[j+H]===1&&[t[j],t[j+H]].every(x=>x===0||x===1),"unique generator");
       initialized.add(o);set(o,p.a.at(-1));
     }else if(x.kind==="ONE"&&free.has(x.a[0])&&drivers[x.a[0]]<0)set(x.a[0],p.a[0]);
   }
   must(drivers.every(x=>x>=0),"all sources driven");
   const adj=Array.from({length:g.wmap.length},()=>[]),copies=[];
   for(let i=b.g.length;i<g.g.length;i++){
     const x=g.g[i];if(x.kind==="ONE"){must(x.a.length===1,"terminal");continue;}
     must(x.kind==="COPY3"&&x.a.every(w=>g.wmap[w]===g.wmap[x.a[0]]),"copy");
     const k=copies.length;copies.push(x.a);x.a.forEach(w=>adj[w].push(k));
   }
   const parent=Array(g.wmap.length).fill(-2),seen=Array(copies.length).fill(false),order=[];
   for(const w of drivers){must(parent[w]===-2,"root");parent[w]=-1;const q=[w];
     for(let i=0;i<q.length;i++){const v=q[i];order.push(v);for(const k of adj[v])if(!seen[k]){
       seen[k]=true;for(const u of copies[k])if(u!==v){must(parent[u]===-2,"tree");parent[u]=v;q.push(u);}
     }}
   }
   must(parent.every(x=>x>=-1)&&seen.every(Boolean),"copy forest");
   return {parent,order,inputPorts,outputPorts,internal:order.filter(x=>!g.ports.includes(x))};
 }
 function module(b,g,n,W){return {b,g,n,W,o:oriented(b,g)};}
 function tile(){const a=G.literal(4,4,3,4,2,"xor");return module(a.b,a.graph,4,4);}
 function shell(){
   const b=new B(),x=Array.from({length:8},()=>b.openWord(4)),a=x.slice();
   for(const [i,j,asc] of G.phaseSchedule(8,4,"odd_even")){const p=a[i],q=a[j],s=asc?b.gt(p.slice(0,3),q.slice(0,3)):b.gt(q.slice(0,3),p.slice(0,3));[a[i],a[j]]=b.swap(s,p,q,"xor");}
   for(let i=1;i<8;i++)b.pin(b.gt(a[i].slice(0,3),a[i-1].slice(0,3)),1);
   a.flat().forEach(x=>b.port(x));return module(b,b.graph(),8,4);
 }
 // A response entry retains BOTH cut endpoints and every output bit.
 // All cut-independent internal variables are summed into that entry.
 // The raw absolute count is retained alongside its signed coefficient.
 function response(M,words,cuts){
   const {b,g,o,n,W}=M,cf=new Map(cuts.map((w,i)=>[w,i])),external=new Set(g.ports),F=b.frees.length;
   must(cuts.length===cf.size&&cuts.every(w=>!external.has(w)&&w>=0&&w<g.wmap.length),"cut interior");
   must(F+cuts.length<=16,"enumeration cap");
   const over=Array(g.wmap.length).fill(-1);
   for(const w of o.order)over[w]=cf.has(w)?F+cf.get(w):o.parent[w]<0?-1:over[o.parent[w]];
   const input=words.flatMap(x=>bits(x,W)),map=new Map();let raw=0,net=0;
   for(let m=0;m<2**(F+cuts.length);m++){
     const v=Array(b.d.length).fill(-1);b.inputs.forEach((x,i)=>v[x]=input[i]);b.frees.forEach((x,i)=>v[x]=bit(m,i));
     const get=w=>over[w]>=0?bit(m,over[w]):v[g.wmap[w]];
     let z=1;
     for(let i=0;i<b.g.length;i++){
       const x=b.g[i],p=g.g[i],t=TABLE[x.kind];let k=0;
       if(x.gen){for(let j=0;j<p.a.length-1;j++){const x=get(p.a[j]);must(x>=0,"unassigned generator input");k|=x<<j;}v[x.a.at(-1)]=t[k]===1?0:1;}
       else {for(let j=0;j<p.a.length;j++){const x=get(p.a[j]);must(x>=0,"unassigned sink");k|=x<<j;}z*=t[k];if(!z)break;}
     }
     if(!z)continue;
     const out=[];for(let i=0;i<o.outputPorts.length;i+=W)out.push(val(o.outputPorts.slice(i,i+W).map(get)));
     must(out.length===n,"output shape");
     const endpoints=cuts.map((w,i)=>[o.parent[w]<0?v[g.wmap[w]]:get(o.parent[w]),bit(m,F+i)]);
     const key=JSON.stringify([out,endpoints]);if(!map.has(key))map.set(key,{out,endpoints,z:0,abs:0});
     const r=map.get(key);r.z+=z;r.abs+=Math.abs(z);raw+=Math.abs(z);net+=z;
   }
   must(raw<=2**(F+cuts.length),"raw source bound");
   return {rows:[...map.values()],raw,net,grouped: [...map.values()].reduce((s,x)=>s+Math.abs(x.z),0),candidates:2**(F+cuts.length)};
 }
 function ideal(words){
   if(!G.distinct(words,3))return {rows:[],raw:0,net:0,grouped:0};
   return {rows:[{out:G.wordSort(words,3),endpoints:[],z:1,abs:1}],raw:1,net:1,grouped:1};
 }
 function outputMap(r){return JSON.stringify(r.rows.filter(x=>x.z).map(x=>[x.out,x.endpoints,x.z]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));}
 function kernel(pairs,kind){
   if(kind==="identity")return pairs.every(([a,b])=>a===b)?1:0;
   if(kind==="ones")return 1;
   return pairs.reduce((s,[a,b],i)=>s*(i%2?(a===b?1:-1):(a===1&&b===1?-1:1)),1);
 }
 function compose(A,D,S,boundary,shellCuts,kind,grouped=false,dirtyA=false,dirtyB=false){
   let raw=0,net=0;const out=new Map(),memo=new Map();
   for(const a of A.rows)for(const d of D.rows){
     const words=[...a.out,...d.out],aMass=grouped&&!dirtyA?Math.abs(a.z):a.abs,dMass=grouped&&!dirtyB?Math.abs(d.z):d.abs;
     if(!aMass||!dMass)continue;
     for(let mask=0;mask<2**boundary.length;mask++){
       const q=words.slice(),ends=[];
       for(let j=0;j<boundary.length;j++){const p=boundary[j],i=Math.floor(p/4),k=p%4,z=bit(mask,j),old=bit(q[i],k);
         ends.push([old,z]);q[i]+=(z-old)*2**k;}
       const key=q.join();if(!memo.has(key))memo.set(key,response(S,q,shellCuts));const v=memo.get(key);
       for(const s of v.rows){
         const weight=kernel([...a.endpoints,...d.endpoints,...ends,...s.endpoints],kind);if(!weight)continue;
         const z=a.z*d.z*s.z*weight;net+=z;raw+=aMass*dMass*s.abs*Math.abs(weight);
         const k=s.out.join();out.set(k,(out.get(k)||0)+z);
       }
     }
   }
   return {net,raw,output:[...out.entries()].filter(x=>x[1]).sort((a,b)=>a[0].localeCompare(b[0]))};
 }
 function preflight(){
   const A=tile(),D=tile(),S=shell(),whole=G.literal(8,4,3,4,2,"xor");
   // Each boundary port has one internal endpoint. Gluing removes
   // exactly one physical wire for each pair of port wires joined.
   const gluedGates=A.g.g.length+D.g.g.length+S.g.g.length,gluedWires=A.g.wmap.length+D.g.wmap.length+S.g.wmap.length-8*4;
   must(gluedGates===whole.graph.g.length&&gluedWires===whole.graph.wmap.length,"physical gluing counts");
   const phaseIndex=A.b.g.findIndex(x=>x.kind==="SIGN_BIT"),phaseCut=A.g.g[phaseIndex].a[0];
   must(A.o.internal.includes(phaseCut),"internal phase edge");
   const aa=[0,1,2,3],dd=[4,5,6,7],ordinary=response(A,aa,[]),severed=response(A,aa,[phaseCut]);
   must(ordinary.net===1&&ordinary.raw===3,"identity tile raw");
   // Rejoining with equality recovers the exact tile tensor.
   const restore=severed.rows.reduce((s,x)=>s+kernel(x.endpoints,"identity")*x.z,0),
     erase=severed.rows.reduce((s,x)=>s+x.z,0);
   must(restore===1&&erase===0&&severed.raw===2*ordinary.raw,"phase-cut counterexample");
   const patterns=[
     {name:"identity",x:[0,1,2,3,4,5,6,7]},
     {name:"permuted_payload",x:[15,2,13,0,11,4,9,6]},
     {name:"cross_tile_duplicate",x:[0,1,2,3,0,5,6,7]},
     {name:"within_tile_duplicate",x:[0,0,2,3,4,5,6,7]}
   ],schedules=[
     {name:"none",a:[],b:[],boundary:[],shell:[]},
     {name:"interface_one",a:[],b:[],boundary:[0],shell:[]},
     {name:"interface_two",a:[],b:[],boundary:[1,21],shell:[]},
     {name:"shell_cut",a:[],b:[],boundary:[],shell:[S.o.internal[Math.floor(S.o.internal.length/3)]]},
     {name:"one_dirty_tile",a:[phaseCut],b:[],boundary:[20],shell:[]},
     {name:"both_dirty_tiles",a:[phaseCut],b:[D.o.internal[Math.floor(D.o.internal.length/2)]],boundary:[],shell:[]}
   ];
   const rows=[];let cases=0,rawSaving=0,strictChecks=0;
   for(const p of patterns)for(const c of schedules){
     const aa=p.x.slice(0,4),dd=p.x.slice(4),a=response(A,aa,c.a),d=response(D,dd,c.b),
       idealA=c.a.length?a:ideal(aa),idealD=c.b.length?d:ideal(dd);
     if(!c.a.length){must(outputMap(a)===outputMap(idealA),"exact tile tensor A");strictChecks++;}
     if(!c.b.length){must(outputMap(d)===outputMap(idealD),"exact tile tensor D");strictChecks++;}
     const C=c.a.length+c.b.length+c.boundary.length+c.shell.length,F=A.b.frees.length+D.b.frees.length,
       dirty=(c.a.length?A.b.frees.length:0)+(c.b.length?D.b.frees.length:0);
     for(const kind of ["identity","ones","signed"]){
       const raw=compose(a,d,S,c.boundary,c.shell,kind),group=compose(idealA,idealD,S,c.boundary,c.shell,kind,true,c.a.length>0,c.b.length>0);
       must(raw.net===group.net&&JSON.stringify(raw.output)===JSON.stringify(group.output),"exact grouped cut tensor");
       must(raw.raw<=2**(F+C)&&group.raw<=2**(dirty+C),"both cut mass bounds");
       if(kind==="identity")must(raw.net===(G.distinct(p.x,3)?1:0),"identity reinsertion");
       if(group.raw<raw.raw)rawSaving++;
       cases++;
       rows.push({input:p.name,cuts:c.name,kernel:kind,cut_edges:C,dirty_tiles:(c.a.length?1:0)+(c.b.length?1:0),raw_signed:raw.net,grouped_signed:group.net,
         raw_absolute:raw.raw,grouped_absolute:group.raw,raw_bound_bits:F+C,grouped_bound_bits:dirty+C,nonzero_output_entries:raw.output.length});
     }
   }
   const sampleCuts=[];let checked=0,cutIncreases=0;
   for(let i=0;i<32;i++){
     const c=A.o.internal[Math.floor(i*A.o.internal.length/32)],v=response(A,aa,[c]);let rejoined=0;
     for(const q of v.rows)rejoined+=kernel(q.endpoints,"identity")*q.z;
     must(rejoined===1,"arbitrary single-edge equality restoration");checked++;if(v.raw>ordinary.raw)cutIncreases++;
     sampleCuts.push({wire:c,cut_raw:v.raw,cut_response_absolute:v.grouped,restored:rejoined});
   }
   return {status:"INTACT_MODULE_CUT_PASS",structure:{tile_gates:A.g.g.length,tile_free_sources:A.b.frees.length,merge_gates:S.g.g.length,merge_free_sources:S.b.frees.length,gluedGates,gluedWires,whole_gates:whole.graph.g.length,whole_wires:whole.graph.wmap.length},
     phase_cut:{wire:phaseCut,uncut_raw:ordinary.raw,severed_raw:severed.raw,equality_restores:restore,all_ones_replacement:erase},cases,strictChecks,rawSaving,rows,single_edge:{checked,cutIncreases,sampleCuts},
     scope:"Exact support enumeration of physical disjoint tile and deterministic merge response tensors. Grouping is only applied to intact tiles; all cut-end values retained. Composition is factorized, not exhaustive enumeration of the Cartesian product of all whole-graph physical wires."};
 }
 return {preflight};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeAudit};
if(typeof require!=="undefined"&&require.main===module){
 const {Builder:B,TABLE:T}=require("./phase_builder.js"),{make}=require("./preflight.js"),N=require("./telescoping_normalizer.js").makeStudy(B,make),route=require("./ram_sort_fragment.js").makeStudy(B,make).routeInto,F=require("./full_signed_ram.js").makeStudy(B,T,make,route,N),G=require("./grouped_sorter.js").makeStudy(B,T,make,N,route,F);
 console.log(JSON.stringify(makeAudit(B,T,G).preflight(),null,2));
}
