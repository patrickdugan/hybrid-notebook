"use strict";
// Additional physical source controls and larger fixed cutoff sweep.
function preflight(B,make,D,C,I,ledger,prior){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const bits=(x,w)=>Array.from({length:w},(_,i)=>(x>>>i)&1);
 let seed=0xc712593a;
 function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>7;}
 function perm(n){const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=rng()%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
 const physical=[];
 for(const mode of ["xor","mux"])for(const n of [8,16,32,64]){
   const K=Math.log2(n),W=K+3,a=I.rawLiteral(n,W,K,mode,"inverse"),b=I.literal(n,W,K,n,mode,"inverse","canonical");
   let honest=0,alt=0,mut=0,random=0;
   for(let i=0;i<24;i++){
     const p=perm(n),c=make(p),x=p.flatMap(v=>[...bits(v,K),...bits(rng(),3)]),v=I.switches(c);
     const check=(z,expect)=>{const x1=a.b.evaluate(x,z,a.graph),x2=b.b.evaluate(x,z,b.graph);must(x1===x2&&(expect===null||x2===expect),"raw/pruned contraction "+n+":"+mode);};
     check(v,1);honest++;
     check(I.switches(I.alt(p,c)),0);alt++;
     const m=v.slice();m[rng()%m.length]^=1;check(m,0);mut++;
     check(v.map(()=>rng()&1),null);random++;
   }
   physical.push({n,W,mode,honest,alternative_rejected:alt,single_switch_rejected:mut,random_raw_pruned_agreement:random,raw:a.graph.g.length,pruned:b.graph.g.length});
 }
 const x=ledger.matched_g7_model.at(-1),larger=[];
 for(const cut of [128,256])for(const upper of ["dyadic","canonical"]){
   const z=I.model(x.n,x.W,x.K,cut,"xor","inverse",upper);
   const composite=z.total+x.parent_common_model,previous=prior.matched_g7.at(-1)[upper+"_best"].composite;
   must(composite>previous,"larger cutoff outcome");
   larger.push({cut,upper,composite,exponent:z.normalization_exponent,subtree:z.subtree_direct_gates,previous_best:previous});
 }
 return {status:"MASKED_INVERSE_SCALE_PASS",physical,larger,scope:"Physical graphs through n=64 on fixed source assignments, not exhaustive. Larger cutoff counts composed from exact payload-linear models."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={preflight};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder:B,routeCost:C}=require("./trivalent_preflight.js"),{make}=require("./preflight.js"),D=require("./dyadic_cycle_interpolation.js").makeStudy(B),I=require("./masked_inverse_normalizer.js").makeStudy(B,make,D,C),read=n=>JSON.parse(fs.readFileSync(__dirname+"/"+n,"utf8"));
 console.log(JSON.stringify(preflight(B,make,D,C,I,read("TRIVALENT_RECEIPT.json"),read("MASKED_INVERSE_RECEIPT.json")),null,2));
}
