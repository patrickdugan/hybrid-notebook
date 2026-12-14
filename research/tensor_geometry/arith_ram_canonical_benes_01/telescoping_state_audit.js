"use strict";
// Sharp state bound for exact per-cycle canonical projection, plus
// independent arithmetic and physical tests of the telescoping compiler.
function preflight(Builder,make,study,receipt,previous){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const bits=(x,w)=>Array.from({length:w},(_,i)=>Math.floor(x/2**i)%2);
 const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;};
 function primitive(a){let g=0n;for(const x of a)g=gcd(g,x);return g?a.map(x=>x/g):a;}
 function rank(A){
   A=A.map(r=>r.map(BigInt));let r=0;
   for(let j=0;j<A[0].length&&r<A.length;j++){
     let i=r;while(i<A.length&&A[i][j]===0n)i++;if(i===A.length)continue;
     [A[r],A[i]]=[A[i],A[r]];A[r]=primitive(A[r]);const p=A[r][j];
     for(let i=r+1;i<A.length;i++)if(A[i][j]){const q=A[i][j];A[i]=primitive(A[i].map((x,k)=>p*x-q*A[r][k]));}
     r++;
   }return r;
 }
 function flatten(h,gamma){
   const a=[null],b=[null];for(let i=0;i<h;i++)for(const s of [0,1])(i%2?b:a).push([i,s]);
   return a.map(x=>b.map(y=>{if(x===null&&y===null)return gamma;const q=x===null?y:y===null?x:x[0]<y[0]?x:y;return q[1]===0?1:0;}));
 }
 function local(C,h){
   let z=0,a=0;
   for(let r=0;r<h;r++)if(C.every(([p,s])=>r<p||r===p&&s===r%2)){z+=r%2?-1:1;a++;}
   return {z,a};
 }
 const ranks=[];for(const h of [2,4,8,16,32,64,128])for(const gamma of [-3,0,1,7]){
   const q=rank(flatten(h,gamma));must(q===h,"sharp flattening");ranks.push({h,empty_value:gamma,rank:q});
 }
 let ternary=0;const subset=[];
 for(const h of [2,4,8,10]){
   let tested=0,max=0;
   for(let m=1;m<3**h;m++){
     let z=m;const C=[];for(let p=0;p<h;p++){const t=z%3;z=Math.floor(z/3);if(t)C.push([p,t-1]);}
     const q=local(C,h),[root,s]=C[0];must(q.z===(s===0?1:0)&&q.a===root+(s===root%2?1:0),"ternary projection");tested++;max=Math.max(max,q.a);
   }ternary+=tested;subset.push({h,nonempty_ternary_inputs:tested,max_component_absolute_terms:max});
 }
 const phaseTruth=[];
 for(const [name,arity] of [["PHASE2",2],["PHASE3",3]]){
   const b=new Builder(),x=b.openWord(arity);b.emit(name,x);const g=b.graph();let cases=0;
   for(let i=0;i<2**arity;i++){must(b.evaluate(bits(i,arity),[],g)===(i===2**arity-1?-1:1),"phase primitive");cases++;}
   phaseTruth.push({name,cases});
 }
 {
   const b=new Builder(),x=b.open(),y=b.open(),z=b.op("OR_NOT_B",x,y);b.port(z);const g=b.graph();
   // Fix each output bit with an additional pin; exact contraction
   // accepts precisely the truth table, including the two invalid inputs.
   let cases=0;
   for(const v of [0,1]){const c=new Builder(),a=c.open(),b=c.open(),o=c.op("OR_NOT_B",a,b);c.pin(o,v);const g=c.graph();
     for(let m=0;m<4;m++){const q=bits(m,2);must(c.evaluate(q,[],g)===(v===(q[0]|(1-q[1]))?1:0),"OR_NOT_B");cases++;}}
   phaseTruth.push({name:"OR_NOT_B",cases});
 }
 let seed=0x5c9bd361;
 function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>8;}
 function perm(n){const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=rng()%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
 const physical=[];
 for(const mode of ["mux","xor"])for(const n of [16,32,64])for(const cut of [2,8,16]){
   const K=Math.log2(n),W=K+3,a=study.literal(n,W,K,cut,mode,"tel");let count=0,positive=0,negative=0,zero=0;
   for(let t=0;t<16;t++){
     const p=t===0?Array.from({length:n},(_,i)=>i):perm(n),c=make(p);
     const x=p.flatMap(v=>[...bits(v,K),...bits(rng(),3)]);
     const choices=[
       ()=>[0,0],
       m=>[rng()%(m+(m%2?0:1)),0], // valid canonical label
       (m,h)=>[rng()%h,0]           // arbitrary, including invalid
     ];
     for(const f of choices){const z=study.witness(p,c,cut,"tel",f);
       must(z.v.length===a.b.frees.length,"witness width");
       const v=a.b.evaluate(x,z.v,a.graph);must(v===z.weight,"physical weighted "+n+":"+cut);
       count++;if(v===1)positive++;if(v===-1)negative++;if(v===0)zero++;}
   }
   physical.push({n,W,cut,mode,cases:count,positive,negative,zero,gates:a.graph.g.length,free_bits:a.b.frees.length});
 }
 must(physical.reduce((s,x)=>s+x.negative,0)>0,"negative terms exercised");
 const row=receipt.matched_g7.at(-1),prev=previous.matched_g7.find(x=>x.n===row.n);
 must(prev&&prev.dyadic_best.composite===row.prior_inverse_dyadic,"pinned prior baseline");
 const h=Math.log2(row.n),cut=Math.log2(prev.dyadic_best.cut);
 // The previous dyadic compiler's report bounds the scaled absolute
 // sum at each node by 2^(2h + h log2 h), where h is local pair count.
 // Add exponents only over dyadic upper nodes.
 let bound=0;for(let l=cut+1;l<=h;l++)bound+=row.n+row.n/2*(l-1);
 // Exact maximum for prior dyadic upper nodes: the identity realizes
 // h singleton cycles, every outer mask leaves child identities, and
 // all absolute interpolation terms are nonnegative.
 function log2(x){const s=x.toString(2),k=Math.min(53,s.length);return s.length-k+Math.log2(parseInt(s.slice(0,k),2));}
 const dyadicNodes=[];let exactDyadic=0,dyadicB=0;
 for(let l=cut+1;l<=h;l++){
   const pairs=2**(l-1),nodes=row.n/2**l;
   let central=1n;for(let q=1;q<=pairs;q++)central=central*BigInt(pairs+q)/BigInt(q);
   const common=central/2n;let bin=1n,sum=0n,signed=0n;
   for(let q=1;q<=pairs;q++){
     bin=bin*BigInt(pairs-q+1)/BigInt(q);
     const den=BigInt(2*q-1),num=common*bin;
     must(num%den===0n,"dyadic numerator");
     const term=num/den*BigInt(q)**BigInt(pairs);
     sum+=term;signed+=q%2?term:-term;
   }
   must(signed===1n<<BigInt(pairs-1),"exact dyadic singleton moment");
   const nodeLog=log2(sum)-pairs+1;
   exactDyadic+=nodes*nodeLog;dyadicB+=nodes*(2*pairs-1);
   dyadicNodes.push({pairs,nodes,numerator_bit_length:sum.toString(2).length,normalized_max_log2:nodeLog});
 }
 must(dyadicB===prev.dyadic_best.normalization_exponent&&exactDyadic<=bound,"dyadic mass ledger");
 const mass={n:row.n,previous_inverse_dyadic_cutoff:2**cut,previous_dyadic_scaled_mass_log2_upper:bound,
  previous_dyadic_exact_max_log2:exactDyadic,previous_dyadic_normalization_exponent:dyadicB,dyadicNodes,
  new_cutoff:row.best.cut,exact_max_log2:row.best.absolute_mass_log2,unscaled:true};
 return {status:"TELESCOPING_SHARP_STATE_PASS",ranks,ternary_inputs:ternary,subset,primitive_truth:phaseTruth,physical,mass,
  scope:"Rank obstruction is for an independent constant-label product factor that projects each individual orientation to the minimum-straight coloring. It does not lower-bound arbitrary cycle normalization or general circuits. Larger physical tests use fixed source assignments, not exhaustive contractions."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={preflight};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder}=require("./phase_builder.js"),{make}=require("./preflight.js"),study=require("./telescoping_normalizer.js").makeStudy(Builder,make),read=n=>JSON.parse(fs.readFileSync(__dirname+"/"+n,"utf8"));
 console.log(JSON.stringify(preflight(Builder,make,study,read("TELESCOPING_RECEIPT.json"),read("MASKED_INVERSE_RECEIPT.json")),null,2));
}
