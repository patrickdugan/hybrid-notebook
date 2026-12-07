import {readFileSync,writeFileSync} from "node:fs";
function rng(seed){let t=seed>>>0;return ()=>{t=(t+0x6D2B79F5)>>>0;let x=Math.imul(t^(t>>>15),1|t);x^=x+Math.imul(x^(x>>>7),61|x);return ((x^(x>>>14))>>>0)/4294967296}}
function contrasts(m,counts){
 const ck=(ok,msg)=>{if(!ok)throw Error(msg)},N=m.shots_per_pub,names=m.order.map(x=>x.name);
 ck(Object.keys(counts).length===names.length&&names.every(x=>Object.hasOwn(counts,x)),"roster");
 const means={};for(const k of names){const v=counts[k];ck(v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).every(x=>x==="0"||x==="1")&&Object.values(v).every(x=>Number.isInteger(x)&&x>=0)&&(v["0"]??0)+(v["1"]??0)===N,"counts "+k);means[k]=((v["0"]??0)-(v["1"]??0))/N}
 const w={};
 for(const k of [0,1,2])for(const [input,p,q] of [["x",0,4],["y",2,6]])for(const axis of ["X","Y"]){
  w[`M${k}_${axis.toLowerCase()}${input}`]=Object.fromEntries([1,2].flatMap(j=>[[`j${j}_depth${k}_p${p}_${axis}`,1/4],[`j${j}_depth${k}_p${q}_${axis}`,-1/4]]));
 }
 const combine=(pairs)=>{const a={};for(const [key,c] of pairs)for(const [name,v] of Object.entries(w[key]))a[name]=(a[name]??0)+c*v;return a};
 for(const k of [0,1,2]){w[`D${k}_x`]=combine([[`M${k}_xx`,1],[`M${k}_yy`,-1]]);w[`D${k}_y`]=combine([[`M${k}_yx`,1],[`M${k}_xy`,1]])}
 for(const k of [1,2])for(const a of ["x","y"])w[`D${k}_minus_D0_${a}`]=combine([[`D${k}_${a}`,1],[`D0_${a}`,-1]]);
 ck(Object.keys(w).length===m.family_size&&m.family_size===22,"family");
 const results={};for(const [name,v] of Object.entries(w)){const est=Object.entries(v).reduce((s,[k,c])=>s+c*means[k],0),h=Math.sqrt(2*Math.log(2*m.family_size/m.alpha)*Object.values(v).reduce((s,c)=>s+c*c/N,0));results[name]={estimate:est,interval:[est-h,est+h],radius:h,excludes_zero:est-h>0||est+h<0}}
 const matrix=(j,k)=>{const get=(p,a)=>means[`j${j}_depth${k}_p${p}_${a}`],v=(p,q,a)=>(get(p,a)-get(q,a))/2;return [[v(0,4,"X"),v(2,6,"X")],[v(0,4,"Y"),v(2,6,"Y")]]};
 const pooled=[0,1,2].map(k=>[[results[`M${k}_xx`].estimate,results[`M${k}_xy`].estimate],[results[`M${k}_yx`].estimate,results[`M${k}_yy`].estimate]]);
 const desc=M=>{const [[a,b],[c,d]]=M;const conformal=[(a+d)/2,(c-b)/2],anti=[(a-d)/2,(c+b)/2],rho=Math.hypot(...conformal),eta=Math.hypot(...anti);return {matrix:M,conformal,anticonformal:anti,conformal_gain:rho,angle_deg:Math.atan2(conformal[1],conformal[0])*180/Math.PI,singular_values:[rho+eta,Math.abs(rho-eta)],anisotropy_amplitude:eta}};
 const readout=[1,2].map(j=>({offset:(means[`j${j}_readout_z0`]+means[`j${j}_readout_z1`])/2,gain:(means[`j${j}_readout_z0`]-means[`j${j}_readout_z1`])/2}));
 return {scope:"22 simultaneous fixed linear contrasts conditional on independent bounded shots; phase-parameterized response, not identified physical channel",total_shots:m.total_shots,alpha:m.alpha,primary_family_size:22,primary_60cz_nonconformal:m.primary_contrasts.some(k=>results[k].excludes_zero),depth30_nonconformal:["D1_x","D1_y"].some(k=>results[k].excludes_zero),shallow_nonconformal:["D0_x","D0_y"].some(k=>results[k].excludes_zero),excess_nonconformal_vs_shallow:[1,2].map(k=>["x","y"].some(a=>results[`D${k}_minus_D0_${a}`].excludes_zero)),contrasts:results,pooled:pooled.map(desc),per_job:[1,2].map(j=>[0,1,2].map(k=>desc(matrix(j,k)))),readout};
}
function synth(m,models,rand=null){
 const N=m.shots_per_pub,by=Object.fromEntries(m.templates.map(t=>[t.name,t]));
 const binom=(n,p)=>{if(p===0)return 0;if(p===1)return n;if(p>.5)return n-binom(n,1-p);let mass=(1-p)**n,u=rand(),j=0;while(u>mass&&j<n){u-=mass;j++;mass*=((n-j+1)/j)*(p/(1-p))}return j};
 return Object.fromEntries(m.order.map(o=>{const t=by[o.template],col=t.p===0||t.p===4?0:1,row=t.axis==="X"?0:1,sign=t.p===4||t.p===6?-1:1;const z=t.axis==="Z"?t.ideal:sign*models[o.job-1][t.k][row][col];if(!Number.isFinite(z)||Math.abs(z)>1+1e-12)throw Error("invalid model");const p=Math.min(1,Math.max(0,(1+z)/2));const n=rand?binom(N,p):Math.round(N*p);return [o.name,{"0":n,"1":N-n}]}));
}
function power(m,firstCols){
 const rand=rng(431211),trials=1500,iso=firstCols.map(({x,y})=>[[x,-y],[y,x]]);
 const cases={conformal:iso};
 for(const d of [.10,.15,.20,.30]){const v=iso.map(M=>M.map(row=>[...row]));v[2][1][1]-=d;cases["depth2_diagonal_gap_"+d.toFixed(2)]=v}
 const v=iso.map(M=>M.map(row=>[...row]));v[2][0][1]+=.20;cases.depth2_offdiagonal_gap_0p20=v;
 const result={};
 for(const [name,v] of Object.entries(cases)){let det=0,ex=0;for(let i=0;i<trials;i++){const a=contrasts(m,synth(m,[v,v],rand));det+=+a.primary_60cz_nonconformal;ex+=+a.excess_nonconformal_vs_shallow[1]}result[name]={trials,primary_60cz_detection:det/trials,depth2_minus_shallow_detection:ex/trials}}
 return result;
}
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const m=read("./manifest.json"),pilot=read("../ix43q_r2_attenuation/results/registered-analysis.json"),receipt=read("./cpu-receipt.json");
const [mode,input,out]=process.argv.slice(2);let result;
if(mode==="preflight"){
 const iso=pilot.pooled.map(({x,y})=>[[x,-y],[y,x]]),ck=(ok,msg)=>{if(!ok)throw Error(msg)};
 ck(!contrasts(m,synth(m,[iso,iso])).primary_60cz_nonconformal,"conformal control");
 const strong=iso.map(M=>M.map(row=>[...row]));strong[2][1][1]-=.40;ck(contrasts(m,synth(m,[strong,strong])).primary_60cz_nonconformal,"strong anisotropy");
 let rejected=false;try{const c=synth(m,[iso,iso]);delete c[m.order[0].name];contrasts(m,c)}catch{rejected=true}ck(rejected,"invalid roster");
 const p=power(m,pilot.pooled);ck(JSON.stringify(p)===JSON.stringify(receipt.synthetic_power),"power replay");result={controls:3,power:p};
}else if(mode==="analyze"&&input&&out){result=contrasts(m,JSON.parse(readFileSync(input,"utf8")));writeFileSync(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"});}else throw Error("preflight or analyze COUNTS OUT");console.log(JSON.stringify(result,null,2));
