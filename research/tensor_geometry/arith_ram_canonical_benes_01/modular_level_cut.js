"use strict";
// Materialize each local routing gadget with its own physical COPY3
// trees. Every interface wire joins just two gadget ports. This is
// deliberately not the global fanout lowering of the inlined compiler.
function makeAudit(B,TABLE,make,M,core,cutAudit){
 const must=(x,s)=>{if(!x)throw Error(s);};
 const bits=(x,w)=>Array.from({length:w},(_,i)=>Math.floor(x/2**i)%2);
 const ports=(b,a)=>a.forEach(x=>b.port(x));
 const count=(a,f)=>a.reduce((s,x)=>s+f(x),0);
 function build(n,W,K,cut,schedule,mode,tagWidth=null,flagged=false){
   const modules=[],links=[],external=[],used=new Set();
   function externalToken(){const z={external:external.length};external.push(null);return z;}
   function block(inputs,fn,meta){
     const b=new B(),ins=inputs.map(()=>b.open()),out=fn(b,ins),flat=out.flat(),id=modules.length;
     ports(b,flat);const g=b.graph();
     modules.push({id,b,g,meta,ni:ins.length,no:flat.length});
     inputs.forEach((t,i)=>{
       const dst={id,port:i};
       if(t.external!==undefined){must(external[t.external]===null,"external reused");external[t.external]=dst;}
       else{const key=t.id+":"+t.port;must(!used.has(key),"interface reused");used.add(key);links.push([t,dst]);}
     });
     let j=0;return out.map(a=>a.map(()=>({id,port:ins.length+j++})));
   }
   function walk(x,masks,path,s){
     const n=x.length,W=x[0].length,h=n/2,w=Math.log2(h);
     if(!s.length)return block(x.flat(),(b,a)=>core.inline(b,Array.from({length:n},(_,i)=>a.slice(i*W,(i+1)*W)),masks,mode),{path,kind:"direct",size:n});
     const arm=s[0],t=[],u=[];let prev=[];
     for(let p=0;p<h;p++){
       const r=block([...x[2*p],...x[2*p+1],...prev],(b,a)=>{
         const v=arm==="P"?M.canonicalIn(b,a.slice(0,W),a.slice(W,2*W),masks,a.slice(2*W),w,p,h,mode):core.inPair(b,a.slice(0,W),a.slice(W,2*W),masks,a.slice(2*W),w,p,h,mode,"tel");
         return [v.t,v.u,v.next];
       },{path,kind:"in",p,size:n,arm});t.push(r[0]);u.push(r[1]);prev=r[2];
     }
     must(prev.length===0,"prefix terminal");
     const nextMasks=arm==="P"?masks:[...masks,W],A=walk(t,nextMasks,path+"0",s.slice(1)),D=walk(u,nextMasks,path+"1",s.slice(1)),out=[];prev=[];
     const P=W+(arm==="P"?2*w:w);
     for(let q=0;q<h;q++){
       const r=block([...A[q],...D[q],...prev],(b,a)=>{
         const z=arm==="P"?M.canonicalOut(b,a.slice(0,P),a.slice(P,2*P),masks,a.slice(2*P),W,q,h,mode):core.outPair(b,a.slice(0,P),a.slice(P,2*P),masks,a.slice(2*P),W,q,h,mode);
         return [z.x,z.y,z.next];
       },{path,kind:"out",q,size:n,arm});out.push(r[0],r[1]);prev=r[2];
     }
     return out;
   }
   const flag=flagged?externalToken():null;
   const target=tagWidth===null?[]:Array.from({length:n*tagWidth},()=>externalToken());
   const x=Array.from({length:n},()=>Array.from({length:W},()=>externalToken())),y=walk(x,[],"",schedule);
   // An inactive condition must inspect original external records as well
   // as sorted ones. For this explicit topology put an independent
   // two-leg copy at the external record boundary when flagged.
   must(!flagged,"modular flagged variant not implemented");
   block([...y.flat(),...target],(b,a)=>{
     const q=Array.from({length:n},(_,i)=>a.slice(i*W,(i+1)*W));
     if(tagWidth===null){for(let i=1;i<n;i++)b.pin(b.gt(q[i].slice(0,K),q[i-1].slice(0,K)),1);}
     else for(let i=0;i<n;i++){q[i].slice(0,K).forEach((v,j)=>b.pin(v,bits(i,K)[j]));q[i].slice(K).forEach((v,j)=>b.eq(v,a[n*W+i*tagWidth+j]));}
     return [];
   },{path:"",kind:"terminal",size:n});
   must(external.every(x=>x!==null)&&links.length===count(modules,x=>x.no),"all interfaces consumed");
   return glue(modules,links,external,n,W,cut,schedule);
 }
 class DSU{constructor(n){this.a=Array.from({length:n},(_,i)=>i);}root(i){while(this.a[i]!==i){this.a[i]=this.a[this.a[i]];i=this.a[i];}return i;}join(a,b){a=this.root(a);b=this.root(b);must(a!==b,"interface loop");this.a[a]=b;}ids(){const map=new Map();return this.a.map((_,i)=>{const r=this.root(i);if(!map.has(r))map.set(r,map.size);return map.get(r);});}}
 function glue(modules,links,external,n,W,cut,schedule){
   let L=0,P=0;for(const m of modules){m.lo=L;m.po=P;L+=m.b.d.length;P+=m.g.wmap.length;}
   const l=new DSU(L),p=new DSU(P);
   const portWire=t=>{const m=modules[t.id];return m.po+m.g.ports[t.port];};
   const portSignal=t=>{const m=modules[t.id];return m.lo+m.g.wmap[m.g.ports[t.port]];};
   // Physical wires are distinct for port incidences, including duplicate
   // logical outputs. Logical signals can already be joined by an earlier
   // interface, so allow idempotent logical unions.
   for(const [a,b] of links){p.join(portWire(a),portWire(b));const x=portSignal(a),y=portSignal(b);if(l.root(x)!==l.root(y))l.join(x,y);}
   const li=l.ids(),pi=p.ids(),wmap=Array(pi.reduce((a,b)=>Math.max(a,b),-1)+1).fill(-1),owners=Array(wmap.length).fill(null);
   const raw=[],physicalRaw=[],extra=[],frees=[],ins=external.map(x=>li[portSignal(x)]),ext=external.map(x=>pi[portWire(x)]);
   for(const m of modules){
     m.b.frees.forEach(x=>frees.push(li[m.lo+x]));
     for(let j=0;j<m.g.wmap.length;j++){const v=pi[m.po+j],s=li[m.lo+m.g.wmap[j]];must(wmap[v]===-1||wmap[v]===s,"logical glue");wmap[v]=s;if(owners[v]===null)owners[v]=m.id;}
     m.b.g.forEach((x,i)=>{
       raw.push({kind:x.kind,a:x.a.map(v=>li[m.lo+v]),gen:x.gen});
       const q=m.g.g[i];physicalRaw.push({kind:q.kind,a:q.a.map(v=>pi[m.po+v])});
     });
     for(const q of m.g.g.slice(m.b.g.length))extra.push({kind:q.kind,a:q.a.map(v=>pi[m.po+v])});
   }
   // Interface cuts are owned by the receiving module.
   for(const [a,b] of links)owners[pi[portWire(a)]]=b.id;
   const g={g:[...physicalRaw,...extra],wmap,ports:ext},b={g:raw,d:Array(li.reduce((a,b)=>Math.max(a,b),-1)+1).fill(0),inputs:ins,ports:ins.slice(),frees};
   const degree=Array(wmap.length).fill(0);for(const q of g.g)for(const v of q.a)degree[v]++;for(const v of ext)degree[v]++;
   must(degree.every(x=>x===2)&&wmap.every(x=>x>=0),"physical gluing degree");
   must(g.g.length===count(modules,m=>m.g.g.length)&&g.wmap.length===P-links.length,"physical counts");
   const oriented=cutAudit.orient(b,g);
   return {b,g,oriented,owners,modules,links:links.length,n,W,cut,schedule};
 }
 function budget(z,cuts){
   const ids=[...new Set(cuts.map(x=>z.owners[x]))],damage=new Map(),g=Math.log2(z.n),j=Math.log2(z.cut);
   function add(path,v){damage.set(path,(damage.get(path)||0)+v);}
   for(const id of ids){
     const m=z.modules[id].meta;if(m.kind==="terminal")continue;
     const d=m.path.length;
     for(let a=0;a<d;a++)if(a<z.schedule.length)add(m.path.slice(0,a),m.kind==="direct"?m.size:2);
     if(m.kind==="in")add(m.path,4);else if(m.kind==="out")add(m.path,1);
   }
   let extra=0;const rows=[];
   for(const [path,d] of damage){
     const l=g-path.length,w=l-1,h=2**w,arm=z.schedule[path.length];must(arm==="P"||arm==="S","damage address");
     const capped=Math.min(d,h),bits=(arm==="P"?2:1)*w*capped;extra+=bits;rows.push({path,arm,h,removed_edge_bound:capped,bits});
   }
   const switchBits=z.n*(2*g-1)/2,raw=z.b.frees.length+cuts.length,
     structured=switchBits+cuts.length+M.massBound(z.n,z.cut,z.schedule)+extra;
   return {dirty_gadgets:ids.length,damage_bits:extra,rows,raw_source_bound:raw,structured_bound:structured,best_bound:Math.min(raw,structured)};
 }
 // Local fault theorem tested independently of compiler and physical cut
 // evaluator. Each omitted vertex constraint causes deletion of its
 // incident edges; every surviving path is determined by its first
 // (root,rank) pair, and untouched cycles have at most one assignment.
 function localFaults(){
   let cases=0,nontrivial=0;const rows=[];
   function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
   for(const h of [2,4]){
     let checked=0,maxP=0,maxS=0;
     for(const T of perms(h))for(let bad=0;bad<2**h;bad++)for(let edges=0;edges<2**h;edges++){
       let removed=edges;for(let p=0;p<h;p++)if((bad>>p&1)||(bad>>T[p]&1))removed|=1<<p;
       const incoming=Array(h).fill(-1),seen=new Set(),paths=[],cycles=[];
       for(let p=0;p<h;p++)if(!(removed>>p&1))incoming[T[p]]=p;
       for(let p=0;p<h;p++)if(incoming[p]===-1){let q=p,a=[];while(true){a.push(q);seen.add(q);if(removed>>q&1)break;q=T[q];}paths.push(a);}
       for(let p=0;p<h;p++)if(!seen.has(p)){let q=p,a=[];do{a.push(q);seen.add(q);q=T[q];}while(q!==p);cycles.push(a);}
       const E=bits(removed,h).reduce((a,b)=>a+b,0);
       must(paths.length===E,"path count");
       for(const orient of [0,Math.floor((2**h-1)/3)]){
         const ok=(p,r,d)=>bad>>p&1||r<=p&&(d===0)===(p===r)&&(p!==r||!(orient>>p&1));
         const localS=(p,r)=>bad>>p&1||r<p||r===p&&(orient>>p&1)===r%2;
         function pathCount(a,cycle){
           let z=0;
           function rec(i,v){
             if(i===a.length){if(!cycle||v.at(-1)[0]===v[0][0]&&(v[0][1]===0||v[0][1]===v.at(-1)[1]+1))z++;return;}
             for(let r=0;r<h;r++)for(let d=0;d<h;d++)if(ok(a[i],r,d)&&(!i||v.at(-1)[0]===r&&(d===0||d===v.at(-1)[1]+1)))rec(i+1,[...v,[r,d]]);
           }
           rec(0,[]);return z;
         }
         const signedCount=a=>Array.from({length:h},(_,r)=>r).filter(r=>a.every(p=>localS(p,r))).length;
         let pCount=1,sCount=1;
         for(const a of cycles){
           const z=pathCount(a,true),m=Math.min(...a),S=signedCount(a);
           must(z===((orient>>m&1)?0:1),"clean P cycle");
           must(S===m+((orient>>m&1)===m%2?1:0),"clean S cycle");
           pCount*=z;sCount*=S;
         }
         for(const a of paths){const z=pathCount(a,false),S=signedCount(a);must(z<=h*h&&S<=h,"path bound");pCount*=z;sCount*=S;}
         let Ah=1;for(let p=0;p<h;p++)Ah*=2*p+1;
         must(pCount<=h**(2*E)&&sCount<=Ah*h**E,"whole fault bound");
         if(pCount>1||sCount>1)nontrivial++;maxP=Math.max(maxP,pCount);maxS=Math.max(maxS,sCount);checked++;
       }
     }
     rows.push({h,cases:checked,max_P_label_assignments:maxP,max_S_label_assignments:maxS});cases+=checked;
   }return {cases,nontrivial,rows};
 }
 function preflight(){
   const graphs=[],physical=[];
   for(const mode of ["xor","mux"])for(const n of [4,8,16])for(const cut of [2,4].filter(x=>x<=n)){
     const k=Math.log2(n),schedules=[...new Set(["P".repeat(k-Math.log2(cut)),"S".repeat(k-Math.log2(cut)),Array.from({length:k-Math.log2(cut)},(_,i)=>i%2?"S":"P").join("")])];
     for(const s of schedules){
       const z=build(n,k,k,cut,s,mode),m=M.model(n,k,k,cut,s,mode,"sort");
       must(z.b.frees.length===m.free_bits,"source count");
       // Inlined sort exposes outputs. Closing its output ports may
       // remove or add ONE factors; record both counts, not equality.
       graphs.push({n,cut,s,mode,gates:z.g.g.length,wires:z.g.wmap.length,modules:z.modules.length,links:z.links,free:z.b.frees.length,inlined_open_output_model:m.total});
       if(n!==4)continue;
       const ext=new Set(z.g.ports),internal=Array.from({length:z.g.wmap.length},(_,i)=>i).filter(x=>!ext.has(x));
       const all=[[]];for(let i=0;i<16;i++)all.push([internal[Math.floor(i*internal.length/16)]]);
       for(let i=0;i<8;i++){const a=internal[(i*19+1)%internal.length],b=internal[(i*43+7)%internal.length];if(a!==b)all.push([a,b]);}
       for(const p of [[0,1,2,3],[0,2,1,3],[3,2,1,0],[0,0,2,3]])for(const cuts of all){
         const v=cutAudit.orientedSum(z.b,z.g,z.oriented,p.flatMap(x=>bits(x,k)),cuts),u=budget(z,cuts);
         must(v.absolute<=2**u.best_bound,"physical fault mass");
         if(!cuts.length)must(v.signed===(new Set(p).size===n?1:0),"uncut tensor");
         physical.push({n,cut,s,mode,p,cuts,dirty:u.dirty_gadgets,raw:v.absolute,signed:v.signed,best_bound:u.best_bound,structured_bound:u.structured_bound});
       }
     }
   }
   const tagGraphs=[],tagPhysical=[];
   for(const g of [2,3,4,5])for(const schedule of [...new Set(["P".repeat(g-1),"S".repeat(g-1),Array.from({length:g-1},(_,i)=>i%2?"S":"P").join("")])]){
     const n=2**g,w=g+1,z=build(n,g+w,g,2,schedule,"xor",w),m=M.model(n,g+w,g,2,schedule);
     must(z.b.frees.length===m.free_bits&&z.g.g.length===m.total,"modular Tag cost");
     tagGraphs.push({g,w,schedule,gates:z.g.g.length,wires:z.g.wmap.length,free:z.b.frees.length,modules:z.modules.length});
     if(g===2){
       const x=[1,2,3,0],t=[0,1,2,3],y=t.map(i=>x[i]),input=M.tagInput(g,w,x,t,y);
       const ext=new Set(z.g.ports),internal=Array.from({length:z.g.wmap.length},(_,i)=>i).filter(i=>!ext.has(i));
       for(const c of [[],...Array.from({length:24},(_,i)=>[internal[Math.floor(i*internal.length/24)]])]){
         const a=cutAudit.orientedSum(z.b,z.g,z.oriented,input,c),v=budget(z,c);
         must(a.absolute<=2**v.best_bound&&(!c.length?a.signed===1:true),"modular Tag cut");
         tagPhysical.push({schedule,cuts:c,absolute:a.absolute,signed:a.signed,...v});
       }
     }
   }
   const local=localFaults();
   return {status:"MODULAR_FAULT_BOUND_PASS",graphs,physical,tagGraphs,tagPhysical,local,scope:"Literal independently lowered gadget graphs; per-gadget fault ledger is a worst-case bound for this topology, including arbitrary internal cuts. Physical enumeration n=4; larger graphs structurally audited."};
 }
 return {preflight,build,budget};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeAudit};
if(typeof require!=="undefined"&&require.main===module){
 const {Builder:B,TABLE:T}=require("./phase_builder.js"),{make}=require("./preflight.js"),N=require("./telescoping_normalizer.js").makeStudy(B,make),core=require("./mixed_level_core.js").makeStudy(B,make),route=require("./ram_sort_fragment.js").makeStudy(B,make).routeInto,F=require("./full_signed_ram.js").makeStudy(B,T,make,route,N),G=require("./grouped_sorter.js").makeStudy(B,T,make,N,route,F),M=require("./mixed_level_tag.js").makeStudy(B,T,make,core,G,N),A=require("./cut_precision_audit.js").makeAudit(B,T,route,F);
 console.log(JSON.stringify(makeAudit(B,T,make,M,core,A).preflight(),null,2));
}
