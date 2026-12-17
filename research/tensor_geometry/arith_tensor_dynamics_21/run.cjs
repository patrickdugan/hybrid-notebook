'use strict';
const fs=require('node:fs'),path=require('node:path');
const {save,hash,stringify}=require('./cache.cjs');
const version=hash(['cache','interval','coefficients','smoother','finite','run'].map(n=>fs.readFileSync(path.join(__dirname,n+'.cjs'),'utf8').replaceAll('\r','')).join('\n'));
function campaign(T,first,target,dir,mesh=64){
 if(![16,32,64,128,256,512].includes(mesh))throw Error('mesh must be dyadic in 16..512');
 if(!Number.isInteger(target)||target<1||target>23)throw Error('requested trace accuracy outside 1..23 decimals');
 const accuracy=target+3;
 let digits=Math.max(32,accuracy+13),K=first;
 for(;;){
  if(digits>40||K>131072)throw Error('budget exhausted');
  const goal=10n**BigInt(digits-accuracy),tag=[version,T,K,digits,target].join('-');
  let c;
  try{
   c=save(dir,'coeff-'+tag,()=>require('./coefficients.cjs')(T,K,digits,goal,dir));
  }catch(e){
   if(e.message!=='increase lattice precision')throw e;
   digits+=2;continue;
  }
  console.error('coefficients',T,K,c.id);
  const s=save(dir,'smooth-'+tag+'-'+mesh,()=>require('./smoother.cjs')(c.data,mesh));
  const tail=s.data.tailRows.at(-1);
  console.error('smoother',T,K,s.id,tail.traceUpper,digits);
  const f=save(dir,'finite-'+tag+'-'+mesh,()=>require('./finite.cjs')(s.data));
  const {primePowers,atomRoot,blocked,scale,checks}=c.data;
  const receipt={T,K,mesh,digits,target,scale,version,primePowers,atomRoot,blocked,
   coefficients:c.id,smoother:s.id,finite:f.id,tail,checks:[checks,s.data.checks,f.data.checks],rows:f.data.rows};
  save(dir,'result-'+tag+'-'+mesh,()=>receipt);
  if(BigInt(tail.traceUpper)<=10n**BigInt(digits-target))return receipt;
  K*=2;
 }
}
if(require.main===module){
 const [dir,t,k,goal,m='64']=process.argv.slice(2);
 const start=process.hrtime.bigint();
 const r=campaign(+t,+k,+goal,dir,+m);
 console.error('benchmark',JSON.stringify({T:r.T,K:r.K,node:process.version,wallMs:Number((process.hrtime.bigint()-start)/1000000n),...process.resourceUsage()}));
 process.stdout.write(stringify(r));
}
module.exports=campaign;
