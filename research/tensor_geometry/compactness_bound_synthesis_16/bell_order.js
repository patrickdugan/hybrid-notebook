"use strict";
// CBS-16: exact Walsh-coordinate Bell comparison and recurrence counterexamples.
function main(core,bell){
 const {ok,R,add,sub,mul,div,cmp,fmt,sum}=core,Z=R(0),O=R(1);
 const eq=(a,b)=>cmp(a,b)===0;
 // Label index x+2z. Three nontrivial Walsh characters x,z,x+z.
 function walsh(p){return [1,2,3].map(k=>sum(p.map((x,i)=>mul(R(((i&k)===1||(i&k)===2)?-1:1),x))));}
 function dominates(a,b){const x=walsh(a),y=walsh(b);return x.every((v,i)=>cmp(v,y[i])>=0&&cmp(y[i],Z)>=0);}
 function signed(p){return walsh(p).every(x=>cmp(x,Z)>=0);}
 function decode(u,v,w){
   return [add(add(add(O,u),v),w),sub(add(sub(O,u),v),w),sub(add(sub(O,v),u),w),add(sub(sub(O,u),v),w)].map(x=>div(x,R(4)));
 }
 function transform(a,b,basis){
   let [u,v,w]=walsh(a),[x,y,z]=walsh(b);
   if(basis==="phase"){[u,v]=[v,u];[x,y]=[y,x];}
   const d=add(O,mul(u,x));ok(d[0]>0n,"acceptance");
   const s=div(d,R(2)),U=div(add(u,x),d),V=div(add(mul(v,y),mul(w,z)),d),W=div(add(mul(v,z),mul(w,y)),d);
   return {s,posterior:basis==="phase"?decode(V,U,W):decode(U,V,W)};
 }
 function audit(){
   const ps=[];
   for(let a=0;a<=8;a++)for(let b=0;b<=8-a;b++)for(let c=0;c<=8-a-b;c++){
     const d=8-a-b-c,p=bell.dist([a,b,c,d]);if(signed(p))ps.push(p);
   }
   let swaps=0,recurrences=0,ordered=0,monotone=0,sameBias=0,fail=0,acceptFail=0,fidelityFail=0,swapFidelityFail=0;
   let counter=null,equalF=null,quality=null;
   const show=p=>p.map(fmt),F=p=>p[0];
   for(const a of ps)for(const b of ps){
     const c=bell.convolve(a,b),wa=walsh(a),wb=walsh(b),wc=walsh(c);
     ok(wc.every((x,i)=>eq(x,mul(wa[i],wb[i]))),"swap Walsh");swaps++;
     for(const basis of ["bit","phase"]){
       const r=bell.recurrence(a,b,basis),q=transform(a,b,basis);
       ok(eq(r.success,q.s)&&r.posterior.every((x,i)=>eq(x,q.posterior[i])),"recurrence Walsh");recurrences++;
     }
     if(eq(F(a),F(b))&&!a.every((x,i)=>eq(x,b[i]))&&!equalF&&cmp(F(a),R(1,2))>=0){
       const r=bell.recurrence(a,a,"bit"),s=bell.recurrence(b,b,"bit");
       if(!eq(r.success,s.success)||!eq(F(r.posterior),F(s.posterior)))equalF={a:show(a),b:show(b),fidelity:fmt(F(a)),bit:[{s:fmt(r.success),F:fmt(F(r.posterior))},{s:fmt(s.success),F:fmt(F(s.posterior))}]};
     }
     if(!dominates(a,b))continue;ordered++;
     for(const c of ps){
       const x=bell.convolve(a,c),y=bell.convolve(b,c);
       ok(dominates(x,y)&&cmp(F(x),F(y))>=0,"monotone swap/storage");monotone++;
       for(const basis of ["bit","phase"]){
         const u=bell.recurrence(a,c,basis),v=bell.recurrence(b,c,basis),k=basis==="bit"?0:1;
         ok(cmp(u.success,v.success)>=0,"monotone acceptance");
         if(eq(wa[k],wb[k])){
           ok(eq(u.success,v.success)&&dominates(u.posterior,v.posterior),"fixed acceptance bias");
           sameBias++;
         }
         if(!dominates(u.posterior,v.posterior)){
           fail++;
           if(!counter&&cmp(F(b),R(1,2))>=0&&cmp(F(c),R(1,2))>=0)counter={basis,a:show(a),b:show(b),partner:show(c),wa:show(wa),wb:show(wb),success:[fmt(u.success),fmt(v.success)],post:[show(u.posterior),show(v.posterior)]};
         }
         if(cmp(F(u.posterior),F(v.posterior))<0){
           fidelityFail++;
           if(!quality&&cmp(F(b),R(1,2))>=0&&cmp(F(c),R(1,2))>=0)quality={basis,a:show(a),b:show(b),partner:show(c),success:[fmt(u.success),fmt(v.success)],fidelity:[fmt(F(u.posterior)),fmt(F(v.posterior))],post:[show(u.posterior),show(v.posterior)]};
         }
       }
     }
   }
   // Equal input fidelity is insufficient even for a fixed partner swap.
   const a=bell.dist([6,2,0,0]),b=bell.dist([6,0,2,0]),c=bell.dist([6,2,0,0]);
   ok(eq(F(a),F(b))&&!eq(F(bell.convolve(a,c)),F(bell.convolve(b,c))),"equal fidelity swap counterexample");
   ok(counter&&equalF,"negative controls");
   // Every coordinate is necessary for universal comparison on the
   // nonnegative-Walsh domain: test partner with one coordinate 1.
   let separation=0;
   for(const a of ps)for(const b of ps){
     const x=walsh(a),y=walsh(b);
     for(let j=0;j<3;j++)if(cmp(x[j],y[j])<0){
       const c=decode(...Array.from({length:3},(_,i)=>i===j?O:Z));
       ok(cmp(F(bell.convolve(a,c)),F(bell.convolve(b,c)))<0,"coordinate separating partner");separation++;
     }
   }
   return {status:"BELL_ORDER_AUDIT_PASS",grid:8,distributions:ps.length,swaps,recurrences,ordered,monotoneSwapChecks:monotone,fixedBiasRecurrenceChecks:sameBias,posteriorOrderFailures:fail,posteriorFidelityFailures:fidelityFail,coordinateSeparationChecks:separation,counterexample:counter,fidelityCounterexample:quality,equalFidelityRecurrence:equalF,equalFidelitySwap:{a:show(a),b:show(b),partner:show(c),input:fmt(F(a)),output:[fmt(F(bell.convolve(a,c))),fmt(F(bell.convolve(b,c)))]}};
 }
 return {walsh,decode,dominates,transform,audit};
}
if(typeof module!=="undefined")module.exports={main};
