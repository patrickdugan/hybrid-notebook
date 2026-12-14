"use strict";
// Independent exact finite coordinate audit for MT12. Node >=18, no packages.
function assert(b,m){if(!b)throw Error(m)}
const sum=x=>x.reduce((a,b)=>a+b,0),hard=[3,2,2,3],ds=[3,2,2,2,2,3];
const acts=[[0,1,2],[1,2,3],[2,3,4],[3,4,5]];
function labels(d){let a=[[]];for(const n of d)a=a.flatMap(x=>Array.from({length:n},(_,i)=>[...x,i]));return a}
const X=labels(ds),counts=labels([4,4,4,4]);
const choices=Array.from({length:256},(_,m)=>Array.from({length:8},(_,i)=>i).filter(i=>m&(1<<i)));
const cache=new Map();
function marg(U,V,left){
 const key=[U,V,left].join(",");if(cache.has(key))return cache.get(key);
 const out=new Map();for(const x of counts)if(sum(x)===Math.min(U,12))for(const s of choices)if(s.length===Math.min(V,8)){
  const a=[0,0,0,0];for(const z of s){if(left)a[z%4]+=x[z>>1];else a[z>>1]+=x[z%4]}
  out.set(a.join(","),{a,x,s});
 }
 const z=[...out.values()];cache.set(key,z);return z;
}
function checkProfile(w){
 const [u,v,t,z]=w.map(x=>2**x);let M=0,L,R;
 for(const l of marg(u,v,true))for(const r of marg(z,t,false)){
  const m=sum(l.a.map((x,i)=>x*r.a[i]));if(m>M){M=m;L=l;R=r}
 }
 const S=X.filter(([a,b,c,g,i,j])=>a<L.x[2*b+c]&&j<R.x[2*g+i]&&L.s.includes(4*b+2*c+g)&&R.s.includes(4*c+2*g+i));
 assert(S.length===M,"support size");assert(acts.every((A,j)=>new Set(S.map(x=>A.map(i=>x[i]).join(","))).size<=2**w[j]),"cap");
 return {widths:w,volume:sum(w),M};
}
function gcd(a,b){while(b){[a,b]=[b,a%b]}return a}
function frac(a,b){a=BigInt(a);b=BigInt(b);let g=gcd(a<0n?-a:a,b);return [a/g,b/g]}
function add(a,b){return frac(a[0]*b[1]+b[0]*a[1],a[1]*b[1])}
function mul(a,b){return frac(a[0]*b[0],a[1]*b[1])}
function str(a){return a[1]===1n?String(a[0]):a[0]+"/"+a[1]}
function run(){
 const P=labels([5,4,4,5]).map(checkProfile),by=Array.from({length:15},(_,i)=>Math.max(...P.filter(x=>x.volume<=i).map(x=>x.M)));
 assert(by.join(",")==="1,2,4,6,9,12,18,24,36,36,48,72,72,96,144","budget frontier");
 const chords=[];
 for(const caps of [hard,[3,2,2,4],[4,3,3,4]]){
  const p=P.filter(x=>x.widths.every((a,i)=>a<=caps[i])),m=Math.max(...p.map(x=>x.M)),c=Math.min(...p.filter(x=>x.M===m).map(x=>x.volume));
  assert(p.every(x=>(m-1)*x.volume>=c*(x.M-1)),"chord");
  if(caps===hard)assert(p.filter(x=>x.M===48).length===1&&p.find(x=>x.M===48).widths.join(",")===hard.join(","),"unique hard max");
  chords.push({caps,profiles:p.length,max_M:m,cost_at_max:c});
 }
 assert(JSON.stringify(chords.map(x=>[x.max_M,x.cost_at_max]))==="[[48,10],[72,11],[144,14]]","caps");
 const Q=frac(48926,3),Z=frac(245,6),C=frac(1291,6),R=frac(21,2);
 const mix=add(mul(frac(94,97),Q),mul(frac(3,97),Z));
 const slope=frac(940,97),saving=frac(30,97);
 const threshold=mul(mix,frac(saving[1],saving[0]));
 const direct=mul(add(mix,frac(-C[0],C[1])),frac(saving[1],saving[0]));
 assert(str(mix)==="9198823/582"&&str(threshold)==="9198823/180"&&str(direct)==="756133/15","threshold arithmetic");
 assert(94n*11n*144n+3n*32n===97n*32n*48n,"mixed acceptance at 1/3");
 const relaxcost=add(mul(frac(97,142),R),mul(frac(45,142),Z));
 const fullcost=mul(frac(189,286),Z);
 assert(str(relaxcost)==="1428/71"&&str(fullcost)==="15435/572","relaxed mix");
 assert(97*72+45===142*99/2,"relaxed acceptance");
 return {status:"PASS",profiles:P.length,support_certificates:P.length,maximum_by_residence_budget:by,chords,quantum_mix_endpoint_volume:str(mix),quantum_mix_residence_slope:str(slope),first_integer_strict_win_against_direct:Number(direct[0]/direct[1]+1n),first_integer_strict_win_against_all_coordinate:Number(threshold[0]/threshold[1]+1n),all_coordinate_crossing_idle_ticks:str(threshold),relaxed_coordinate_mix_endpoint_volume:str(relaxcost),relaxed_coordinate_residence_slope:"1067/142",unrestricted_coordinate_mix_endpoint_volume:str(fullcost),unrestricted_coordinate_residence_slope:"679/143",note:"Serial endpoint costs imported from the separately replayed MT12 Python compiler receipt; finite profile certificates and comparison arithmetic are independently recomputed."};
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
