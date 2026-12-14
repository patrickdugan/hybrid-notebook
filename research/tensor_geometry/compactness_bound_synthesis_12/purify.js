"use strict";
// CBS-12: Bell-diagonal Pauli channels and one-round heralded recurrence under matched memory budgets.
function main(core){
 const {ok,R,add,mul,div,cmp,fmt,parse,sum}=core,Z=R(0),O=R(1);
 function dist(ws){return ws.map(x=>R(x,ws.reduce((a,b)=>a+b,0)));}
 function convolve(a,b){const x=Array(4).fill(Z);for(let i=0;i<4;i++)for(let j=0;j<4;j++)x[i^j]=add(x[i^j],mul(a[i],b[j]));return x;}
 function channel(a,e,k){let b=a;for(let i=0;i<k;i++)b=convolve(b,e);return b;}
 function recurrence(a,b,basis){
   const out=Array(4).fill(Z);let success=Z;
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){
     const x=i&1,z=i>>1,y=j&1,w=j>>1;
     if(basis==="bit"?x!==y:z!==w)continue;
     const v=basis==="bit"?x+2*(z^w):(x^y)+2*z,p=mul(a[i],b[j]);
     out[v]=add(out[v],p);success=add(success,p);
   }
   return {success,posterior:cmp(success,Z)>0?out.map(x=>div(x,success)):null};
 }
 function amplitudeAudit(){
   function h(v,q){const m=1<<q,w=v.slice();for(let i=0;i<v.length;i++)if(!(i&m)){w[i]=v[i]+v[i|m];w[i|m]=v[i]-v[i|m];}return w;}
   function cx(v,q,t){const w=Array(v.length).fill(0);for(let i=0;i<v.length;i++)w[i^(i&(1<<q)?1<<t:0)]=v[i];return w;}
   function x(v,q){return v.map((_,i)=>v[i^(1<<q)]);}
   function z(v,q){return v.map((a,i)=>i&(1<<q)?-a:a);}
   function proj(v,q,b){return v.map((a,i)=>((i>>q)&1)===b?a:0);}
   function bell(i,j){let v=Array.from({length:16},(_,k)=>Number([0,3,12,15].includes(k)));
     if(i&1)v=x(v,1);if(i&2)v=z(v,1);if(j&1)v=x(v,3);if(j&2)v=z(v,3);return v;}
   function expected(v,a,b,label){
     const target=Array(v.length).fill(0),base=label&1?1<<b:0;
     target[base]=1;target[base^(1<<a)^(1<<b)]=(label&2)?-1:1;
     const pivot=target.findIndex(x=>x!==0),scale=v[pivot]*target[pivot];return scale!==0&&v.every((x,i)=>x===scale*target[i]);
   }
   const norm=v=>v.reduce((a,b)=>a+b*b,0);let swap=0,recurrenceChecks=0,accepted=0,rejected=0,impossible=0;
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){
     const v=h(cx(bell(i,j),1,2),1);
     for(let b=0;b<2;b++)for(let c=0;c<2;c++){
       let w=proj(proj(v,1,b),2,c);ok(4*norm(w)===norm(v),"uniform swap outcomes");
       if(b){w=z(w,0);w=x(w,1);}if(c){w=x(w,3);w=x(w,2);}
       ok(expected(w,0,3,i^j),"Bell swap XOR");swap++;
     }
     for(const basis of ["bit","phase"]){
       let v=bell(i,j);if(basis==="phase")for(let q=0;q<4;q++)v=h(v,q);
       v=cx(cx(v,0,2),1,3);
       const a=recurrence(Array.from({length:4},(_,k)=>R(Number(k===i))),Array.from({length:4},(_,k)=>R(Number(k===j))),basis);
       let mass=0,acceptMass=0;
       for(let b=0;b<2;b++)for(let c=0;c<2;c++){
         let w=proj(proj(v,2,b),3,c),m=norm(w);mass+=m;recurrenceChecks++;
         if(!m){impossible++;continue;}
         ok(2*m===norm(v),"uniform possible recurrence measurement");
         if(b!==c){rejected++;continue;}
         accepted++;acceptMass+=m;
         if(b)w=x(w,2);if(c)w=x(w,3);
         if(basis==="phase"){w=h(w,0);w=h(w,1);}
         const k=a.posterior.findIndex(x=>cmp(x,O)===0);
         ok(k>=0&&expected(w,0,1,k),"recurrence accepted posterior");
       }
       ok(mass===norm(v)&&cmp(R(acceptMass,mass),a.success)===0,"acceptance probability");
     }
   }
   let mixtureChecks=0;
   for(const a of [[13,1,1,1],[12,1,2,1],[9,3,2,2]].map(dist))for(const b of [[13,1,1,1],[10,2,3,1]].map(dist))for(const basis of ["bit","phase"]){
     const r=recurrence(a,b,basis),w=Array(4).fill(Z);
     for(let i=0;i<4;i++)for(let j=0;j<4;j++){
       const x=i&1,z=i>>1,y=j&1,q=j>>1;
       if((basis==="bit"&&x===y)||(basis==="phase"&&z===q)){
         const k=basis==="bit"?x+2*((i^j)>>1):((i^j)&1)+2*z;w[k]=add(w[k],mul(a[i],b[j]));
       }
     }
     ok(cmp(sum(w),r.success)===0&&w.every((x,i)=>cmp(x,mul(r.success,r.posterior[i]))===0),"mixed posterior");mixtureChecks++;
   }
   return {swapBranches:swap,recurrenceMeasurementChecks:recurrenceChecks,accepted,rejected,impossible,mixtureChecks};
 }
 function binom(a,d,k){
   const w=Array(k+1).fill(0),total=d**k;for(let i=0;i<total;i++){let x=i,c=0;for(let j=0;j<k;j++){c+=Number(x%d<a);x=Math.floor(x/d);}w[c]++;}
   return {d:total,out:w.flatMap((x,i)=>x?[[i,x]]:[])};
 }
 function keep(xs){
   const m=new Map();for(let i=0;i<2**xs.length;i++){const a=xs.filter((_,j)=>i&(1<<j));m.set(JSON.stringify(a),a);}
   return [...m.values()];
 }
 function sorted(xs){return xs.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);}
 function build(S,t=[1,2,3,2,1,2]){
   ok([2,3].includes(S.life)&&S.capacity===3&&[0,1].includes(S.report),"bounded model");
   ok(S.raw.length===4&&S.noise.length===4&&[S.raw,S.noise].every(a=>a.every(x=>Number.isInteger(x)&&x>=0)&&a.some(x=>x>0)),"noise weights");
   const raw=dist(S.raw),noise=dist(S.noise),target=parse(S.target),V=[],actions=[],ids=new Map(),memo=new Map();
   function pairDist(pair){
     const key=pair.join(",");if(memo.has(key))return memo.get(key);
     const [age,type,origin]=pair;let a;
     if(type===0)a=channel(raw,noise,age);
     else {const x=channel(raw,noise,origin),p=recurrence(x,x,type===1?"bit":"phase");a=channel(p.posterior,noise,age-origin);}
     memo.set(key,a);return a;
   }
   function age(xs){return xs.map(([a,b,c])=>[a+1,b,c]).filter(x=>x[0]<S.life);}
   function insert(s){const key=JSON.stringify(s);if(!ids.has(key)){ids.set(key,V.length);V.push(s);}return ids.get(key);}
   const start=insert({links:[[],[]],phase:0}),stats={states:0,actions:0,outcomes:0,purifyActions:0,swapAllowed:0,swapRejected:0,peakPairs:0,posteriorTypes:0};
   let maxF=Z;
   for(let u=0;u<V.length;u++){
     const v=V[u],row=[];actions.push(row);
     function push(label,res,d,out){
       ok(Number.isSafeInteger(d)&&d>0&&out.every(([v,w])=>Number.isSafeInteger(w)&&w>0)&&out.reduce((s,x)=>s+x[1],0)===d,"transition mass");
       const c=res.reduce((s,x,i)=>s+x*t[i],0);ok(Number.isSafeInteger(c)&&c>=1,"cost");row.push({label,resources:res,c,d,out});stats.actions++;stats.outcomes+=out.length;
     }
     if(v.report!==undefined){push("REPORT",[1,2,0,0,0,0],1,[[-1,1]]);continue;}
     const L=v.links,stored=L[0].length+L[1].length,ss=new Set();
     for(const a of L[0])for(const b of L[1]){
       const k=JSON.stringify([a,b]);if(ss.has(k))continue;ss.add(k);
       const F=channel(convolve(pairDist(a),pairDist(b)),noise,S.report)[0];
       if(cmp(F,maxF)>0)maxF=F;
       if(cmp(F,target)<0){stats.swapRejected++;continue;}
       stats.swapAllowed++;push("SWAP"+k+"@"+fmt(F),[1,4,0,1,stored-2,0],1,[[S.report?insert({report:1}):-1,1]]);
     }
     for(const A of keep(L[0]))for(const B of keep(L[1])){
       const n=A.length+B.length;
       for(let a=0;a<=2;a++)for(let b=0;b<=2;b++){
         if(A.length+a>2||B.length+b>2||n+a+b>S.capacity)continue;
         const f=binom(...S.p[0],a),g=binom(...S.p[1],b),M=new Map();stats.peakPairs=Math.max(stats.peakPairs,n+a+b);
         for(const [j,w] of f.out)for(const [k,z] of g.out){
           const x=sorted([...age(A),...Array.from({length:j},()=>[0,0,0])]),y=sorted([...age(B),...Array.from({length:k},()=>[0,0,0])]);
           const id=insert({links:[x,y],phase:0});M.set(id,(M.get(id)||0)+w*z);
         }
         push("KEEP"+JSON.stringify([A,B])+";ATTEMPT"+a+b,[1,2*(n+a+b),a+b,0,stored-n,0],f.d*g.d,[...M]);
       }
     }
     if(S.purify)for(let j=0;j<2;j++){
       const xs=L[j];
       if(xs.length!==2||xs.some(a=>a[1]!==0)||xs[0][0]!==xs[1][0]||xs[0][0]+1>=S.life)continue;
       const a=xs[0][0],rho=pairDist(xs[0]);
       for(const [basis,type] of [["bit",1],["phase",2]]){
         const r=recurrence(rho,rho,basis);if(cmp(r.success,Z)===0)continue;
         const success=Number(r.success[0]),d=Number(r.success[1]),out=[];
         for(const [pass,w] of [[true,success],[false,d-success]])if(w>0){
           const cells=L.map((v,k)=>k===j?(pass?[[a+1,type,a]]:[]):age(v));
           out.push([insert({links:cells,phase:0}),w]);
         }
         push("PURIFY"+j+":"+basis,[1,2*stored,0,0,0,1],d,out);stats.purifyActions++;
       }
     }
     ok(row.length>0&&V.length<=300,"state budget");
   }
   const terminal=V.length;V.push({terminal:true});actions.push([]);
   for(const as of actions)for(const a of as)for(const x of a.out)if(x[0]<0)x[0]=terminal;
   stats.states=V.length;stats.posteriorTypes=memo.size;stats.maxSwapFidelity=fmt(maxF);
   return {n:V.length,start,V,actions,S,tariff:t,stats};
 }
 function specs(){
   const b={life:2,capacity:3,raw:[13,1,1,1],noise:[253,1,1,1],p:[[1,2],[3,4]],report:0,target:"2/3"};
   return [
     {...b,name:"moderate-control",purify:false},
     {...b,name:"moderate-purify",purify:true},
     {...b,name:"strict-control",target:"17/25",purify:false},
     {...b,name:"strict-purify",target:"17/25",purify:true},
     {...b,name:"strict-report",target:"17/25",report:1,purify:true}
   ];
 }
 return {dist,convolve,channel,recurrence,amplitudeAudit,build,specs};
}
if(typeof module!=="undefined")module.exports={main};
