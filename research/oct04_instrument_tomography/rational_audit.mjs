import {readFileSync} from "node:fs";
import {join} from "node:path";
import {library} from "./tomography.mjs";
function rationalAudit(library,report,calibration){
 const L=library();let checks=0;
 const ck=(v,m)=>{if(!v)throw Error(m);checks++};
 function gcd(a,b){if(a<0n)a=-a;if(b<0n)b=-b;while(b){const t=a%b;a=b;b=t}return a}
 function q(n,d=1n){n=BigInt(n);d=BigInt(d);if(d===0n)throw Error("zero denominator");if(d<0n){n=-n;d=-d}const g=gcd(n,d);return {n:n/g,d:d/g}}
 const z=q(0),one=q(1),plus=(a,b)=>a.n===0n?b:b.n===0n?a:q(a.n*b.d+b.n*a.d,a.d*b.d),neg=a=>({n:-a.n,d:a.d}),sub=(a,b)=>plus(a,neg(b)),mul=(a,b)=>a.n===0n||b.n===0n?z:q(a.n*b.n,a.d*b.d),div=(a,b)=>q(a.n*b.d,a.d*b.n),abs=a=>a.n<0n?neg(a):a,le=(a,b)=>a.n*b.d<=b.n*a.d;
 const dv=new DataView(new ArrayBuffer(8));
 function fromDouble(x){
   ck(Number.isFinite(x),"finite dyadic");
   if(x===0)return z;
   dv.setFloat64(0,x,false);const b=dv.getBigUint64(0,false),sign=b>>63n?-1n:1n,e=Number((b>>52n)&2047n),m=(b&((1n<<52n)-1n))|(e===0?0n:1n<<52n),p=(e===0?-1022:e-1023)-52;
   return p>=0?q(sign*(m<<BigInt(p))):q(sign*m,1n<<BigInt(-p));
 }
 const v=x=>Number.isInteger(x)?q(BigInt(x)):fromDouble(x),geo=L.geometry({v,plus,mul,div,neg});
 const dot=(a,b)=>a.reduce((s,x,i)=>plus(s,mul(x,b[i])),z),mv=(M,x)=>M.map(r=>dot(r,x)),add=(x,y)=>x.map((v,i)=>plus(v,y[i])),sc=(x,a)=>x.map(v=>mul(v,a));
 const er=report.design.entry_radii.map(row=>row.map(fromDouble)),rr=fromDouble(report.design.readout_radius);
 function model(cal,perturb){
   const r=L.ratios(cal.data,cal.read),fit=L.fitRat(r,(n,d)=>q(n,d));
   if(perturb){
     fit.maps=fit.maps.map((M,g)=>M.map((row,i)=>row.map((x,j)=>plus(x,mul(er[i][j],q(((g*7+i*3+j+perturb)%2)?1:-1))))));
     fit.read=fit.read.map((row,i)=>row.map((x,j)=>plus(x,mul(rr,q(((i*5+j+perturb)%2)?1:-1)))));
   }return fit
 }
 function witness(params,fit){
   let total=z;
   for(let k=0;k<64;k++){
     const S=geo.settings(params,k);let x=sc(S.prep,v(S.sign));
     for(const stage of S.stages){
       let y=Array(9).fill(z);
       for(const f of stage){if(!f.w)continue;const w=f.g<0?mv(f.M,x):mv(f.F,mv(fit.maps[f.g],mv(f.E,x)));y=add(y,sc(w,v(f.w)))}
       x=y;
     }
     for(let j=0;j<3;j++)total=plus(total,mul(dot(S.read[j],x),sub(fit.read[j][0],fit.read[j][2])));
   }return total
 }
 const details=[];
 // First two roots of the matched joint arm, both opposite box corners.
 // The box deliberately includes nonphysical maps; the algebraic
 // certificate must hold even there.
 const cal=calibration.find(c=>c.scenario==="matched_joint");
 for(const r of report.rows.filter(x=>x.scenario==="matched_joint").slice(0,2)){
   const c=r.calibration_certificate,center=witness(r.params,model(cal,0)),lo=fromDouble(c.center_interval[0]),hi=fromDouble(c.center_interval[1]);
   ck(le(lo,center)&&le(center,hi),"exact central interval");
   const numCenter=fromDouble(r.expanded.prediction),rad=fromDouble(c.radius);
   const corners=[];
   for(const k of [1,2]){
     const w=witness(r.params,model(cal,k)),diff=abs(sub(w,numCenter));ck(le(diff,rad),"exact corner containment");
     corners.push({corner:k,absolute_deviation_numerator:String(diff.n),absolute_deviation_denominator:String(diff.d),approximate_deviation:Number(diff.n)/Number(diff.d)});
   }
   details.push({root:r.root,center_numerator:String(center.n),center_denominator:String(center.d),certified_center_interval:c.center_interval,certified_radius:c.radius,corners});
 }
 return {schema:"oct04-rational-enclosure-audit/v1",checks,exact_centers:details.length,exact_box_corners:details.length*2,details,scope:"Exact BigInt rational evaluation of selected center and opposite calibration-box corners; not an exhaustive box enumeration."}
}
const root=process.argv[2]||".";const read=n=>JSON.parse(readFileSync(join(root,n),"utf8"));console.log(JSON.stringify(rationalAudit(library,read("receipt.json"),read("calibration.json")),null,2));
