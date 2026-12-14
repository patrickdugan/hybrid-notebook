"use strict";
// Exact source and singleton absolute-mass budget audit. All large
// gate figures are composed models, and the sample kappa/caps are
// finite design choices, not parameters extracted from the manuscript.
function preflight(G,N,grouped){
 const must=(x,s)=>{if(!x)throw Error(s);};
 function log2(x){const s=x.toString(2),k=Math.min(53,s.length);return s.length-k+Math.log2(parseInt(s.slice(0,k),2));}
 function df(h){let a=1n;for(let i=0;i<h;i++)a*=BigInt(2*i+1);return a;}
 function mass(m,cut){
   const k=Math.log2(m),j=Math.min(k,Math.log2(cut));let a=1n;
   for(let l=j+1;l<=k;l++)a*=df(2**(l-1))**BigInt(m/2**l);
   return a;
 }
 const massRows=[];let massChecks=0;
 for(let k=1;k<=14;k++){
   const m=2**k;
   for(const cut of [2,4,16,32].filter(x=>x<=m)){
     const j=Math.log2(cut),lower=m*(k*(k-1)-j*(j-1))/8,upper=m*(k*(k+1)-j*(j+1))/4,a=mass(m,cut);
     must(Number.isInteger(lower)&&Number.isInteger(upper),"integral exponents");
     must(a>=1n<<BigInt(lower)&&a<=1n<<BigInt(upper),"double factorial bounds");
     must(a===N.maxMass(m,cut),"independent mass");
     const F=G.freeTile(m,cut);
     must(a<=1n<<BigInt(F),"absolute mass source bound");
     massRows.push({m,cut,free_bits:F,identity_log2:log2(a),lower_log2:lower,upper_log2:upper});massChecks++;
   }
 }
 // Source/cut tradeoff at G7. The number J counts only cuts that
 // actually touch tile interiors; the overall C also includes shell
 // and interface cuts. This is grouped mass, not original path count.
 const r=grouped.matched_g7.at(-1),C=r.n;
 const choices=[{tile:1,cut:1,tiles:r.n,sources_per_tile:0,total_routing_sources:0,composite:r.odd_even},...r.arms];
 const pareto=[];
 for(const J of [0,1,8,64,256,1024,C]){
   const all=choices.map(x=>({tile:x.tile,cut:x.cut,gates:x.composite,dirty_tiles:Math.min(J,x.tiles),extra_source_bound:Math.min(J,x.tiles)*x.sources_per_tile,grouped_path_bound_bits:C+Math.min(J,x.tiles)*x.sources_per_tile}));
   for(const extra of [0,C,4*C,16*C]){
     const z=all.filter(x=>x.extra_source_bound<=extra).reduce((a,b)=>a.gates<=b.gates?a:b);
     pareto.push({C,J,extra_source_cap:extra,...z});
   }
 }
 // Model final exact Tag(g,w) elimination at a finite illustrative
 // kappa=.05; impose an OPTIONAL source cap of n*w or 2*n*w.
 // This is not a claim that the final elimination step requires
 // the retained-hardware buffer cap.
 const tagBudget=[];
 for(const g of [2,4,6,8,10,12,14]){
   const n=2**g,w=Math.ceil(g**1.05),R=n*w;
   const baseline=G.tagModel(g,w,1,2,"xor","bitonic"),odd=G.tagModel(g,w,1,2,"xor","odd_even"),arms=[{tile:1,cut:1,gates:odd.total,free:0,identity_log2:0}];
   for(let l=1;l<=g;l++){
     const m=2**l,c=Math.min(m,16),z=G.tagModel(g,w,m,c,"xor","odd_even"),A=mass(m,c);
     arms.push({tile:m,cut:c,gates:z.total,free:z.total_routing_sources,identity_log2:n/m*log2(A)});
   }
   const best=cap=>arms.filter(x=>x.free<=cap).reduce((a,b)=>a.gates<=b.gates?a:b);
   const full=arms.at(-1),bestAny=best(Infinity),one=best(R),two=best(2*R);
   must(full.free===G.freeTile(n,Math.min(16,n)),"full free");
   tagBudget.push({g,n,w,R,bitonic:baseline.total,odd_even:odd.total,full,bestAny,cap_R:one,cap_2R:two,arms});
 }
 // The two assumptions tested here are distinct: an internal edge
 // may be opened as a demand even if it is never exceptional.
 // An upper bound on exceptional width alone cannot protect all tiles.
 const hitAll=[];
 for(const k of [10,20,40,80,160,320,640]){
   // S can be exponentially large. Compare log2(number of base gates
   // per tile) against .03*log2(h) to avoid gigantic integer sizes.
   // Example sizes h^(.01), h^(.03), h^(.06).
   for(const exp of [.01,.03,.06]){
     hitAll.push({log2_h:k,tile_gate_exponent:exp,
       one_cut_per_tile_log2_ratio_to_exceptional_budget:(.03-exp)*k,
       fits_exceptional_budget_up_to_constants:exp>=.03});
   }
 }
 return {status:"MOTIF_BUDGET_AUDIT_PASS",mass_checks:massChecks,massRows,pareto,tagBudget,hitAll,
   symbolic:{replica_bundle_exponent:".25",maximum_load_extra_exponent:".002",dictionary_key_exponent:".8",interface_only_dictionary_slack:".55",
   fixed_cutoff_mass_lower:"N/8 * (ell*(ell-1)-j*(j-1))",structural_consequence:"ell^2=O(w) for fixed j, hence removed comparator fraction O(w/g^2)=o(1) for w=ceil(g^(1+kappa)), 0<kappa<1",grouped_bound:"F_out+C+sum_{dirty tiles}F_tile"},
   scope:"Exact mass checks and illustrative finite source/cut caps; no actual geometric placement, motif selection, or manuscript precision constants instantiated. Final tagged-call gate models use kappa=.05 and cutoff<=16 as explicit finite design choices."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={preflight};
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder:B,TABLE:T}=require("./phase_builder.js"),{make}=require("./preflight.js"),N=require("./telescoping_normalizer.js").makeStudy(B,make),route=require("./ram_sort_fragment.js").makeStudy(B,make).routeInto,F=require("./full_signed_ram.js").makeStudy(B,T,make,route,N),G=require("./grouped_sorter.js").makeStudy(B,T,make,N,route,F);
 console.log(JSON.stringify(preflight(G,N,JSON.parse(fs.readFileSync(__dirname+"/GROUPED_SORT_RECEIPT.json","utf8"))),null,2));
}
