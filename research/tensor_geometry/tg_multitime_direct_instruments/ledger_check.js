"use strict";
// Independent rational ledger/threshold check, not a gate simulator.
function run(r){
 const gcd=(a,b)=>{while(b){[a,b]=[b,a%b]}return a<0n?-a:a};
 function f(a,b=1n){a=BigInt(a);b=BigInt(b);let d=gcd(a,b);return [a/d,b/d]}
 function parse(x){const [a,b="1"]=String(x).split("/");return f(a,b)}
 function add(a,b){return f(a[0]*b[1]+b[0]*a[1],a[1]*b[1])}
 function mul(a,b){return f(a[0]*b[0],a[1]*b[1])}
 function str(x){return x[1]===1n?String(x[0]):x[0]+"/"+x[1]}
 function eq(a,b){if(str(a)!==String(b))throw Error(str(a)+" != "+b)}
 let t=f(0),v=f(0),base=0;
 for(const z of r.rows){
   const a=add(f(z.base_ticks),parse(z.mean_correction)),b=mul(a,f(z.live));
   eq(b,z.volume);t=add(t,a);v=add(v,b);base+=z.base_ticks;
 }
 eq(t,r.mean_endpoint_ticks);eq(v,r.mean_endpoint_volume);
 eq(f(base),Object.values(r.base_counts).reduce((a,b)=>a+b,0));
 eq(f(Math.max(...r.rows.map(x=>x.live))),r.peak);
 eq(f(3*2*2*4*2*3),r.histories);eq(f(1,r.histories),r.history_probability);
 const m=add(mul(f(94,97),v),mul(f(3,97),f(245,6)));
 eq(m,r.mixture_endpoint_volume);
 eq(add(mul(f(94,97),f(11,32)),mul(f(3,97),f(1,144))),"1/3");
 const a=mul(m,f(97,30)),b=mul(add(m,f(-1291,6)),f(97,30));
 eq(a,r.strict_threshold_rational);
 eq(f(a[0]/a[1]+1n),r.first_integer_win_against_all_coordinate);
 eq(f(b[0]/b[1]+1n),r.first_integer_win_against_direct);
 return {status:"PASS",rows:r.rows.length,mean_ticks:str(t),mean_volume:str(v),base_ticks:base,peak:r.peak,histories:r.histories,mixed_acceptance:"1/3",mixture_endpoint_volume:str(m),threshold:str(a),first_integer_win:r.first_integer_win_against_all_coordinate,first_integer_win_against_direct:r.first_integer_win_against_direct};
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(require("./mt13_receipt.json")),null,2));
