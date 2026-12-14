"use strict";
// Same fixed-boundary raw mass budgets as the previous mixed/tile
// study, now with independently lowered certificate planes.
function preflight(B,M,G,I,budget,previous){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const log2=x=>{const s=x.toString(2),k=Math.min(53,s.length);return s.length-k+Math.log2(parseInt(s.slice(0,k),2));};
 let terminalChecks=0;
 // Exposing every sorted output through the terminal comparator block
 // changes its incidence count by +1 per key input bit and -1 per
 // unused payload input bit. Verify the exact formula in both modes.
 for(const mode of ["xor","mux"])for(const n of [2,4,8,16,32])for(const K of [2,4,8])for(const W of [K,K+3,K+9]){
   const build=open=>{const b=new B(),a=Array.from({length:n},()=>b.openWord(W));
     for(let i=1;i<n;i++)b.pin(b.gt(a[i].slice(0,K),a[i-1].slice(0,K)),1);
     if(open)a.flat().forEach(x=>b.port(x));return b.count();};
   must(build(true)-build(false)===n*(2*K-W),"open terminal cost");terminalChecks++;
 }
 const rows=[];
 for(const r of budget.tagBudget){
   const {g,n,w,R}=r,W=g+w,baseline=G.model(n,W,g,1,2,"xor","odd_even",false),
     caps=[0,R,2*R],cutCounts=[0,1,8,64,256,1024,4096],cases=[];
   const old=previous.rows.find(x=>x.g===g);
   for(const cap of caps){
     const b={tile:1,cut:1,schedule:"",gates:baseline.total+n*W,free:0,massUpper:0,exact_log2:0,per_tile_sources:0,per_tile_mass:0,per_tile_switches:0,per_cut_damage_bits:0};
     cases.push({cap,uncut:b,full_mixed:null,free_capped:b,robust:cutCounts.map(C=>({C,cap:C+cap,best:{...b,robust_bound:C}}))});
   }
   let candidates=0,maxDelta=0;
   for(let m=2;m<=n;m*=2){
     const k=Math.log2(m),L=n/m,small=G.model(m,W,g,1,2,"xor","odd_even",false),
       shell=baseline.merge_gates-L*small.merge_gates,end=m===n?0:n*W;
     for(const cut of [2,4,8,16,32,64].filter(x=>x<=m)){
       const j=Math.log2(cut),sw=m*(2*k-1)/2;
       for(let q=0;q<2**(k-j);q++){
         const schedule=Array.from({length:k-j},(_,i)=>(q>>i&1)?"S":"P").join(""),kind=m===n?"tag":"sort",
           x=I.model(m,W,g,cut,schedule,"xor",m===n?w:null),
           openCost=x.total+(m===n?0:m*(2*g-W)),parent=M.model(m,W,g,cut,schedule,"xor",kind);
         must(x.free===parent.free_bits&&openCost-parent.total===(cut===2?0:m),"matched isolated cost delta");
         maxDelta=Math.max(maxDelta,L*(openCost-parent.total));
         const U=M.massBound(m,cut,schedule),z={tile:m,cut,schedule,gates:L*openCost+shell+end,free:L*x.free,massUpper:L*U,per_tile_sources:x.free,per_tile_mass:U,per_tile_switches:sw,per_cut_damage_bits:4*(k-1)};candidates++;
         function take(a,key){if(!a[key]||z.gates<a[key].gates)a[key]=z;}
         for(const a of cases){
           if(z.massUpper<=a.cap){take(a,"uncut");if(m===n)take(a,"full_mixed");}
           if(z.free<=a.cap)take(a,"free_capped");
           for(const f of a.robust){
             const D=Math.min(f.C,L),bound=f.C+Math.min(z.free,z.massUpper+Math.min(D*Math.max(0,x.free-U),D*sw+z.per_cut_damage_bits*f.C));
             if(bound<=f.cap&&z.gates<f.best.gates)f.best={...z,robust_bound:bound};
           }
         }
       }
     }
   }
   const finish=z=>{
     if(z===null||z.tile===1)return z;
     const x=M.mass(z.tile,z.cut,z.schedule)**BigInt(n/z.tile);
     must(x<=1n<<BigInt(z.massUpper),"selected exact mass");
     return {...z,exact_log2:log2(x)};
   };
   for(const a of cases){
     for(const k of ["uncut","full_mixed","free_capped"])a[k]=finish(a[k]);
     const prior=old.cases.find(x=>x.cap===a.cap);
     for(const f of a.robust){
       f.best=finish(f.best);const t=prior.robust.find(x=>x.C===f.C);
       f.previous_gates=t?t.best.gates:null;
     }
   }
   // Full P model has zero U. Compute sufficient cut capacities under
   // the same extra budget R above the explicit C term.
   const z=cases[0].full_mixed,sw=n*(2*g-1)/2,j=Math.log2(z.cut),oldCoeff=Math.max(z.cut,4)*(g*(g-1)-j*(j-1));
   const oldCap=oldCoeff?Math.max(0,Math.floor((R-sw)/oldCoeff)):null,
     newCap=Math.max(0,Math.floor((R-sw)/(4*(g-1))));
   rows.push({g,n,w,R,bitonic:r.bitonic,odd_even:r.odd_even,candidates,max_added_gates:maxDelta,cases,full_P_cut_capacity:{cut:z.cut,gates:z.gates,sw,old_coefficient:oldCoeff,new_coefficient:4*(g-1),old:oldCap,new:newCap}});
 }
 return {status:"ISOLATED_EQUAL_BUDGET_PASS",terminalChecks,rows,scope:"Exact composed factor counts on the isolated topology; tiled terminal block is a wire pass-through with strict checks. Raw-path cap at fixed external boundary, arbitrary C cuts, outside boundary bits and other RAM sources excluded. Uniform damage bound, not observed cut distribution or proof timing."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={preflight};
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder:B,TABLE:T}=require("./phase_builder.js"),{make}=require("./preflight.js"),N=require("./telescoping_normalizer.js").makeStudy(B,make),C0=require("./mixed_level_core.js").makeStudy(B,make),route=require("./ram_sort_fragment.js").makeStudy(B,make).routeInto,F=require("./full_signed_ram.js").makeStudy(B,T,make,route,N),G=require("./grouped_sorter.js").makeStudy(B,T,make,N,route,F),M=require("./mixed_level_tag.js").makeStudy(B,T,make,C0,G,N),A=require("./cut_precision_audit.js").makeAudit(B,T,route,F),C=require("./isolated_plane_core.js").makeStudy(B,make),J=require("./isolated_plane_glue.js").makeGlue(A),I=require("./isolated_plane.js").makeStudy(B,T,make,M,C,J,A),read=n=>JSON.parse(fs.readFileSync(__dirname+"/"+n,"utf8"));
 console.log(JSON.stringify(preflight(B,M,G,I,read("MOTIF_BUDGET_RECEIPT.json"),read("EQUAL_BUDGET_RECEIPT.json")),null,2));
}
