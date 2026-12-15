// Finite Boolean relations only. Check bounded coverage and classification
// independently, including insufficient-bound controls.
const check=(p,m)=>{if(!p)throw Error(m)};
function each(n,k,f,a=[]){if(!n){f(a);return}for(let i=0;i<k;i++)each(n-1,k,f,[...a,i])}
let families=0,boundedCases=0,coveredCases=0,uncoveredCases=0,classification=0,
 witnesses=0,horizonChecks=0,sparseChecks=0,uncoveredFalseAccepts=0,strictSparse=0;
for(let width=0;width<=4;width++)for(let size=0;size<=4;size++)each(size,1<<width,F=>{
 const p=(c,n)=>n>=width||((F[c]>>>n)&1)===0;
 const universal=c=>F[c]===0;
 families++;
 for(let B=0;B<=width;B++){
   boundedCases++;
   const first=F.map((_,c)=>{for(let i=0;i<B;i++)if(!p(c,i))return i+1;return 0});
   const mask=(1<<B)-1;
   const covered=F.every(f=>f===0||(f&mask)!==0);
   // Compare with an independently evaluated finite representation of
   // the full coverage premise (the tail is identically true).
   const direct=F.every((_,c)=>Array.from({length:width},(_,n)=>n)
      .every(n=>p(c,n)||Array.from({length:B},(_,i)=>i).some(k=>!p(c,k))));
   check(covered===direct,"coverage predicate");
   const H=Math.max(0,...first);
   const T=[...new Set(first.filter(Boolean).map(n=>n-1))];
   check(H<=B&&T.length<=first.filter(Boolean).length&&T.every(n=>n<H),"bounded size");
   if(covered){coveredCases++;if(T.length<H)strictSparse++}else uncoveredCases++;
   for(let c=0;c<size;c++){
     if(first[c]){
       const k=first[c]-1;
       check(k<B&&!p(c,k)&&Array.from({length:k},(_,i)=>i).every(n=>p(c,n)),"first witness");witnesses++;
     }
     if(covered){
       check((first[c]===0)===universal(c),"classification");classification++;
       check(T.every(n=>p(c,n))===universal(c),"sparse classification");sparseChecks++;
     }else if(first[c]===0&&!universal(c))uncoveredFalseAccepts++;
   }
   if(covered)for(let h=0;h<=width+1;h++){
     const ok=F.every((_,c)=>Array.from({length:h},(_,n)=>n).every(n=>p(c,n))===universal(c));
     check(ok===(H<=h),"least complete horizon");horizonChecks++;
   }
 }
});
// Separate fixture shared with Lean's executable evaluation.
const fixture=(c,n)=>c===0?n!==2:c===2?n!==5:true;
const ff=[0,1,2].map(c=>{for(let n=0;n<8;n++)if(!fixture(c,n))return n+1;return 0});
check(Math.max(...ff)===6&&ff.filter(x=>x===0).length===1&&new Set(ff.filter(Boolean)).size===2,"fixture");
console.log(JSON.stringify({status:"PASS",scope:"abstract finite Boolean predicates with true tail",families,boundedCases,coveredCases,uncoveredCases,classification,witnesses,horizonChecks,sparseChecks,uncoveredFalseAccepts,strictSparse,fixture:{horizon:6,accepted:1,sparse:2},lean:"SEPARATE_STRICT_CI"},null,2));
