"use strict";
// Cut-sensitive absolute path bound for deterministic-source trivalent
// programs. Audit physical COPY3 trees and compare an oriented exact
// contraction against independent brute-force physical edge sums.
function makeAudit(Builder,TABLE,routeInto,F){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const bit=(x,i)=>Math.floor(x/2**i)%2,bits=(x,w)=>Array.from({length:w},(_,i)=>bit(x,i));
 function orient(b,g){
   must(b.ports.length===b.inputs.length&&b.ports.every((x,i)=>x===b.inputs[i]),"fixed input pins only");
   const d=Array(b.d.length).fill(-1),free=new Map(b.frees.map((x,i)=>[x,i]));
   const set=(s,w)=>{must(d[s]===-1&&g.wmap[w]===s,"unique logical driver");d[s]=w;};
   b.inputs.forEach((s,i)=>set(s,g.ports[i]));
   const initialized=new Set([...b.inputs,...b.frees]);
   for(let i=0;i<b.g.length;i++){
     const x=b.g[i],p=g.g[i];
     must(p.kind===x.kind&&p.a.every((w,j)=>g.wmap[w]===x.a[j]),"raw physical alignment");
     if(x.gen){
       const o=x.a.at(-1);must(!initialized.has(o)&&x.a.slice(0,-1).every(s=>initialized.has(s)),"generator DAG");
       const T=TABLE[x.kind],H=T.length/2;
       for(let j=0;j<H;j++)must(T[j]+T[j+H]===1&&[T[j],T[j+H]].every(x=>x===0||x===1),"deterministic generator");
       initialized.add(o);set(o,p.a.at(-1));
     }else if(x.kind==="ONE"&&free.has(x.a[0])&&d[x.a[0]]<0)set(x.a[0],p.a[0]);
   }
   must(d.every(w=>w>=0),"all signals have drivers");
   const adj=Array.from({length:g.wmap.length},()=>[]),copies=[];
   for(let i=b.g.length;i<g.g.length;i++){
     const x=g.g[i];if(x.kind==="ONE"){must(x.a.length===1,"termination");continue;}
     must(x.kind==="COPY3"&&x.a.length===3&&x.a.every(w=>g.wmap[w]===g.wmap[x.a[0]]),"copy tree kind");
     const k=copies.length;copies.push(x.a);x.a.forEach(w=>adj[w].push(k));
   }
   const parent=Array(g.wmap.length).fill(-2),seen=Array(copies.length).fill(false),order=[];
   for(const w of d){
     must(parent[w]===-2,"distinct driver wires");parent[w]=-1;
     const q=[w];for(let i=0;i<q.length;i++){
       const v=q[i];order.push(v);
       for(const k of adj[v])if(!seen[k]){
         seen[k]=true;for(const u of copies[k])if(u!==v){must(parent[u]===-2,"acyclic copy tree");parent[u]=v;q.push(u);}
       }
     }
   }
   must(parent.every(x=>x>=-1)&&seen.every(Boolean),"connected copy forest");
   must(g.wmap.length===b.d.length+2*copies.length,"copy forest size");
   return {parent,order,drivers:d,copy_factors:copies.length,logical_signals:d.length,free_bits:b.frees.length,internal_edges:g.wmap.length-g.ports.length};
 }
 function orientedSum(b,g,o,input,cuts){
   const cf=new Map(cuts.map((w,i)=>[w,i])),ext=new Set(g.ports);
   must(cf.size===cuts.length&&cuts.every(w=>!ext.has(w)&&w>=0&&w<g.wmap.length),"cuts internal");
   const free=b.frees.length,over=Array(g.wmap.length).fill(-1);
   for(const w of o.order)over[w]=cf.has(w)?free+cf.get(w):o.parent[w]<0?-1:over[o.parent[w]];
   must(free+cuts.length<=22,"exact oriented enumeration cap");
   let signed=0,absolute=0,positive=0,negative=0;
   for(let m=0;m<2**(free+cuts.length);m++){
     const v=Array(b.d.length).fill(-1);
     b.inputs.forEach((s,i)=>v[s]=input[i]);b.frees.forEach((s,i)=>v[s]=bit(m,i));
     const get=w=>over[w]>=0?bit(m,over[w]):v[g.wmap[w]];
     let z=1;
     for(let i=0;i<b.g.length;i++){
       const x=b.g[i],p=g.g[i],a=p.a,t=TABLE[x.kind];
       if(x.gen){
         let k=0;for(let j=0;j<a.length-1;j++){const q=get(a[j]);must(q>=0,"oriented generator input");k|=q<<j;}
         const H=t.length/2;v[x.a.at(-1)]=t[k]===1?0:1;
         // Upstream output is forced even when the wire is cut; its
         // downstream endpoint reads the independent cut bit.
       }else{
         let k=0;for(let j=0;j<a.length;j++){const q=get(a[j]);must(q>=0,"oriented sink input");k|=q<<j;}
         z*=t[k];if(z===0)break;
       }
     }
     signed+=z;absolute+=Math.abs(z);if(z===1)positive++;if(z===-1)negative++;
   }
   must(absolute<=2**(free+cuts.length),"cut bound");
   return {signed,absolute,positive,negative,source_bound_bits:free+cuts.length};
 }
 function brute(b,g,input,cuts){
   const fixed=new Map(g.ports.map((w,i)=>[w,input[i]])),cut=new Set(cuts),variables=new Map(),seen=new Set();
   let n=0;for(let w=0;w<g.wmap.length;w++)if(!fixed.has(w))variables.set(w,n++);
   const extra=new Map(cuts.map(w=>[w,n++]));
   const factors=g.g.map(x=>({t:TABLE[x.kind],a:x.a.map(w=>{
     if(fixed.has(w))return {c:fixed.get(w)};
     if(cut.has(w)){if(seen.has(w))return {v:extra.get(w)};seen.add(w);}
     return {v:variables.get(w)};
   })}));
   must(n<=20,"brute physical cap");let signed=0,absolute=0;
   for(let m=0;m<2**n;m++){
     let z=1;for(const g of factors){let k=0;for(let j=0;j<g.a.length;j++){const a=g.a[j];k|=(a.c===undefined?bit(m,a.v):a.c)<<j;}
       z*=g.t[k];if(z===0)break;}
     signed+=z;absolute+=Math.abs(z);
   }return {signed,absolute,physical_variables:n};
 }
 function* subsets(a,max,start=0,p=[]){
   yield p.slice();if(p.length===max)return;
   for(let i=start;i<a.length;i++){p.push(a[i]);yield*subsets(a,max,i+1,p);p.pop();}
 }
 function smallAudit(){
   const circuits=[];
   {const b=new Builder(),a=b.open(),y=b.not(a);b.emit("ONE",[y]);circuits.push({name:"tight_cut",b});}
   {const b=new Builder(),a=b.open(),f=b.free(),x=b.xor(a,f);b.pin(x,1);b.emit("PHASE2",[a,f]);b.emit("PHASE2",[x,f]);circuits.push({name:"copy_phase",b});}
   {const b=new Builder(),a=b.open(),f=b.free(),x=b.and(a,f),y=b.xor(x,a);b.pin(y,1);b.emit("SIGN_BIT",[f]);circuits.push({name:"chain",b});}
   const rows=[];let cases=0,tight=null;
   for(const {name,b} of circuits){
     const g=b.graph(),o=orient(b,g),internal=Array.from({length:g.wmap.length},(_,i)=>i).filter(w=>!g.ports.includes(w));let n=0;
     for(const input of [[0],[1]])for(const cut of subsets(internal,2)){
       const x=orientedSum(b,g,o,input,cut),y=brute(b,g,input,cut);
       must(x.signed===y.signed&&x.absolute===y.absolute,"cut vs independent brute "+name);
       if(name==="tight_cut"&&input[0]===0&&cut.length===1){must(x.absolute===2,"tight cut");tight={uncut_mass:1,cut_mass:x.absolute,source_bound_bits:x.source_bound_bits};}
       n++;cases++;
     }
     rows.push({name,gates:g.g.length,internal_edges:internal.length,free_bits:b.frees.length,cases:n});
   }return {cases,rows,tight};
 }
 function sorterAudit(){
   const b=new Builder(),x=Array.from({length:4},()=>b.openWord(2)),y=routeInto(b,x,2,"xor");
   for(let i=1;i<y.length;i++)b.pin(b.gt(y[i],y[i-1]),1);
   const g=b.graph(),o=orient(b,g),pinned=new Set(g.ports),w=Array.from({length:g.wmap.length},(_,i)=>i).filter(i=>!pinned.has(i));
   const inputs=[[0,1,2,3],[0,2,1,3],[3,2,1,0]],rows=[];let cases=0,control=0;
   for(const p of inputs){
     const input=p.flatMap(v=>bits(v,2)),base=orientedSum(b,g,o,input,[]);
     let orig=0,abs=0;for(let m=0;m<2**b.frees.length;m++){const z=b.evaluate(input,m,g);orig+=z;abs+=Math.abs(z);}
     must(base.signed===orig&&base.absolute===abs&&orig===1,"actual sorter uncut");
     const cuts=[[]];
     for(let i=0;i<24;i++)cuts.push([w[Math.floor(i*w.length/24)]]);
     for(let i=0;i<12;i++){const a=w[(i*17+3)%w.length],c=w[(i*37+11)%w.length];if(a!==c)cuts.push([a,c]);}
     for(let i=0;i<4;i++){const a=[w[(i*13+1)%w.length],w[(i*29+9)%w.length],w[(i*43+17)%w.length]];if(new Set(a).size===3)cuts.push(a);}
     let max=0,exceeds=0;
     for(const c of cuts){const z=orientedSum(b,g,o,input,c);max=Math.max(max,z.absolute);if(z.absolute>base.absolute)exceeds++;cases++;if(!c.length)control++;}
     rows.push({p,uncut:base,cut_cases:cuts.length,max_cut_mass:max,cut_cases_exceed_uncut_mass:exceeds});
   }return {cases,uncut_controls:control,structure:{gates:g.g.length,...{free_bits:o.free_bits,internal_edges:o.internal_edges,copy_factors:o.copy_factors}},rows};
 }
 function structuralRAM(fixture){
   const rows=[];for(const s of fixture.specs.filter(x=>["guess2_add_open_sign","indirect_store_then_sign"].includes(x.name))){
     for(const [arm,cut] of [["parent_mux",2],["telescope",2],["telescope",16]]){
       const z=F.compile(s,arm,cut),o=orient(z.b,z.graph);must(o.free_bits===z.stats.total_free_bits,"full RAM source audit");
       rows.push({program:s.name,arm,cut,gates:z.stats.gates,trace_bits:z.traceBits,routing_bits:z.routingBits,free_bits:o.free_bits,internal_edges:o.internal_edges,copy_factors:o.copy_factors,logical_signals:o.logical_signals});
     }
   }return rows;
 }
 function precision(dy,inv,tel,state){
   const x=tel.matched_g7.at(-1),p=inv.matched_g7.find(v=>v.n===x.n),n=x.n,k=Math.log2(n),cut=p.dyadic_best.cut,switches=n*(2*k-1)/2;
   let labels=0,coef=0,B=0;
   const levels=[];
   for(let l=Math.log2(cut)+1;l<=k;l++){
     const h=2**(l-1),w=l-1,nodes=n/2**l,arm=dy.coefficient_scaling.find(x=>x.h===h).hybrid_choice;
     const f=arm==="balanced"?4*h-3:w+3*h-2;
     labels+=nodes*h*w;coef+=nodes*f;B+=nodes*(2*h-1);
     levels.push({h,w,nodes,arm,coefficient_free_per_node:f});
   }
   must(B===p.dyadic_best.normalization_exponent,"old dyadic height");
   const old={name:"inverse_dyadic_cut"+cut,switch_bits:switches,label_bits:labels,coefficient_bits:coef,source_bits:switches+labels+coef,denominator:B,uncut_scaled_log2:state.mass.previous_dyadic_exact_max_log2,composite_gates:p.dyadic_best.composite};
   const newer=[x.best,x.hybrids.find(v=>v.cut===32)].map(z=>({name:"telescoping_cut"+z.cut,switch_bits:switches,label_bits:z.free_label_bits,coefficient_bits:0,source_bits:switches+z.free_label_bits,denominator:0,uncut_scaled_log2:z.absolute_mass_log2,composite_gates:z.composite}));
   // The manuscript's deterministic Batcher sorter has no extra
   // free routing bits. A unique-witness Beneš arm is also retained.
   let canonicalLabels=0;for(let l=Math.log2(p.canonical_best.cut)+1;l<=k;l++)canonicalLabels+=n*(l-1);
   const canonical={name:"inverse_parsimonious_cut"+p.canonical_best.cut,switch_bits:switches,label_bits:canonicalLabels,coefficient_bits:0,source_bits:switches+canonicalLabels,denominator:0,uncut_scaled_log2:0,composite_gates:p.canonical_best.composite};
   const bitonic={name:"deterministic_bitonic",switch_bits:0,label_bits:0,coefficient_bits:0,source_bits:0,denominator:0,uncut_scaled_log2:0,composite_gates:x.bitonic};
   const arms=[bitonic,canonical,old,...newer],cutRows=[];
   for(const C of [0,n,4*n])for(const a of arms){
     const raw=a.source_bits+C,scaled=raw-a.denominator;
     cutRows.push({C,name:a.name,raw_path_log2_upper:raw,scaled_path_log2_upper:scaled,high_error_required_extra_bits:a.denominator,low_error_required_extra_bits:scaled});
   }
   // Illustrative *finite* lemma:digits inputs; no claim of actual
   // manuscript values for U, z, delta, q_* or the template constant M.
   const U=n,C=n,z=n,deltaDen=8;
   const example=arms.map(a=>{
     const b=Math.ceil(Math.max(a.source_bits+C,C,z)/U),cL=deltaDen*(5*b+1);
     return {name:a.name,b,cL_min:cL,cH_constant:deltaDen*(cL*b+3*b+2),cH_M_coefficient:deltaDen*b};
   });
   return {n,arms,levels,cutRows,example:{U,C,z,delta:"1/8",q_star:1,assumed_total_multiplicity_at_most:C,other_path_sources_assumed_zero:true,rows:example},
     source_bound_saving_raw:old.source_bits-newer[0].source_bits,source_bound_saving_scaled:old.source_bits-B-newer[0].source_bits,denominator_saving:B};
 }
 function preflight(fixture,dy,inv,tel,state){
   return {status:"CUT_PRECISION_AUDIT_PASS",small:smallAudit(),sorter:sorterAudit(),full_ram_structural:structuralRAM(fixture),precision:precision(dy,inv,tel,state),
    scope:"For a fixed input entry in a deterministic-source DAG with COPY3 trees and +/-1 constraint sinks, sum absolute weights after cutting C internal wires is <=2^(F+C). Includes arbitrary settings of both cut ends, before any dyadic scalar. Finite precision example conditional on stated budgets; not a proof of the manuscript's acceleration or geometry."};
 }
 return {preflight,orient,orientedSum,brute};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeAudit};
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder,TABLE}=require("./phase_builder.js"),{make}=require("./preflight.js"),n=require("./telescoping_normalizer.js").makeStudy(Builder,make),route=require("./ram_sort_fragment.js").makeStudy(Builder,make).routeInto,F=require("./full_signed_ram.js").makeStudy(Builder,TABLE,make,route,n),read=n=>JSON.parse(fs.readFileSync(__dirname+"/"+n,"utf8"));
 console.log(JSON.stringify(makeAudit(Builder,TABLE,route,F).preflight(read("RAM_G2_FIXTURE.json"),read("DYADIC_CYCLE_RECEIPT.json"),read("MASKED_INVERSE_RECEIPT.json"),read("TELESCOPING_RECEIPT.json"),read("TELESCOPING_STATE_RECEIPT.json")),null,2));
}
