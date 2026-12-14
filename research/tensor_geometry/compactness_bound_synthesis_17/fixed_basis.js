"use strict";
// CBS-17: maximal universal fixed-basis recurrence order, exact separation and closure tests.
function main(core,bell,prior){
 const {ok,R,add,sub,mul,div,cmp,fmt}=core,Z=R(0),O=R(1),eq=(a,b)=>cmp(a,b)===0;
 const walsh=prior.walsh,decode=prior.decode,show=x=>x.map(fmt);
 function axis(p,basis){const [u,v,w]=walsh(p);return basis==="bit"?[u,v,w]:[v,u,w];}
 function order(a,b,basis){
   const [u,v,w]=axis(a,basis),[x,y,z]=axis(b,basis);
   return cmp(u,x)>=0&&cmp(x,Z)>=0&&[v,w,y,z].every(p=>cmp(p,Z)>=0)&&cmp(mul(v,add(O,x)),mul(y,add(O,u)))>=0&&cmp(mul(w,add(O,x)),mul(z,add(O,u)))>=0;
 }
 function witness(a,b,basis){
   const [u,v,w]=axis(a,basis),[x,y,z]=axis(b,basis);
   const unaxis=(a,b,c)=>basis==="bit"?decode(a,b,c):decode(b,a,c);
   if(cmp(u,x)<0)return unaxis(O,Z,Z); // lower acceptance
   for(const [f,g,j] of [[v,y,1],[w,z,2]]){
     const d0=sub(f,g),d1=sub(mul(f,add(O,x)),mul(g,add(O,u)));
     if(cmp(d1,Z)>=0)continue;
     const q=cmp(d0,Z)<0?Z:div(add(O,div(d0,sub(d0,d1))),R(2)),r=sub(O,q);
     return j===1?unaxis(q,r,Z):unaxis(q,Z,r);
   }
   return null;
 }
 function audit(){
   const ps=[];
   for(let a=0;a<=8;a++)for(let b=0;b<=8-a;b++)for(let c=0;c<=8-a-b;c++){
     const p=bell.dist([a,b,c,8-a-b-c]);if(walsh(p).every(x=>cmp(x,Z)>=0))ps.push(p);
   }
   const bases=["bit","phase"],rec=bases.map(b=>ps.map(a=>ps.map(c=>bell.recurrence(a,c,b)))),conv=ps.map(a=>ps.map(b=>bell.convolve(a,b)));
   let ordered=0,accepted=0,posterior=0,closed=0,storage=0,separation=0,intersectionPairs=0,switchChecks=0,switchFailures=0,switchExample=null;
   for(let i=0;i<ps.length;i++)for(let j=0;j<ps.length;j++){
     const a=ps[i],b=ps[j],both=bases.every(k=>order(a,b,k));if(both)intersectionPairs++;
     for(let k=0;k<2;k++){
       const basis=bases[k],other=bases[1-k];
       if(!order(a,b,basis)){
         const c=witness(a,b,basis);ok(c&&c.every(p=>cmp(p,Z)>=0)&&walsh(c).every(p=>cmp(p,Z)>=0),"valid separating partner");
         const x=bell.recurrence(a,c,basis),y=bell.recurrence(b,c,basis);
         ok(cmp(x.success,y.success)<0||!prior.dominates(x.posterior,y.posterior),"universal order necessity");separation++;continue;
       }
       ordered++;
       for(let l=0;l<ps.length;l++){
         const c=ps[l],x=rec[k][i][l],y=rec[k][j][l];
         ok(cmp(x.success,y.success)>=0,"acceptance");accepted++;
         ok(prior.dominates(x.posterior,y.posterior),"posterior Walsh");posterior++;
         ok(order(x.posterior,y.posterior,basis),"same basis order closure");closed++;
         ok(order(conv[i][l],conv[j][l],basis),"storage/swap closure");storage++;
         if(both){
           switchChecks++;
           if(!order(x.posterior,y.posterior,other)){
             switchFailures++;
             if(!switchExample&&cmp(b[0],R(1,2))>=0&&cmp(c[0],R(1,2))>=0){
               switchExample={basis,a:show(a),b:show(b),partner:show(c),aPosterior:show(x.posterior),bPosterior:show(y.posterior),acceptance:[fmt(x.success),fmt(y.success)]};
             }
           }
         }
       }
     }
   }
   return {status:"FIXED_BASIS_ORDER_PASS",grid:8,distributions:ps.length,ordered,acceptanceChecks:accepted,posteriorChecks:posterior,recurrenceClosureChecks:closed,convolutionClosureChecks:storage,separatingPartners:separation,intersectionPairs,switchChecks,switchFailures,switchExample};
 }
 return {order,witness,audit};
}
if(typeof module!=="undefined")module.exports={main};
