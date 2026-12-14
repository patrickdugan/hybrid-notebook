'use strict';
// ATD-15: exact fraction-free Toeplitz prediction certificate.
// A positive leading-prediction pivot is equivalent to the next Sylvester test.
function certMain(sample){
 const S=BigInt(sample.scale),Q=10n**16n,U=S/Q;
 let checks=0;const ck=(b,s)=>{if(!b)throw Error(s);checks++;};
 const abs=x=>x<0n?-x:x,max=(a,b)=>a>b?a:b,min=(a,b)=>a<b?a:b;
 const fl=(a,b)=>a>=0n?a/b:-((-a+b-1n)/b),ce=(a,b)=>-fl(-a,b);
 function prediction(t,save=false){
  const N=t.length;
  let D0=1n,D1=t[0],A=[],signs=D1>0n?'+':D1<0n?'-':'0',minE=null,maxBits=0,exactDivisions=0;
  const pivots=[];
  function observe(m){const E=fl(D1*Q,D0);minE=minE===null?E:min(minE,E);maxBits=max(maxBits,BigInt(abs(D1).toString(2).length));if(save)pivots.push({n:m,det_bits:abs(D1).toString(2).length,prediction_energy_units:fl(D1*Q,D0)});}
  if(D1<=0n)return {passed:false,firstFailure:1,signs};
  observe(1);
  for(let m=1;m<N;m++){
   let K=-t[m]*D0;for(let j=1;j<m;j++)K-=A[j-1]*t[m-j];
   // det T_(m+1) = (det T_m^2 - K^2)/det T_(m-1).
   const z=(D1-K)*(D1+K);
   if(z%D0!==0n)throw Error('nonexact determinant recurrence at '+m);
   exactDivisions++;
   const D2=z/D0;
   signs+=D2>0n?'+':D2<0n?'-':'0';
   if(D2<=0n)return {passed:false,firstFailure:m+1,signs,exactDivisions};
   if(m<N-1){
    const B=Array(m);
    for(let j=1;j<m;j++){
     const v=D1*A[j-1]+K*A[m-j-1];
     if(v%D0!==0n)throw Error('nonexact predictor recurrence');
     exactDivisions++;B[j-1]=v/D0;
    }
    B[m-1]=K;A=B;
   }
   D0=D1;D1=D2;observe(m+1);
  }
  return {passed:true,signs,small_exact_determinant:save?null:D1,determinant_bits:abs(D1).toString(2).length,min_prediction_energy_scaled_twice:minE,max_det_bits:maxBits,exactDivisions,pivots};
 }
 function bareiss(t){
  const n=t.length,A=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>t[Math.abs(i-j)])),d=[];let prev=1n;
  for(let k=0;k<n;k++){
   const p=A[k][k];d.push(p);
   if(!p)break;
   for(let i=k+1;i<n;i++)for(let j=i;j<n;j++){const x=A[i][j]*p-A[i][k]*A[k][j];ck(x%prev===0n,'Bareiss crosscheck division');A[i][j]=A[j][i]=x/prev;}prev=p;
  }
  return d;
 }
 for(const t of [[5n,2n,1n,0n,-1n],[7n,1n,-2n,0n,1n,1n],[1n,2n,0n],[2n,2n]]){
  const d=bareiss(t),p=prediction(t),first=d.findIndex(x=>x<=0n);
  ck(p.passed===(first<0),'small exact Sylvester comparison');
  if(first>=0)ck(p.firstFailure===first+1,'first failure index');
  else ck(p.small_exact_determinant===d.at(-1),'exact last determinant');
 }
 // Exhaust small signed Toeplitz inputs, including singular and indefinite cases.
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++){
  const t=[3n,BigInt(a),BigInt(b),BigInt(c)],d=bareiss(t),p=prediction(t),first=d.findIndex(x=>x<=0n);
  ck(p.passed===(first<0),'exhaustive small Sylvester agreement');
  if(first>=0)ck(p.firstFailure===first+1,'exhaustive first failure agreement');
  else ck(p.small_exact_determinant===d.at(-1),'exhaustive exact determinant agreement');
 }
 ck(sample.schema==='ATD-15-sampler/v1'&&sample.step_denominator===64&&sample.B.length===769,'sample contract');
 const rows=[];
 for(const stride of [2,1]){
  const t=[],err=[];
  for(let j=0;j<sample.B.length;j+=stride){const lo=fl(BigInt(sample.B[j][0]),U),hi=ce(BigInt(sample.B[j][1]),U),m=fl(lo+hi,2n);t.push(m);err.push(max(m-lo,hi-m));}
  // A uniform row-norm envelope for every leading section.
  const N=t.length;let row=0n;for(let i=0;i<N;i++){let s=0n;for(let j=0;j<N;j++)s+=err[Math.abs(i-j)];row=max(row,s);}
  // Certify a strictly positive lower bound; try smaller shift if needed.
  let chosen=null;
  const attempts=[];
  for(const lower of [1000000n,10000n,0n]){
   const a=t.slice();a[0]-=row+lower;
   const r=prediction(a,true);attempts.push({lower_units:lower,passed:r.passed,firstFailure:r.firstFailure??null});
   if(r.passed){chosen={lower_units:lower,...r};break;}
  }
  ck(chosen!==null,'certified positive mesh');
  rows.push({stride,step_denominator:64,N,horizon:12,quantization_scale:Q,centers:t,error_units:err,row_error_units:row,attempts,certificate:chosen});
 }
 return {schema:'ATD-15-toeplitz/v1',checks,scale:S,rows,scope:'Exact fraction-free Levinson/Sylvester positivity of full arithmetic Toeplitz matrices and every leading principal submatrix, with interval row-error allowance.'};
}
function serializeCert(v){return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x,2)+'\n';}
if(typeof module!=='undefined'&&typeof require!=='undefined'&&require.main===module){const fs=require('fs');process.stdout.write(serializeCert(certMain(JSON.parse(fs.readFileSync(__dirname+'/samples.json','utf8')))));}
