'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const stringify=x=>JSON.stringify(x,(_,v)=>typeof v==='bigint'?String(v):v)+'\n';
function atomic(p,s){
 const tmp=p+'.'+crypto.randomUUID()+'.tmp';
 fs.writeFileSync(tmp,s,{flag:'wx'});
 fs.renameSync(tmp,p);
}
function load(dir,id){
 if(!/^[a-f0-9]{64}$/.test(id))throw Error('invalid digest');
 const data=fs.readFileSync(path.join(dir,id+'.json'));
 if(hash(data)!==id)throw Error('corrupted cache '+id);
 return JSON.parse(data);
}
function save(dir,key,build){
 fs.mkdirSync(dir,{recursive:true});
 const file=path.join(dir,key+'.sha256');
 if(fs.existsSync(file)){
  const id=fs.readFileSync(file,'utf8').trim();
  return {id,data:load(dir,id)};
 }
 const raw=stringify(build()),id=hash(raw);
 atomic(path.join(dir,id+'.json'),raw);
 atomic(file,id+'\n');
 return {id,data:JSON.parse(raw)};
}
const version=hash(['cache','interval'].map(n=>fs.readFileSync(path.join(__dirname,n+'.cjs'),'utf8').replaceAll('\r','')).join('\n'));
function cache(limit,digits,dir,context){
 const ctx=context(digits), {R,log,times,div,sqrtInt}=ctx;
 const block=65536,ids=[];
 // Sieve each interval by the primes up to its square root. Insert powers separately.
 for(let start=0;start<=limit;start+=block){
  const end=start+block;
  const {id,data}=save(dir,'atoms-'+version+'-'+digits+'-'+start,()=>{
   const mark=new Uint8Array(block),powers=new Map();
   const small=new Uint8Array(Math.ceil(Math.sqrt(end))+1);
   for(let p=2;p*p<end;p++)if(!small[p]){
    for(let n=p*p;n<small.length;n+=p)small[n]=1;
    for(let n=Math.max(p*p,Math.ceil(start/p)*p);n<end;n+=p)mark[n-start]=1;
    for(let n=p*p,m=2;n<end;n*=p,m++)if(n>=start)powers.set(n,[p,m]);
   }
   const rows=[];
   for(let n=Math.max(2,start);n<end;n++){
    if(mark[n-start]&&!powers.has(n))continue;
    const [p,m]=powers.get(n)||[n,1],lp=log(R(p)),root=sqrtInt(n);
    rows.push([n,p,m,lp,times(lp,m),root,div(lp,root)]);
   }
   return {version,start,end,digits,rows};
  });
  if(data.start!==start||data.end!==end||data.version!==version||data.digits!==digits)throw Error('cache key');
  ids.push(id);
 }
 return {root:hash(stringify(ids)),*stream(){
  for(const id of ids)for(const [n,p,m,lp,x,root,w] of load(dir,id).rows){
   if(n>limit)return;
   yield {n,p,m,x:x.map(BigInt),root:root.map(BigInt),w:w.map(BigInt)};
  }
 }};
}
module.exports=Object.assign(cache,{save,hash,stringify,load,atomic});
