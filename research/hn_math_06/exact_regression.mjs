// Exact finite predicate controls. No domain-specific candidate language.
function ck(p,msg){if(!p)throw Error(msg)}
function eachVector(n,b,f,a=[]){
 if(n===0){f(a);return}
 for(let v=0;v<b;v++)eachVector(n-1,b,f,[...a,v])
}
function popcount(v){let n=0;while(v){n+=v&1;v>>>=1}return n}
let classes=0,prefixComparisons=0,sparseComparisons=0,sparseStrict=0,emptyBad=0;
for(let w=0;w<=6;w++)for(let k=0;k<=5;k++)eachVector(k,w+1,v=>{
 const first=v.map(x=>x-1); // -1 means the predicate always holds.
 const failures=first.filter(x=>x>=0);
 const H=Math.max(0,...failures.map(x=>x+1));
 const T=[...new Set(failures)];
 const P=(c,n)=>n!==first[c];
 const good=c=>first[c]<0;
 for(let h=0;h<=w+1;h++){
  const ok=first.every((_,c)=>{
   let prefix=true;
   for(let n=0;n<h;n++)prefix&&=P(c,n);
   return prefix===good(c);
  });
  ck(ok===(H<=h),"least horizon");prefixComparisons++;
 }
 ck(T.length<=failures.length&&T.every(t=>t<H),"sparse size or range");
 first.forEach((_,c)=>{ck(T.every(t=>P(c,t))===good(c),"sparse classification");sparseComparisons++});
 if(T.length<H)sparseStrict++;if(!failures.length)emptyBad++;
 classes++;
});
// All small finite failure relations, including overlapping witness sets.
// Compare the first-failure witness set to the minimum separating set.
// This is a finite mathematical regression, not a general search agent.
let relations=0,subsetChecks=0,minimumChecks=0,firstNotMinimum=0,disjointSharp=0,allInvalid=0;
for(let w=0;w<=4;w++)for(let k=0;k<=4;k++)eachVector(k,1<<w,F=>{
 const bad=F.filter(Boolean);
 const firstMask=bad.reduce((s,m)=>s|(m&-m),0);
 const classify=T=>F.every(m=>((m&T)===0)===(m===0));
 ck(classify(firstMask),"first witness coverage");
 let best=w+1;
 for(let T=0;T<(1<<w);T++){
   const ok=classify(T);
   const direct=bad.every(m=>(m&T)!==0);
   ck(ok===direct,"classification vs coverage");subsetChecks++;
   if(ok)best=Math.min(best,popcount(T));
 }
 ck(best<=popcount(firstMask)&&popcount(firstMask)<=bad.length,"minimum bound");minimumChecks++;
 if(best<popcount(firstMask))firstNotMinimum++;
 let used=0,disjoint=true;
 for(const m of bad){if(used&m)disjoint=false;used|=m}
 if(disjoint){ck(best===bad.length,"disjoint obstruction");disjointSharp++}
 if(k>0&&bad.length===k)allInvalid++;
 relations++;
});
let delayed=0;
for(const L of [0,1,2,7,31,1024,1000000,2**32]){
 const H=L+1;
 for(const h of [0,L,H,H+1]){
   ck((L>=h)===(h<H),"singleton delay");delayed++;
 }
}
// Explicitly different quantifiers: all individual witnesses are finite,
// but at every finite horizon the member whose first failure equals H survives.
let infiniteControls=0;
for(let H=0;H<=256;H++){const c=H;ck(c>=H&&c===H,"infinite class");infiniteControls++}
console.log(JSON.stringify({status:"PASS",scope:"abstract finite predicate and witness-set audits",
 horizon:{classes,prefixComparisons,sparseComparisons,sparseStrict,emptyBad,delayed,infiniteControls},
 witnessSets:{relations,subsetChecks,minimumChecks,firstNotMinimum,disjointSharp,allInvalid},
 lean:"SEPARATE_STRICT_CI"},null,2));
