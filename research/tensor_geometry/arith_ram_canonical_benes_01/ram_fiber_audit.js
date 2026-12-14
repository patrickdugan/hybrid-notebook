"use strict";
// Exhaustive original source fibers for a two-step canceling computation,
// and physical negative controls with one verifier predicate ablated.
function preflight(F,TABLE,wordMake){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const bits=(x,w)=>Array.from({length:w},(_,i)=>(x>>>i)&1);
 const spec={name:"guess_one_then_sign",program:[2,13,1,0,8,13,0,0],cap:2,W:4,open:[],ro:{},fixed:{}};
 const signed=F.compile(spec,"telescope",8),direct=F.compile(spec,"telescope",16),baseline=F.compile(spec,"bitonic_xor");
 let sourceCandidates=0,accepted=0,positive=0,negative=0,zero=0,net=0,allP=null,router=null;
 const byGuess=[];
 // Given g, both fetch words are pinned by ROM, all unused words zero.
 // The only unforced original source words are g's write-before and
 // SIGN's read value. Enumerate every assignment before checking memory.
 for(let g=0;g<2;g++){
   let a=0,b=0;
   for(let before=0;before<16;before++)for(let read=0;read<16;read++){
     const w=[g,2,13,1,0,0,0,before,0,8,13,0,0,read,0,0],trace=F.traceBits(signed,w);
     const {p}=F.desired(signed,[],trace),expect=before===0&&read===g?(g===0?1:-1):0;
     if(allP===null){allP=p;router=[...F.support(p,8)];must(router.reduce((s,x)=>s+x.w,0)===1,"exact routing fiber");}
     must(p.every((x,i)=>x===allP[i]),"fixed permutation across original source fiber");
     const q=F.evalCanonical(baseline,spec,{},w),v=F.evalCanonical(direct,spec,{},w),s=F.evalCanonical(signed,spec,{},w);
     must(q===expect&&v===expect&&s===expect,"exhaustive original source");
     a+=q;b+=s;net+=s;sourceCandidates++;
     if(s){accepted++;if(s===1)positive++;else negative++;}else zero++;
   }
   byGuess.push({g,bitonic:a,signed_canonical_section:b});
 }
 must(net===0&&accepted===2,"original cancellation");
 // Independent full routing support enumeration for the single fixed
 // permutation. Evaluate actual positive and negative complete-network
 // factors on both legal traces and a stale-read trace, as well as the
 // theorem-assisted exact sum over all 512 original source candidates.
 let sampled=0;
 const samples=[];
 for(const sign of [1,-1]){
   const pool=router.filter(x=>x.w===sign),step=Math.max(1,Math.floor(pool.length/64));
   for(let i=0;i<pool.length&&samples.filter(x=>x.w===sign).length<64;i+=step)samples.push(pool[i]);
 }
 for(const v of samples)for(const [g,read,before,expect] of [[0,0,0,1],[1,1,0,-1],[1,0,0,0],[0,0,1,0]]){
   const t=F.traceBits(signed,[g,2,13,1,0,0,0,before,0,8,13,0,0,read,0,0]);
   must(signed.b.evaluate([],[...t,...v.v],signed.graph)===expect*v.w,"integrated signed phase/control");sampled++;
 }
 const expected=F.enumerate(spec,{}).reduce((a,x)=>a+x.sign,0);must(net===expected,"direct semantics");
 const factorized={name:spec.name,sourceCandidates,positive,negative,zero,accepted,byGuess,router_permutation:allP,
   support_assignments:router.length,router_positive:router.filter(x=>x.w===1).length,router_negative:router.filter(x=>x.w===-1).length,router_signed_sum:router.reduce((a,x)=>a+x.w,0),
   integrated_physical_support_samples:sampled,exact_factorized_signed_contraction:net,expected,
   scope:"All original trace-source candidates after ROM/pad/guess pins, and all potentially nonzero routing assignments for fixed sorting permutation counted separately. Physical complete graph evaluated on canonical sections and sampled signed routing terms; not literal Cartesian-product enumeration."};
 TABLE.IGNORE2=[1,1,1,1];
 const ablations=[];
 const bad=[
   {name:"all_rom_write_then_halt",program:[1,15,1,0,0,1,0,0],ro:{15:0},tag:"read_only",first:[0,1,15,1,0,0,0,0]},
   {name:"illegal_opcode_then_halt",program:[15,0,0,0,0,1,0,0],tag:"opcode",first:[0,15,0,0,0,0,0,0]},
   {name:"illegal_shift_then_halt",program:[12,13,12,4,0,1,0,0],tag:"shift",first:[0,12,13,12,4,0,0,0]},
   {name:"illegal_guess_width_then_halt",program:[2,13,5,0,0,1,0,0],tag:"guess_width",first:[0,2,13,5,0,0,0,0]},
   {name:"pc_outside_program",program:[7,2,0,0,0,1,0,0],fixed:{8:0,9:1,10:0,11:0},tag:"pc",first:[0,7,2,0,0,0,0,0]}
 ];
 for(const q of bad){
   const s={...q,W:4,cap:2,open:[],ro:q.ro||{},fixed:q.fixed||{}};
   const z=F.compile(s,"telescope",8),words=[...q.first,0,0,1,0,0,0,0,0];
   const before=F.evalCanonical(z,s,{},words);must(before===0,"honest rejection "+q.name);
   const ids=new Set(z.checkTags[q.tag]);must(ids.size>0,"predicate IDs");
   for(const i of ids)must(z.graph.g[i].kind==="IMPLIES","predicate alignment");
   // Preserve the physical graph incidence; only replace the named
   // sink truth table by an all-ones table in a test-only copy.
   const broken={...z,graph:{...z.graph,g:z.graph.g.map((g,i)=>ids.has(i)?{...g,kind:"IGNORE2"}:g)}};
   const after=F.evalCanonical(broken,s,{},words);
   must(after===1,"ablation isolates "+q.name+" got "+after);
   ablations.push({program:q.name,predicate:q.tag,gates_ablated:ids.size,original:before,ablated:after});
 }
 return {status:"RAM_FIBER_AUDIT_PASS",factorized,ablations,
   scope:"Two-step exact factorized contraction, exhaustive original free words with fixed ROM/unused constraints; independent support enumeration of signed routing. Five isolated rejection predicates checked on complete graph with nonzero counterfactual."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={preflight};
if(typeof require!=="undefined"&&require.main===module){
 const {Builder,TABLE}=require("./phase_builder.js"),{make}=require("./preflight.js"),n=require("./telescoping_normalizer.js").makeStudy(Builder,make),route=require("./ram_sort_fragment.js").makeStudy(Builder,make).routeInto,F=require("./full_signed_ram.js").makeStudy(Builder,TABLE,make,route,n);
 console.log(JSON.stringify(preflight(F,TABLE,make),null,2));
}
