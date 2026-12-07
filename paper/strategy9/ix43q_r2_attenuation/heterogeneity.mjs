// CPU-only exploratory analysis; no hardware access.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
function heterogeneity(c,n=1024,alpha=.05){
 const keys=[1,2].flatMap(r=>[...["z0","z1"].map(z=>`r${r}_readout_${z}`),...[0,1,2].flatMap(k=>[0,4].flatMap(phase=>["X","Y"].map(a=>`r${r}_depth${k}_p${phase}_${a}`)))]);
 if(Object.keys(c).length!==keys.length||!keys.every(k=>{const v=c[k];return v&&Object.keys(v).every(b=>b==="0"||b==="1")&&Object.values(v).every(x=>Number.isInteger(x)&&x>=0)&&(v["0"]??0)+(v["1"]??0)===n}))throw Error("invalid roster/counts");
 const z=(r,k,a)=>((c[`r${r}_depth${k}_p0_${a}`]["0"]??0)-(c[`r${r}_depth${k}_p4_${a}`]["0"]??0))/n;
 const a=[1,2].map(r=>[0,1,2].map(k=>{const x=z(r,k,"X"),y=z(r,k,"Y");return {x,y,visibility:Math.hypot(x,y),angle_deg:Math.atan2(y,x)*180/Math.PI}}));
 const radius=Math.sqrt(2*Math.log(16/alpha)/n),increment_radius=Math.SQRT2*radius;
 const interval=(estimate,r)=>({estimate,interval:[estimate-r,estimate+r],excludes_zero:Math.abs(estimate)>r});
 const coordinates=[0,1,2].flatMap(k=>["x","y"].map(axis=>({cz:30*k,axis,...interval(a[1][k][axis]-a[0][k][axis],radius)})));
 const increments=["x","y"].map(axis=>({axis,...interval((a[1][2][axis]-a[1][1][axis])-(a[0][2][axis]-a[0][1][axis]),increment_radius)}));
 return {scope:"exploratory eight-contrast simultaneous Hoeffding region conditional on independent bounded shots; job 2 minus job 1",alpha,shots_per_pub:n,total_shots:keys.length*n,radius,increment_radius,per_job:a,coordinates,increments};
}
const counts=JSON.parse(readFileSync(new URL("./results/counts.json",import.meta.url),"utf8"));
const out=heterogeneity(counts);
assert.equal(out.total_shots,28672);
assert.equal(out.coordinates.filter(x=>x.excludes_zero).length,1);
assert.equal(out.coordinates[4].estimate,-0.126953125);
assert.equal(out.increments.some(x=>x.excludes_zero),false);
assert.throws(()=>heterogeneity({...counts,r1_readout_z0:{"0":1}}));
assert.deepEqual(out,JSON.parse(readFileSync(new URL("./results/heterogeneity-receipt.json",import.meta.url),"utf8")));
console.log(JSON.stringify(out,null,2));
