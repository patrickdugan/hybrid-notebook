"use strict";
// Equal-budget comparison of full mixed levels, signed-only tiling,
// mixed-level tiling, and deterministic odd-even shell. Uses the same
// exact mass ceilings, not an incomparable free-source budget.
function preflight(M,G,budget){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const log2=x=>{const s=x.toString(2),k=Math.min(53,s.length);return s.length-k+Math.log2(parseInt(s.slice(0,k),2));};
 const rows=[];
 for(const r of budget.tagBudget){
   const {g,n,w,R}=r,W=g+w,baseline=G.model(n,W,g,1,2,"xor","odd_even",false),caps=[0,R,2*R],cases=[];
   for(const cap of caps){
     const b={tile:1,cut:1,schedule:"",gates:baseline.total+n*W,free:0,massUpper:0,exact_log2:0};
     cases.push({cap,pure_signed_tiled:b,mixed_tiled:b,full_mixed:null,free_capped:b,robust:[0,1,8,64].map(C=>({C,cap:C+cap,best:b}))});
   }
   let candidates=0;
   for(let m=2;m<=n;m*=2){
     const k=Math.log2(m),L=n/m,small=G.model(m,W,g,1,2,"xor","odd_even",false),
       shell=baseline.merge_gates-L*small.merge_gates,kind=m===n?"tag":"sort",end=m===n?0:n*W;
     for(const cut of [2,4,8,16,32,64].filter(x=>x<=m)){
       const j=Math.log2(cut),sw=m*(2*k-1)/2,K0=Math.max(4,cut)*(k*(k-1)-j*(j-1));
       for(let q=0;q<2**(k-j);q++){
         const schedule=Array.from({length:k-j},(_,i)=>(q>>i&1)?"S":"P").join(""),x=M.model(m,W,g,cut,schedule,"xor",kind),
           U=M.massBound(m,cut,schedule),z={tile:m,cut,schedule,gates:L*x.total+shell+end,free:L*x.free_bits,massUpper:L*U,
             per_tile_sources:x.free_bits,per_tile_mass:U,per_tile_switches:sw,per_cut_damage_bits:K0};candidates++;
         function take(a,key){if(!a[key]||z.gates<a[key].gates)a[key]=z;}
         for(const a of cases){
           if(z.massUpper<=a.cap){take(a,"mixed_tiled");if(!schedule.includes("P"))take(a,"pure_signed_tiled");if(m===n)take(a,"full_mixed");}
           if(z.free<=a.cap)take(a,"free_capped");
           for(const f of a.robust){
             const D=Math.min(f.C,L);
             // Sum intact raw masses and charge each dirty tile via
             // either all its free sources, or switches+mass+damage.
             const bound=f.C+Math.min(z.free,z.massUpper+Math.min(D*Math.max(0,x.free_bits-U),D*sw+K0*f.C));
             if(bound<=f.cap&&z.gates<f.best.gates)f.best={...z,robust_bound:bound};
           }
         }
       }
     }
   }
   const finish=z=>{
     if(z.tile===1)return z;
     const a=M.mass(z.tile,z.cut,z.schedule)**BigInt(n/z.tile);
     must(a<=1n<<BigInt(z.massUpper),"selected exact cap");
     return {...z,exact_log2:log2(a)};
   };
   for(const a of cases){
     for(const k of ["pure_signed_tiled","mixed_tiled","full_mixed","free_capped"])a[k]=finish(a[k]);
     for(const f of a.robust){f.best=finish(f.best);if(f.best.tile===1)f.best={...f.best,robust_bound:f.C};}
   }
   rows.push({g,n,w,R,bitonic:r.bitonic,odd_even:r.odd_even,candidates,cases});
 }
 return {status:"EQUAL_BUDGET_PARETO_PASS",rows,scope:"Exact conservative integer mass cap with size-only schedules and cutoffs; winners checked by exact BigInt products. Cut model uses explicitly modular topology, worst-case all C interior, dirty tile count <=min(C,L), fixed external inputs; no measured runtime or actual manuscript cut distribution."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={preflight};
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder:B,TABLE:T}=require("./phase_builder.js"),{make}=require("./preflight.js"),N=require("./telescoping_normalizer.js").makeStudy(B,make),core=require("./mixed_level_core.js").makeStudy(B,make),route=require("./ram_sort_fragment.js").makeStudy(B,make).routeInto,F=require("./full_signed_ram.js").makeStudy(B,T,make,route,N),G=require("./grouped_sorter.js").makeStudy(B,T,make,N,route,F),M=require("./mixed_level_tag.js").makeStudy(B,T,make,core,G,N);
 console.log(JSON.stringify(preflight(M,G,JSON.parse(fs.readFileSync(__dirname+"/MOTIF_BUDGET_RECEIPT.json","utf8"))),null,2));
}
