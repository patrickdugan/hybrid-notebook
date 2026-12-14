"use strict";
// Uniform matching theorem and address-only reproduction of the pinned G7 loop.
function study(make,makeStudy,Builder,prior){
 const check=(x,m)=>{if(!x)throw Error(m);};
 const count=makeStudy(Builder,make).count;
 function oddDF(h){let z=1n;for(let i=1;i<=h;i++)z*=BigInt(2*i-1);return z;}
 function expected(h,B){let z=oddDF(B);for(let j=B;j<h;j++)z*=BigInt(2*j);return z;}
 function matchings(h){
   const n=2*h,M=Array(n).fill(-1),hist=Array(h).fill(0),P=Array(h);let total=0;
   function visit(){
     for(let i=0;i<h;i++)P[i]=i;
     function root(x){while(P[x]!==x)x=P[x];return x;}
     for(let i=0;i<n;i++){let a=root(i>>1),b=root(M[i]>>1);if(a!==b){if(a>b)[a,b]=[b,a];P[b]=a;}}
     let m=0;for(let i=0;i<h;i++)m=Math.max(m,root(i));hist[m]++;total++;
   }
   function rec(){let i=M.indexOf(-1);if(i<0){visit();return;}for(let j=i+1;j<n;j++)if(M[j]<0){M[i]=j;M[j]=i;rec();M[i]=M[j]=-1;}}
   rec();let sum=0;for(let B=1;B<=h;B++){sum+=hist[B-1];check(BigInt(sum)===expected(h,B),"matching count");}
   check(BigInt(total)===oddDF(h),"matching total");return {h,total,max_minimum_histogram:hist};
 }
 function topProbability(h,B){let p=1;for(let j=B;j<h;j++)p*=2*j/(2*j+1);return p;}
 function profile(p,c,d=0,rows=[]){
   if(p.length===2)return rows;
   const h=p.length/2,top=[],bot=[],roots=new Set(c.labels.map(x=>x[0]));
   const m=Math.max(...roots);
   if(!rows[d])rows[d]={node_size:p.length,nodes:0,cycles:0,max_root:0,zero_root_nodes:0,roots_above:[0,0,0,0,0,0,0]};
   const a=rows[d];a.nodes++;a.cycles+=roots.size;a.max_root=Math.max(a.max_root,m);if(m===0)a.zero_root_nodes++;
   for(let k=0;k<a.roots_above.length;k++)for(const r of roots)if(r>=2**k)a.roots_above[k]++;
   for(let i=0;i<h;i++){top[i]=p[2*i+c.a[i]]>>1;bot[i]=p[2*i+1-c.a[i]]>>1;}
   profile(top,c.top,d+1,rows);profile(bot,c.bot,d+1,rows);return rows;
 }
 // The parent G7 workload has five seven-access instructions and a
 // four-fetch JUMP. The dynamic STORE address is 100+iteration.
 // Reproduce only (address,timestamp) keys from the published program
 // and its G1 fetch/read/write order; this is not a full G1 VM replay.
 function g7Addresses(n){
   const a=[];for(let j=0;a.length<n;j++){
     a.push(0,1,2,3,32,33,32,4,5,6,7,32,35,34,8,9,10,11,36,34,100+j,12,13,14,15,36,33,36,16,17,18,19,37,100,35,20,21,22,23);
   }return a.slice(0,n);
 }
 function sortingPermutation(a){const p=Array(a.length);Array.from({length:a.length},(_,i)=>i).sort((i,j)=>a[i]-a[j]||i-j).forEach((x,j)=>p[x]=j);return p;}
 const exhaustive=[];for(let h=1;h<=7;h++)exhaustive.push(matchings(h));
 const total=exhaustive.reduce((s,x)=>s+x.total,0),prob=[];
 for(const n of [16,64,256,1024,4096,16384,65536])prob.push({n,h:n/2,top_coverage_B1:topProbability(n/2,1),top_coverage_B2:topProbability(n/2,2),top_coverage_B16:topProbability(n/2,Math.min(16,n/2))});
 const traces=[];
 for(const x of prior.matched_g7_model){
   const {n,W,K}=x,p=sortingPermutation(g7Addresses(n)),c=make(p),levels=profile(p,c);
   const root=Math.max(...levels.map(l=>l.max_root)),cap=Math.ceil(Math.log2(root+1)),full=Math.log2(n)-1;
   const constrained=count(n,W,K,cap,"xor");
   traces.push({n,minimum_uniform_root_bits_for_this_permutation:cap,full_root_bits:full,top_max_root:levels[0].max_root,cap1_covered:cap<=1,conditional_composite:constrained.total+x.parent_common_model,levels});
 }
 return {status:"COVERAGE_AUDIT_PASS",perfect_matchings_exhausted:total,matching_cases:exhaustive,uniform_top_level_probabilities:prob,g7_address_key_profiles:traces,scope:"Matching theorem checked exhaustively h<=7. G7 address-only reconstruction from source, not independent full RAM replay. Root budget selected from observed permutation is diagnostic and cannot be used to assume coverage of other witnesses."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={study};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){
 const fs=require("fs"),{make}=require("./preflight.js"),{Builder}=require("./trivalent_preflight.js"),{makeStudy}=require("./signed_root_projection.js");
 console.log(JSON.stringify(study(make,makeStudy,Builder,JSON.parse(fs.readFileSync(__dirname+"/TRIVALENT_RECEIPT.json","utf8"))),null,2));
}
