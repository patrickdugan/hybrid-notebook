"use strict";
// Conditional exact factorization over independent certificate planes,
// plus an explicit logarithmic lower bound from one local assertion cut.
function makeAudit(B,TABLE,make,M,I,A){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const bits=(x,w)=>Array.from({length:w},(_,i)=>Math.floor(x/2**i)%2);
 const swCount=n=>n*(2*Math.log2(n)-1)/2;
 const outside="@outside";
 function groups(z){
   const G=new Map([[outside,{name:outside,factors:[],sources:[]}]]);
   const dep=Array(z.b.d.length).fill(null),offsets=[];let f=0,q=0;
   z.b.inputs.forEach(x=>dep[x]=outside);
   for(const m of z.modules){
     const name=m.meta.plane===undefined||m.meta.plane===null?outside:m.meta.plane;
     if(!G.has(name))G.set(name,{name,factors:[],sources:[]});
     const a=G.get(name);offsets.push({raw:q,free:f});
     for(let j=0;j<m.b.frees.length;j++){const x=z.b.frees[f];must(dep[x]===null,"free driver");dep[x]=name;a.sources.push({index:f,signal:x});f++;}
     for(let j=0;j<m.b.g.length;j++)a.factors.push(q++);
   }
   must(q===z.b.g.length&&f===z.b.frees.length,"group indexing");
   must(G.get(outside).sources.length===swCount(z.n)&&G.get(outside).sources.every((x,i)=>x.index===i),"master source order");
   const owners=[];for(const a of G.values())for(const i of a.factors)owners[i]=a.name;
   const masterSignals=new Set(G.get(outside).sources.map(x=>x.signal));
   for(let i=0;i<z.b.g.length;i++){
     const g=z.b.g[i],a=owners[i],inputs=g.gen?g.a.slice(0,-1):g.a;
     must(inputs.every(x=>dep[x]===a||(a!==outside&&masterSignals.has(x))),"cross-plane or generated exterior dependency");
     if(g.gen){const x=g.a.at(-1);must(dep[x]===null,"generator driver");dep[x]=a;}
   }
   must(dep.every(x=>x!==null),"dependency coverage");
   return {G,dep,offsets,owners};
 }
 function over(z,cuts){
   const m=new Map(cuts.map((x,i)=>[x,i])),a=Array(z.g.wmap.length).fill(-1);
   must(m.size===cuts.length&&cuts.every(x=>!z.g.ports.includes(x)),"internal cuts");
   for(const x of z.oriented.order)a[x]=m.has(x)?m.get(x):z.oriented.parent[x]<0?-1:a[z.oriented.parent[x]];
   return a;
 }
 function evaluator(z,input,cuts,values,g){
   const o=over(z,cuts),v=new Int8Array(z.b.d.length).fill(-1);
   z.b.inputs.forEach((x,i)=>v[x]=input[i]);
   // Negative references index the cut-bit array; nonnegative ones
   // read the unique logical driver. All cut downstream pieces are
   // evaluated with the independently fixed downstream bit.
   const ops=z.b.g.map((x,i)=>{
     const p=z.g.g[i],a=(x.gen?p.a.slice(0,-1):p.a).map(w=>o[w]<0?z.g.wmap[w]:-1-o[w]);
     return {a,t:TABLE[x.kind],out:x.gen?x.a.at(-1):-1};
   });
   const get=x=>x<0?values[-1-x]:v[x];
   function run(ids){let w=1;
     for(const i of ids){
       const p=ops[i],a=p.a;let k=0;
       for(let j=0;j<a.length;j++){const b=get(a[j]);must(b===0||b===1,"unassigned physical input");k|=b<<j;}
       if(p.out>=0)v[p.out]=p.t[k]===1?0:1;else{w*=p.t[k];if(!w)return 0;}
     }return w;
   }
   const all=Array.from({length:z.b.g.length},(_,i)=>i);
   function fixed(w){must(w.length===z.b.frees.length,"fixed source width");z.b.frees.forEach((x,i)=>v[x]=w[i]);return run(all);}
   function conditional(master){
     const out=g.G.get(outside);must(master.length===out.sources.length,"master width");
     out.sources.forEach((x,i)=>v[x.signal]=master[i]);
     const scalar=run(out.factors);let net=BigInt(scalar),abs=BigInt(Math.abs(scalar)),assignments=1n;
     const planes=[];
     for(const [name,a] of g.G){
       if(name===outside)continue;
       const k=a.sources.length;must(k<=16,"conditional exact plane cap");let n=0,u=0;
       for(let j=0;j<2**k;j++){
         a.sources.forEach((x,i)=>v[x.signal]=(j>>i)&1);const x=run(a.factors);n+=x;u+=Math.abs(x);
       }
       net*=BigInt(n);abs*=BigInt(u);assignments*=1n<<BigInt(k);
       planes.push({plane:name,source_bits:k,net:n,absolute:u});
     }
     return {outside:scalar,signed:String(net),absolute:String(abs),factorized_assignments:String(assignments),planes};
   }
   return {fixed,conditional,over:o};
 }
 function rootPredicateCut(z,g,plane,p){
   const m=z.modules.find(x=>x.meta.kind==="label"&&x.meta.plane===plane&&x.meta.p===p);
   must(m&&m.meta.arm==="P","P vertex");
   const a=m.b.g.findIndex(x=>x.kind==="EQ2");
   must(a>=0,"root equality");
   const f=g.offsets[m.id].raw+a,c=z.g.g[f].a[0];
   must(z.owners[c]===m.id&&!z.controlInterfaceSet.has(c)&&!z.g.ports.includes(c),"root predicate input edge");
   return {wire:c,sourceOffset:g.offsets[m.id].free,module:m};
 }
 function masterCut(z,g){
   // Choose a non-driver master copy-tree edge feeding at least two
   // certificate planes. A single cut can change coherent controls in
   // several planes; this is the precise case the new proof must permit.
   const names=g.owners;
   for(let c=0;c<z.g.wmap.length;c++){
     if(z.modules[z.owners[c]].meta.kind!=="master"||z.controlInterfaceSet.has(c)||z.oriented.parent[c]<0)continue;
     const o=over(z,[c]),hit=new Set();
     for(let i=0;i<z.b.g.length;i++)if(z.g.g[i].a.some(x=>o[x]===0))hit.add(names[i]);
     const planes=[...hit].filter(x=>x!==outside);
     if(planes.length>=2)return {wire:c,planes,also_outside:hit.has(outside)};
   }
   throw Error("no branching master cut");
 }
 function conditionalBound(z,q,cuts){
   const d=I.damage(z,cuts),rows=new Map(d.rows.map(x=>[x.plane,x]));
   for(const x of q.planes){
     const l=Math.log2(z.n)-x.plane.length,w=l-1,h=2**w,arm=z.schedule[x.plane.length],e=rows.get(x.plane)?.removed||0;
     let b=1n;if(arm==="S")for(let p=0;p<h;p++)b*=BigInt(2*p+1);
     b*=BigInt(h)**BigInt((arm==="P"?2:1)*e);
     must(BigInt(x.absolute)<=b,"conditional local bound");
   }
   const U=M.massBound(z.n,z.cut,z.schedule);
   must(BigInt(q.absolute)<=1n<<BigInt(U+d.damage_bits),"conditional total bound");
   return d.damage_bits;
 }
 function preflight(){
   const structural=[];for(const g of [2,3,4,5,6])for(const s of ["P","S","M"]){
     const n=2**g,cut=Math.min(4,n),l=g-Math.log2(cut),schedule=s==="M"?Array.from({length:l},(_,i)=>i%2?"S":"P").join(""):s.repeat(l),
       z=I.build(n,g+1,g,cut,schedule,"xor",1),q=groups(z);
     structural.push({g,cut,schedule,groups:q.G.size,source_bits:z.b.frees.length,factors:z.b.g.length,control_interfaces:z.controlInterfaces.length});
   }
   // Verify conditioned products against explicit whole-source sums
   // at n=4, including every master assignment and both downstream
   // values at the chosen cut.
   let small=0,smallAssignments=0;
   for(const s of ["P","S"]){
     const z=I.build(4,2,2,2,s,"xor"),g=groups(z),input=[0,1,2,3].flatMap(x=>bits(x,2)),r=z.b.frees.length-6;
     const cut=s==="P"?rootPredicateCut(z,g,"",1).wire:z.controlInterfaces[0];
     for(let c=0;c<2;c++)for(let m=0;m<64;m++){
       const master=bits(m,6),e=evaluator(z,input,[cut],[c],g),q=e.conditional(master);
       let n=0,a=0;for(let j=0;j<2**r;j++){const x=e.fixed([...master,...bits(j,r)]);n+=x;a+=Math.abs(x);smallAssignments++;}
       must(q.signed===String(n)&&q.absolute===String(a),"conditional product vs whole source");
       conditionalBound(z,q,[cut]);small++;
     }
   }
   const conditioned=[];
   for(const schedule of ["PP","SP","SS"]){
     const n=8,z=I.build(n,3,3,2,schedule,"xor"),g=groups(z),p=Array.from({length:n},(_,i)=>i),input=p.flatMap(x=>bits(x,3)),
       master=I.reencode(n,2,schedule,M.witness(p,make(p),schedule).v).slice(0,swCount(n)),c=masterCut(z,g);
     must(I.damage(z,[c.wire]).damage_bits===0,"master cut not label fault");
     const test=[{name:"uncut",cuts:[],values:[]},{name:"master_unchanged",cuts:[c.wire],values:[0]},{name:"master_flipped",cuts:[c.wire],values:[1]}];
     if(schedule[0]==="P"){const d=rootPredicateCut(z,g,"",3);test.push({name:"root_predicate",cuts:[d.wire],values:[1]});test.push({name:"master_plus_predicate",cuts:[c.wire,d.wire],values:[1,1]});}
     else {const d=z.controlInterfaces.find(w=>z.modules[z.owners[w]].meta.plane==="");must(d!==undefined,"root control port");test.push({name:"coherent_port_flip",cuts:[d],values:[1]});}
     for(const t of test){
       const e=evaluator(z,input,t.cuts,t.values,g),q=e.conditional(master),damage=conditionalBound(z,q,t.cuts);
       if(t.name==="uncut"||t.name==="master_unchanged")must(q.signed==="1","canonical identity conditional");
       if(t.name==="root_predicate")must(q.absolute==="4"&&q.signed==="4","exact four-fold fault");
       conditioned.push({schedule,...t,branch:c,damage,...q});
     }
   }
   // One cut to the root==0-distance equality of a singleton cycle.
   // All switches are straight, all other labels canonical. Setting
   // the downstream root flag to one admits every r<=p with d=0.
   // Check all r at the last root pair through n=256, and every
   // assignment in a selected multiple-cut Cartesian family.
   const lower=[];
   for(const k of [2,3,4,5,6,7,8]){
     const n=2**k,s="P".repeat(k-1),w=k-1,p=n/2-1,z=I.build(n,k,k,2,s,"xor"),g=groups(z),id=Array.from({length:n},(_,i)=>i),input=id.flatMap(x=>bits(x,k)),
       src=I.reencode(n,2,s,M.witness(id,make(id),s).v),c=rootPredicateCut(z,g,"",p),e=evaluator(z,input,[c.wire],[1],g);
     let positives=0;
     must(evaluator(z,input,[],[],g).fixed(src)===1,"uncut identity");
     for(let r=0;r<=p;r++){const a=src.slice();a.splice(c.sourceOffset,w,...bits(r,w));must(e.fixed(a)===1,"single-cut positive witness");positives++;}
     lower.push({n,root_pair:p,cut:c.wire,distinct_positive_witnesses:positives,log2_lower:k-1,damage_bits:I.damage(z,[c.wire]).damage_bits});
   }
   const n=16,k=4,s="PPP",id=Array.from({length:n},(_,i)=>i),input=id.flatMap(x=>bits(x,k)),z=I.build(n,k,k,2,s,"xor"),g=groups(z),src=I.reencode(n,2,s,M.witness(id,make(id),s).v),
     ps=[6,7],cs=ps.map(p=>rootPredicateCut(z,g,"",p)),e=evaluator(z,input,cs.map(x=>x.wire),[1,1],g);let count=0;
   for(let a=0;a<=ps[0];a++)for(let b=0;b<=ps[1];b++){const x=src.slice();x.splice(cs[0].sourceOffset,k-1,...bits(a,k-1));x.splice(cs[1].sourceOffset,k-1,...bits(b,k-1));must(e.fixed(x)===1,"two-cut product");count++;}
   must(count===(ps[0]+1)*(ps[1]+1),"two-cut count");
   return {status:"ISOLATED_CONDITIONAL_AND_LOWER_PASS",structural,small,smallAssignments,conditioned,lower,multiple:{n,pairs:ps,cuts:cs.map(x=>x.wire),distinct_positive_witnesses:count},scope:"Exact conditional sums at n=4,8; explicit positive witness lower bounds through n=256. Master bits and downstream cut bits fixed in conditional tests, not full free-source contraction at n=8 or larger."};
 }
 return {preflight,groups,evaluator};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeAudit};
if(typeof require!=="undefined"&&require.main===module){
 const {Builder:B,TABLE:T}=require("./phase_builder.js"),{make}=require("./preflight.js"),N=require("./telescoping_normalizer.js").makeStudy(B,make),C0=require("./mixed_level_core.js").makeStudy(B,make),route=require("./ram_sort_fragment.js").makeStudy(B,make).routeInto,F=require("./full_signed_ram.js").makeStudy(B,T,make,route,N),G=require("./grouped_sorter.js").makeStudy(B,T,make,N,route,F),M=require("./mixed_level_tag.js").makeStudy(B,T,make,C0,G,N),A=require("./cut_precision_audit.js").makeAudit(B,T,route,F),C=require("./isolated_plane_core.js").makeStudy(B,make),J=require("./isolated_plane_glue.js").makeGlue(A),I=require("./isolated_plane.js").makeStudy(B,T,make,M,C,J,A);
 console.log(JSON.stringify(makeAudit(B,T,make,M,I,A).preflight(),null,2));
}
