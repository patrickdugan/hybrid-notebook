"use strict";
// CBS-14: recursive Bell recurrence with optional independent generation during pending acceptance reports.
function main(core,prior){
 const {ok,R,add,mul,div,cmp,fmt,parse}=core,Z=R(0),O=R(1);
 const {dist,channel,convolve,recurrence}=prior;
 function binom(a,d,k){
   const w=Array(k+1).fill(0n),total=d**k;
   for(let code=0;code<total;code++){let x=code,c=0;for(let j=0;j<k;j++){c+=Number(x%d<a);x=Math.floor(x/d);}w[c]++;}
   return {d:BigInt(total),out:w.flatMap((x,i)=>x?[[i,x]]:[])};
 }
 function keep(xs){
   const m=new Map();for(let i=0;i<2**xs.length;i++){const a=xs.filter((_,j)=>i&(1<<j));m.set(JSON.stringify(a),a);}return [...m.values()];
 }
 function sort(xs){return xs.slice().sort((a,b)=>a.age-b.age||a.depth-b.depth||(a.rho.join(",")<b.rho.join(",")?-1:a.rho.join(",")>b.rho.join(",")?1:0));}
 function build(S,t=[1,2,3,2,1,2]){
   ok(Number.isInteger(S.life)&&S.life>=2&&S.life<=4&&S.capacity===3&&[0,1].includes(S.delay)&&[0,1].includes(S.report)&&[0,1,2].includes(S.depth),"finite grammar");
   const raw=dist(S.raw),noise=dist(S.noise),floor=parse(S.target),V=[],actions=[],ids=new Map();
   const mk=(age,depth,rho)=>({age,depth,rho:rho.map(fmt)}),decode=x=>x.rho.map(parse),fresh=()=>mk(0,0,raw);
   function tick(x){return x.age+1>=S.life?null:mk(x.age+1,x.depth,channel(decode(x),noise,1));}
   function age(xs){return sort(xs.map(tick).filter(Boolean));}
   const normal=(links)=>({links:links.map(sort),phase:0});
   function insert(s){const k=JSON.stringify(s);if(!ids.has(k)){ids.set(k,V.length);V.push(s);}return ids.get(k);}
   const start=insert(normal([[],[]])),stats={states:0,actions:0,outcomes:0,recurrences:0,unequalAge:0,recursive:0,pending:0,swapAllowed:0,swapRejected:0,peakPairs:0,maxDepth:0,maxProbabilityBits:0,posteriorTypes:0,overlapActions:0,pendingSameLinkActions:0,pendingOtherLinkActions:0,independentReportProducts:0};
   let maxF=Z;const posterior=new Set();
   for(let u=0;u<V.length;u++){
     const s=V[u],row=[];actions.push(row);
     function push(label,res,d,out){
       ok(typeof d==="bigint"&&d>0n&&out.every(x=>typeof x[1]==="bigint"&&x[1]>0n)&&out.reduce((a,x)=>a+x[1],0n)===d,"exact mass");
       const c=res.reduce((a,x,i)=>a+x*t[i],0);ok(Number.isSafeInteger(c)&&c>=1,"fee");
       row.push({label,resources:res,c,d,out});stats.actions++;stats.outcomes+=out.length;
       stats.maxProbabilityBits=Math.max(stats.maxProbabilityBits,d.toString(2).length);
     }
     if(s.report){push("SWAP_REPORT",[1,2,0,0,0,0],1n,[[-1,1n]]);continue;}
     if(s.pending){
       stats.pending++;const {link,success,source,other}=s.pending,prob=parse(success),q=tick(source);
       ok(q,"pending output must survive");
       // The pending source occupies one slot regardless of the hidden bit.
       for(const held of S.overlap?keep(other):[other]){
         const used=1+held.length;
         for(let a=0;a<=(S.overlap&&S.sameLink!==false?1:0);a++)for(let b=0;b<=(S.overlap?2:0);b++){
           if(held.length+b>2||used+a+b>S.capacity)continue;
           const f=binom(...S.p[link],a),g=binom(...S.p[1-link],b),M=new Map(),d=prob[1]*f.d*g.d;
           for(const [pass,w] of [[true,prob[0]],[false,prob[1]-prob[0]]])if(w>0n)
             for(const [j,v] of f.out)for(const [k,z] of g.out){
               const own=[...(pass?[q]:[]),...Array.from({length:j},fresh)],opp=[...age(held),...Array.from({length:k},fresh)];
               ok(own.length+opp.length<=S.capacity&&own.length<=2&&opp.length<=2,"report capacity");
               const id=insert(normal(link===0?[own,opp]:[opp,own]));M.set(id,(M.get(id)||0n)+w*v*z);
             }
           ok([...M.values()].reduce((x,y)=>x+y,0n)===d,"report product");
           stats.independentReportProducts++;stats.peakPairs=Math.max(stats.peakPairs,used+a+b);
           if(a||b)stats.overlapActions++;
           if(a)stats.pendingSameLinkActions++;if(b)stats.pendingOtherLinkActions++;
           push("PURIFY_REPORT"+(a||b?";ATTEMPT"+a+b:"")+(held.length!==other.length?";DISCARD"+(other.length-held.length):""),[1,2*(used+a+b),a+b,0,other.length-held.length,0],d,[...M]);
         }
       }continue;
     }
     const L=s.links,stored=L[0].length+L[1].length;
     for(const x of [...L[0],...L[1]]){posterior.add(x.rho.join(","));stats.maxDepth=Math.max(stats.maxDepth,x.depth);}
     const swapSeen=new Set();
     for(const a of L[0])for(const b of L[1]){
       const k=JSON.stringify([a,b]);if(swapSeen.has(k))continue;swapSeen.add(k);
       const F=channel(convolve(decode(a),decode(b)),noise,S.report)[0];
       if(cmp(F,maxF)>0)maxF=F;
       if(cmp(F,floor)<0){stats.swapRejected++;continue;}
       stats.swapAllowed++;push("SWAP"+k+"@"+fmt(F),[1,4,0,1,stored-2,0],1n,[[S.report?insert({report:1}):-1,1n]]);
     }
     for(const A of keep(L[0]))for(const B of keep(L[1])){
       const n=A.length+B.length;
       for(let a=0;a<=2;a++)for(let b=0;b<=2;b++){
         if(A.length+a>2||B.length+b>2||n+a+b>S.capacity)continue;
         const f=binom(...S.p[0],a),g=binom(...S.p[1],b),M=new Map();
         stats.peakPairs=Math.max(stats.peakPairs,n+a+b);
         for(const [j,w] of f.out)for(const [k,z] of g.out){
           const x=[...age(A),...Array.from({length:j},fresh)],y=[...age(B),...Array.from({length:k},fresh)];
           const id=insert(normal([x,y]));M.set(id,(M.get(id)||0n)+w*z);
         }
         push("KEEP"+JSON.stringify([A,B])+";ATTEMPT"+a+b,[1,2*(n+a+b),a+b,0,stored-n,0],f.d*g.d,[...M]);
       }
     }
     for(let j=0;j<2;j++){
       const xs=L[j];if(xs.length!==2)continue;
       const d=1+Math.max(xs[0].depth,xs[1].depth);
       if(d>S.depth||(!S.unequal&&xs[0].age!==xs[1].age))continue;
       for(const source of [0,1]){
         if(source===1&&JSON.stringify(xs[0])===JSON.stringify(xs[1]))continue;
         if(xs[source].age+1+S.delay>=S.life)continue;
         for(const basis of ["bit","phase"]){
           const p=recurrence(decode(xs[source]),decode(xs[1-source]),basis);if(cmp(p.success,Z)===0)continue;
           const q=mk(xs[source].age+1,d,channel(p.posterior,noise,1)),other=age(L[1-j]);
           const out=[];
           if(S.delay){out.push([insert({pending:{link:j,success:fmt(p.success),source:q,other}}),1n]);}
           else for(const [pass,w] of [[true,p.success[0]],[false,p.success[1]-p.success[0]]])if(w>0n){
             out.push([insert(normal(j===0?[pass?[q]:[],other]:[other,pass?[q]:[]])),w]);
           }
           push("PURIFY"+j+":"+basis+":"+source,[1,2*stored,0,0,0,1],S.delay?1n:p.success[1],out);
           stats.recurrences++;if(xs[0].age!==xs[1].age)stats.unequalAge++;if(d===2)stats.recursive++;
         }
       }
     }
     ok(row.length>0&&V.length<=(S.stateBudget||1000),"graph budget");
   }
   const terminal=V.length;V.push({terminal:true});actions.push([]);
   for(const as of actions)for(const a of as)for(const x of a.out)if(x[0]<0)x[0]=terminal;
   stats.states=V.length;stats.posteriorTypes=posterior.size;stats.maxFidelity=fmt(maxF);
   return {n:V.length,start,V,actions,S,tariff:t,stats};
 }
 function posteriorAudit(){
   let cases=0,accepted=0,maxBits=0,examples=[];
   // Three independent raw pairs have different ages. Independently enumerate
   // their hidden Bell labels and two intermediate memory-error labels.
   const raw=dist([13,1,1,1]),noise=dist([253,1,1,1]);
   const label=(i,j,basis)=>{
     const x=i&1,y=j&1,z=i>>1,w=j>>1;
     if(basis==="bit")return x===y?x+2*(z^w):null;
     return z===w?(x^y)+2*z:null;
   };
   for(const ages of [[0,1,0],[1,2,0],[0,0,1]])for(const first of ["bit","phase"])for(const second of ["bit","phase"])for(const delay of [0,1]){
     const [a,b,c]=ages.map(k=>channel(raw,noise,k)),r1=recurrence(a,b,first),r2=recurrence(channel(r1.posterior,noise,1),c,second),post=channel(r2.posterior,noise,1+delay);
     let mass=Z,firstMass=Z,out=Array(4).fill(Z);
     const nextNoise=channel(dist([1,0,0,0]),noise,1+delay);
     for(let i=0;i<4;i++)for(let j=0;j<4;j++){
       const v=label(i,j,first);if(v===null)continue;
       const p=mul(a[i],b[j]);firstMass=add(firstMass,p);
       for(let e=0;e<4;e++)for(let k=0;k<4;k++){
         const x=label(v^e,k,second);if(x===null)continue;
         const w=mul(p,mul(noise[e],c[k]));mass=add(mass,w);accepted++;
         for(let f=0;f<4;f++)out[x^f]=add(out[x^f],mul(w,nextNoise[f]));
       }
     }
     ok(cmp(firstMass,r1.success)===0&&cmp(mass,mul(r1.success,r2.success))===0&&out.every((w,i)=>cmp(w,mul(mass,post[i]))===0),"recursive conditional posterior");
     for(const [n,d] of post)maxBits=Math.max(maxBits,n.toString(2).length,d.toString(2).length);
     if(examples.length===0)examples.push({ages,first,second,delay,successBoth:fmt(mass),posterior:post.map(fmt)});
     cases++;
   }
   return {cases,acceptedLabelTerms:accepted,maxPosteriorBits:maxBits,examples};
 }
 function specs(){
   const b={life:3,capacity:3,raw:[13,1,1,1],noise:[1,0,0,0],p:[[1,2],[3,4]],report:0,target:"18/25",delay:1,unequal:true,depth:2,overlap:false};
   return [
     {...b,name:"life3-blocked"},
     {...b,name:"life3-other-only",overlap:true,sameLink:false},
     {...b,name:"life3-overlap",overlap:true},
     {...b,name:"life4-blocked",life:4},
     {...b,name:"life4-overlap",life:4,overlap:true},
     {...b,name:"life3-overlap-noisy",overlap:true,noise:[253,1,1,1],target:"7/10",structureOnly:true}
   ];
 }
 return {build,specs,posteriorAudit};
}
if(typeof module!=="undefined")module.exports={main};
