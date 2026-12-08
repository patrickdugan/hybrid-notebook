'use strict';
// Exact original TG-11 workload slices, original IX forward oracle.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const kp=process.env.TG21_KERNEL||path.join(__dirname,'../../ix48_lifetime_admission/kernel.js');
const wp=path.join(__dirname,'../tg11/workloads.js');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
if(sha(kp)!=='e3113aca63c0073dea65e0f6be49f5766c4fcccc576f9f67e39c3b508123a14e'||sha(wp)!=='2fde6304bf4c52daf72d9580b3a980f291663f4cb2a367cc0d83fc3df1f1bf44')throw Error('source pin');
const K=require(kp),groups=require(wp)(K),out=process.argv[2]||'fixtures';fs.mkdirSync(out,{recursive:true});
function encode(d,qs,epoch,seq,f){const n=qs.length,body=(n+(f?1:0))*d,b=Buffer.alloc(24+body);b.write('TG21',0,'ascii');b[4]=1;b[5]=1;b[6]=f?1:0;b.writeUInt16LE(d,8);b.writeUInt16LE(n,10);b.writeUInt32LE(epoch,12);b.writeUInt32LE(seq,16);b.writeUInt32LE(body,20);let off=24;for(const v of (f?[f,...qs]:qs)){K.ok(v.length===d,'dimension');for(const x of v){K.ok(Number.isInteger(x)&&x>=-31&&x<=31,'input bound');b.writeInt8(x,off++);}}return b;}
const B={};let basisText='';for(const d of [128,512,1024]){B[d]=K.basis(d);K.ok(2*K.kbound(d,31,31)<2**53,'original Number bound');for(let i=0;i<d;i++)basisText+=[d,i,B[d].m[i],B[d].r[i]].join(' ')+'\n';}fs.writeFileSync(path.join(out,'basis.tsv'),basisText);
const manifest=['study\tid\td\tshape\tseed\tbatches\tqueries\tepochs\tbytes\trequestSHA256\tresultSHA256'];
for(const g of groups)for(const c of g.cases){const key=g.study+'-'+c.id,it=g.stream(c),frames=[],answers=[];let seq=0,epoch=0,previous=null,queries=0,bytes=0,e;while((e=it.next())){let update=!previous||e.f.some((x,i)=>x!==previous[i]);K.ok(update===(seq===0||e.delta.length>0),'exact operator change');if(update){epoch++;previous=e.f.slice();}seq++;const frame=encode(c.d,e.batch.map(q=>q.h),epoch,seq,update?e.f:null),size=Buffer.alloc(4);size.writeUInt32LE(frame.length);frames.push(size,frame);bytes+=frame.length;for(const q of e.batch){const a=K.forward(e.f,q.h,e.fn,q.hn,B[c.d]);answers.push([a[0],a[1],q.D].join(' '));queries++;}}
K.ok(seq===c.E&&queries===c.E*c.B,'roster');const req=path.join(out,key+'.req'),res=path.join(out,key+'.ref');fs.writeFileSync(req,Buffer.concat(frames));fs.writeFileSync(res,answers.join('\n')+'\n');manifest.push([g.study,c.id,c.d,c.shape,c.seed,seq,queries,epoch,bytes,sha(req),sha(res)].join('\t'));}
fs.writeFileSync(path.join(out,'manifest.tsv'),manifest.join('\n')+'\n');
