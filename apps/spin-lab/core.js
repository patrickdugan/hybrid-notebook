"use strict";
const D=require("../quantum-debugger/core");
const SCHEMA="hybrid-spin-lab-v1",FIELD_DEN=1000;
const ANGLES=[{id:"-90",c:0,s:-1,d:1},{id:"-53.13",c:3,s:-4,d:5},{id:"-36.87",c:4,s:-3,d:5},{id:"0",c:1,s:0,d:1},{id:"+36.87",c:4,s:3,d:5},{id:"+53.13",c:3,s:4,d:5},{id:"+90",c:0,s:1,d:1}];
const DEFAULT_FIELDS=[0,250,500,750,1000,1250,1500,2000,3000];
function need(x,m){if(!x)throw Error(m)}
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){const t=a%b;a=b;b=t}return a}
function rational(a,b){need(b>0n,"denominator");const g=gcd(a,b);return {num:String(a/g),den:String(b/g)}}
function value(x){return Number(x.num)/Number(x.den)}
function lt(a,b){return BigInt(a.num)*BigInt(b.den)<BigInt(b.num)*BigInt(a.den)}
function label(n,terms){const p=Array(n).fill("I");for(const [q,a] of terms)p[n-1-q]=a;return p.join("")}
function bonds(n,boundary){const b=Array.from({length:n-1},(_,i)=>[i,i+1]);if(boundary==="ring")b.push([0,n-1]);return b}
function options(opt={}){
 const n=opt.n??8,boundary=opt.boundary??"open",engine=opt.engine??"fresh",batch=opt.batch??5,maxWork=opt.maxWork??24000000,fields=opt.fields??DEFAULT_FIELDS;
 need(Number.isInteger(n)&&n>=3&&n<=12,"qubits must be 3..12");need(["open","ring"].includes(boundary),"boundary must be open or ring");
 need(["fresh","orbit","state","auto"].includes(engine),"unknown exact engine");need(Number.isInteger(batch)&&batch>=1&&batch<=512,"invalid batch");
 need(Number.isSafeInteger(maxWork)&&maxWork>0,"invalid per-state max work");need(Array.isArray(fields)&&fields.length>=1&&fields.length<=101&&fields.every(x=>Number.isInteger(x)&&x>=0&&x<=10000)&&new Set(fields).size===fields.length,"fields: unique integer thousandths in 0..10000");
 return {n,boundary,engine,batch,maxWork,fields:[...fields].sort((a,b)=>a-b)};
}
function roster(n,boundary){
 const o=[],add=(axis,i,j)=>o.push({id:axis+" "+i+(j===undefined?"":"-"+j),pauli:label(n,j===undefined?[[i,axis]]:[[i,axis[0]],[j,axis[1]]])});
 for(let i=0;i<n;i++){add("X",i);add("Z",i)}
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)add("ZZ",i,j);
 for(const [i,j] of bonds(n,boundary)){add("XX",i,j);add("YY",i,j)}
 return o;
}
function experiment(opt,a,b){
 const n=opt.n,gs=[],put=(terms,c,s,d)=>gs.push({pauli:label(n,terms),c,s,d});
 let id,kind,angles;
 if(a===null){id="polarized-z";kind="product-z";angles=null;put([[0,"Z"]],1,0,1)}
 else{
  id="zz:"+a.id+"|x:"+b.id;kind="one-layer";angles={zz:a,x:b};
  for(let i=0;i<n;i++)put([[i,"Y"]],0,1,1);
  if(a.s!==0)for(const [i,j] of bonds(n,opt.boundary))put([[i,"Z"],[j,"Z"]],a.c,a.s,a.d);
  if(b.s!==0)for(let i=0;i<n;i++)put([[i,"X"]],b.c,b.s,b.d);
 }
 const exp=D.normalize({schema:D.ES,title:"Spin lab "+id,circuit:{qubits:n,initialState:"zero",gates:gs},observables:roster(n,opt.boundary)});
 return {id,kind,angles,experiment:exp};
}
function readCandidate(opt,x){
 const ref=D.reference(x.experiment,opt),n=opt.n,den=BigInt(ref.denominator),m=new Map(x.experiment.observables.map((o,i)=>[o.id,BigInt(ref.numerators[i])]));
 const sum=keys=>keys.reduce((s,k)=>{need(m.has(k),"missing "+k);return s+m.get(k)},0n);
 const sx=sum(Array.from({length:n},(_,i)=>"X "+i)),sz=sum(Array.from({length:n},(_,i)=>"Z "+i));
 const b=bonds(n,opt.boundary),zz=sum(b.map(([i,j])=>"ZZ "+i+"-"+j)),xx=sum(b.map(([i,j])=>"XX "+i+"-"+j)),yy=sum(b.map(([i,j])=>"YY "+i+"-"+j));
 const allZZ=sum([...m.keys()].filter(k=>k.startsWith("ZZ ")));
 // <(sum Z_i / n)^2> includes n diagonal I terms.
 const mz2=rational(BigInt(n)*den+2n*allZZ,BigInt(n*n)*den);
 need(BigInt(mz2.num)>=0n&&BigInt(mz2.num)<=BigInt(mz2.den),"magnetization square bounds");
 return {...x,reference:ref,components:{sumX:String(sx),sumZ:String(sz),bondZZ:String(zz),bondXX:String(xx),bondYY:String(yy),denominator:String(den)},metrics:{mx:rational(sx,BigInt(n)*den),mz:rational(sz,BigInt(n)*den),mz2,nearestZZ:rational(zz,BigInt(b.length)*den),nearestXX:rational(xx,BigInt(b.length)*den),nearestYY:rational(yy,BigInt(b.length)*den)}};
}
function energy(x,h){
 const c=x.components;return rational(-BigInt(FIELD_DEN)*BigInt(c.bondZZ)-BigInt(h)*BigInt(c.sumX),BigInt(FIELD_DEN)*BigInt(c.denominator));
}
function bestAt(candidates,h,n,bondCount){
 let best=null,ansatz=null;
 for(const x of candidates){
  const E=energy(x,h);if(!best||lt(E,best.energy))best={candidate:x.id,kind:x.kind,energy:E,metrics:x.metrics};
  if(x.kind==="one-layer"&&(!ansatz||lt(E,ansatz.energy)))ansatz={candidate:x.id,energy:E};
 }
 const plus=rational(-BigInt(h*n),BigInt(FIELD_DEN)),polarized=rational(-BigInt(bondCount),1n),product=lt(plus,polarized)?plus:polarized;
 // Uniform pure product |theta> on each site: optimize -b(1-m_x^2)-h*n*m_x.
 // At saturation m_x=1. This is a stronger analytic trial, not a grid circuit.
 const F=BigInt(FIELD_DEN),B=BigInt(bondCount),hn=BigInt(h)*BigInt(n);
 const saturated=hn>=2n*B*F;
 const uniformProductMx=saturated?rational(1n,1n):rational(hn,2n*B*F);
 const uniformProductEnergy=saturated?plus:rational(-4n*B*B*F*F-hn*hn,4n*B*F*F);
 const gap=rational(BigInt(product.num)*BigInt(best.energy.den)-BigInt(best.energy.num)*BigInt(product.den),BigInt(product.den)*BigInt(best.energy.den));
 return {fieldMilli:h,best,ansatz,productEnergy:product,uniformProductEnergy,uniformProductMx,productImprovement:gap,energyPerSite:value(best.energy)/n};
}
function sweep(candidates,fields,n,bondCount){return fields.map(h=>bestAt(candidates,h,n,bondCount))}
function run(raw={}){
 const opt=options(raw),grid=[];
 for(const a of ANGLES)for(const b of ANGLES)grid.push(experiment(opt,a,b));
 grid.push(experiment(opt,null,null));
 const candidates=grid.map(x=>readCandidate(opt,x));
 const b=bonds(opt.n,opt.boundary),rows=sweep(candidates,opt.fields,opt.n,b.length),sum=k=>candidates.reduce((s,x)=>s+x.reference[k],0);
 return {schema:SCHEMA,model:"Ferromagnetic transverse-field Ising chain, J=1",options:opt,bonds:b,angleGrid:ANGLES,candidates,fields:rows,summary:{states:candidates.length,observablesPerState:candidates[0].experiment.observables.length,exactExpectations:candidates.length*candidates[0].experiment.observables.length,fieldPoints:rows.length,energyEvaluations:rows.length*candidates.length,work:sum("work"),fullStateWork:sum("fullStateWork"),statePurchases:sum("statePurchases"),demandPurchases:sum("demandPurchases"),cacheHits:sum("cacheHits")},limitations:"Finite one-layer rational-angle grid plus a polarized product state; no global variational optimizer or thermodynamic-limit claim. Each circuit is evaluated independently. Changing the field only reweights exact components; no cross-circuit cache sharing. Exact arithmetic is restricted to the parent engine's coefficient and integer domain."};
}
function correlations(x,n){
 const m=new Map(x.experiment.observables.map((o,i)=>[o.id,Number(x.reference.numerators[i])/Number(x.reference.denominator)]));
 return Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>{const z=i===j?1:m.get("ZZ "+Math.min(i,j)+"-"+Math.max(i,j));return {zz:z,connected:z-m.get("Z "+i)*m.get("Z "+j)}}));
}
module.exports={SCHEMA,ANGLES,DEFAULT_FIELDS,options,bonds,roster,experiment,readCandidate,energy,bestAt,sweep,run,correlations,rational,value,lt};
