"use strict";
// Independent word-level scaling audit of the actual fixed schedules.
// This is not a large physical trivalent graph or a timing benchmark.
function must(x,m){if(!x)throw Error(m);}
function same(a,b){return a.length===b.length&&a.every((x,i)=>x===b[i]);}
function schedule(h,net){
 const a=[];if(net==="bitonic"){for(let k=2;k<=h;k*=2)for(let j=k/2;j>=1;j/=2)for(let i=0;i<h;i++){const l=i^j;if(l>i)a.push([i,l,(i&k)===0]);}}
 else {function merge(lo,n,r){const t=2*r;if(t<n){merge(lo,n,t);merge(lo+r,n,t);for(let i=lo+r;i+r<lo+n;i+=t)a.push([i,i+r,true]);}else a.push([lo,lo+r,true]);}
 function sort(lo,n){if(n>1){sort(lo,n/2);sort(lo+n/2,n/2);merge(lo,n,1);}}sort(0,h);}
 return a;
}
function apply(rows,sch){
 const out=rows.map(x=>x.slice()),c=new Uint8Array(sch.length);
 for(let i=0;i<sch.length;i++){const [a,b,asc]=sch[i];if(asc?out[a][0]>out[b][0]:out[a][0]<out[b][0]){c[i]=1;[out[a],out[b]]=[out[b],out[a]];}}
 return {out,c};
}
function undo(rows,sch,c){
 const a=rows.map(x=>x.slice());for(let i=sch.length-1;i>=0;i--)if(c[i]){const [p,q]=sch[i];[a[p],a[q]]=[a[q],a[p]];}return a;
}
function batch(T,U,S,sch){
 const h=T.length,a=apply(T.map((t,i)=>[t,U[i],S[t]]),sch).out;
 must(a.every((v,i)=>v[0]===i),"initial scatter");
 let next=a.map(x=>x[1]),min=Array.from({length:h},(_,i)=>i),s=a.map(x=>x[2]);
 let rounds=0;
 for(let w=1;w<h;w*=2){
   const {out,c}=apply(next.map((v,i)=>[v,min[i]]),sch);must(out.every((v,i)=>v[0]===i),"round scatter");
   const z=undo(out.map((v,i)=>[next[i],Math.min(v[1],min[i])]),sch,c);
   next=z.map(x=>x[0]);min=z.map(x=>x[1]);rounds++;
 }
 return {min,ok:s.every((x,i)=>x===0||min[i]!==i),rounds};
}
function oracle(next){
 const h=next.length,seen=new Uint8Array(h),min=Array(h),rank=Array(h);let j=0;
 for(let i=0;i<h;i++)if(!seen[i]){let p=i;do{seen[p]=1;min[p]=i;rank[p]=j++;p=next[p];}while(p!==i);}
 return {min,rank};
}
function scan(rows){
 let root=-1,end=true;
 for(let i=0;i<rows.length;i++){
   const [r,t,u,s]=rows[i];if(r!==i)return false;
   if(end){if(t<=root||s!==0)return false;root=t;if(i===0&&root!==0)return false;}
   if(t<root)return false;end=u===root;
   if(!end&&(i+1===rows.length||u!==rows[i+1][1]))return false;
 }return end;
}
let seed=0xa2b3c411;
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;}
function shuffle(n){const a=Array.from({length:n},(_,i)=>i);for(let j=n-1;j>0;j--){const k=rng()%(j+1);[a[j],a[k]]=[a[k],a[j]];}return a;}
function cases(h){
 const a=Array.from({length:h},(_,i)=>i),p=shuffle(h),long=Array(h);
 for(let i=0;i<h;i++)long[p[i]]=p[(i+1)%h];
 return [
 {name:"identity",next:a},
 {name:"ascending_cycle",next:a.map(i=>(i+1)%h)},
 {name:"descending_cycle",next:a.map(i=>(i+h-1)%h)},
 {name:"pair_transpositions",next:a.map(i=>i^1)},
 {name:"shuffled_single_cycle",next:long},
 {name:"uniform_permutation",next:shuffle(h)}
 ];
}
function preflight(){
 const rows=[];let total=0,neg=0,comparisons=0;
 for(let k=2;k<=13;k++){
   const h=2**k;for(const net of ["bitonic","odd_even"]){
     const sch=schedule(h,net);let passed=0,negative=0;
     for(const {name,next} of cases(h)){
       const T=shuffle(h),U=T.map(p=>next[p]),o=oracle(next),S=o.min.map((m,i)=>i===m?0:rng()&1);
       const v=batch(T,U,S,sch);must(v.ok&&same(v.min,o.min),"batch minima "+h+" "+name);
       const rs=T.map((p,q)=>[o.rank[p],p,U[q],S[p]]);
       must(scan(apply(rs,sch).out),"list honest "+h+" "+name);
       const bad=S.slice();bad[0]=1;must(!batch(T,U,bad,sch).ok,"bad root");
       must(!scan(apply(T.map((p,q)=>[o.rank[p],p,U[q],bad[p]]),sch).out),"list bad root");
       const badRank=rs.map(x=>x.slice());badRank[0][0]=badRank[1][0];must(!scan(apply(badRank,sch).out),"duplicate rank");
       passed++;negative+=3;comparisons+=sch.length*(2*(1+v.rounds)+3);
     }
     rows.push({h,net,comparators_per_sort:sch.length,rounds:k,cases:passed,negative_controls:negative});
     total+=passed;neg+=negative;
   }
 }
 return {status:"BATCH_CYCLE_SCALE_PASS",cases:total,negative_controls:neg,comparison_executions:comparisons,rows,
   scope:"Word-level exact fixed sorting schedules and inverse control replay; no runtime claims. Includes six permutation families per size and independent cycle traversal."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={preflight};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(preflight(),null,2));
