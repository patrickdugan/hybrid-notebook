'use strict';
// Weighted negative-trace bound for the FULL smoothed sampled matrix,
// using the low-rank Fourier tail rather than n times its entrywise error.
function run(input,cert){
 let checks=0;const ck=(v,s)=>{if(!v)throw Error(s);checks++;};
 ck(input.schema==='ATD-18-smoother/v1'&&cert.schema==='ATD-18-positivity/v1','receipt contracts');
 const S=BigInt(input.scale),Q=BigInt(cert.scale);ck(S%Q===0n,'lattice scales');
 const point=BigInt(input.tailRows.at(-1).pointUpper),alias=5n*BigInt(input.aliasTrace),rows=[];
 for(const p of cert.rows){
  const m=BigInt(p.meshDenominator),n=BigInt(p.periodicDimension);
  ck(p.certificate.passed&&n===12n*m+1n,'certified finite periodic section');
  const shift=BigInt(p.correction)*(S/Q),sum=shift+point+alias;
  // Delta n = 12 + 1/m.  Each sampled Fourier mode has norm^2 n.
  // The sampled cosh alias term costs at most n*5*eta.
  const upper=(n*sum+m-1n)/m;
  rows.push({meshDenominator:m,n,diagonalCorrection:shift,fourierPointTail:point,aliasPerNode:alias,weightedNegativeTraceUpper:upper});
 }
 return {schema:'ATD-18-finite/v1',checks,scale:S,T:12,rows,scope:'Upper bounds on Delta Tr(M_full)_-, not exact inertia or strict positivity of the full infinite smoothed sample matrix.'};
}
const serialize=v=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs'),read=p=>JSON.parse(fs.readFileSync(__dirname+'/'+p,'utf8'));process.stdout.write(serialize(run(read('smoother.json'),read('positivity.json'))));}
