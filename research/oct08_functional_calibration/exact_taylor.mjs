import {q,qa,qm,neg,sub,le,fromDouble,ck} from "../oct06_joint_precision/statistics.mjs";
import {G,flatten} from "./functional_statistics.mjs";
export function exactTaylorAudit(L,D,root){
 let checks=0;const check=(v,m)=>{ck(v,m);checks++;},z=q(0),v=x=>fromDouble(x),div=(a,b)=>q(a[0]*b[1],a[1]*b[0]),abs=a=>a[0]<0n?neg(a):a;
 const geo=L.geometry({v,plus:qa,mul:qm,div,neg}),dot=(a,b)=>a.reduce((s,x,i)=>qa(s,qm(x,b[i])),z),mv=(A,x)=>A.map(r=>dot(r,x)),add=(a,b)=>a.map((x,i)=>qa(x,b[i])),sc=(x,a)=>x.map(y=>qm(y,a));
 const row=D.rows.find(x=>x.root===root),rad=D.pilot_rad.map(v),center=flatten(D.pilotRat);
 function witness(params,theta){
   const maps=Array.from({length:11},(_,g)=>Array.from({length:4},(_,i)=>theta.slice(g*16+4*i,g*16+4*i+4))),read=Array.from({length:3},(_,j)=>theta.slice(176+3*j,179+3*j));
   let total=z;
   for(let k=0;k<64;k++){
     const S=geo.settings(params,k);let x=[sc(S.prep,v(S.sign)),Array(9).fill(z)];
     for(const stage of S.stages){
       const y=[Array(9).fill(z),Array(9).fill(z)];
       for(let h=0;h<2;h++)for(const f of stage){
         if(!f.w)continue;
         const u=f.g<0?mv(f.M,x[h]):mv(f.F,mv(maps[f.g+(h&&f.g>=3?4:0)],mv(f.E,x[h]))),dest=f.g<0?h:1;
         y[dest]=add(y[dest],sc(u,v(f.w)));
       }x=y;
     }
     for(let j=0;j<3;j++)total=qa(total,qm(dot(S.read[j],add(x[0],x[1])),sub(read[j][0],read[j][2])));
   }return total;
 }
 const Q=witness(row.params,center),cert=row.cert,gr=row.gradient;
 check(le(v(cert.center_interval[0]),Q)&&le(Q,v(cert.center_interval[1])),"exact pilot center");
 const corners=[];
 for(const s of [-1,1]){
   const delta=rad.map((x,i)=>qm(x,q(s*(i%2?1:-1)))),theta=center.map((x,i)=>qa(x,delta[i])),actual=witness(row.params,theta),lin=row.gradient.ints.reduce((a,x,i)=>qa(a,qm(q(x,G),delta[i])),z);
   const rem=abs(sub(actual,qa(v(row.prediction),lin)));check(le(rem,v(gr.remainder)),"directed Taylor remainder");
   corners.push({sign:s,remainder:rem.map(String)});
 }
 const j=gr.ints.map(Math.abs).indexOf(Math.max(...gr.ints.map(Math.abs))),theta=center.slice(),eps=q(1,1024);theta[j]=qa(theta[j],eps);
 const deriv=div(sub(witness(row.params,theta),Q),eps),iv=cert.gradient_intervals[j];
 check(le(v(iv[0]),deriv)&&le(deriv,v(iv[1])),"exact largest-coordinate derivative");
 return {schema:"oct08-exact-taylor/v1",scenario:D.scenario,root,checks,center:Q.map(String),corners,derivative:{coordinate:j,exact:deriv.map(String),interval:iv},scope:"Independent exact rational block propagation for selected pilot center, opposite box corners and one multi-affine coordinate derivative; not exhaustive."};
}
