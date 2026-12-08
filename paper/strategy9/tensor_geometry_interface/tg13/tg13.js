'use strict';
// Synthetic generic signed-shift observable rank-two certificates.
const K=require(process.env.TG13_KERNEL||'../../ix48_lifetime_admission/kernel');
const {S,ab,ok,basis,conv,forward,full,coordinate,serve,nz,kscore,kbound,rng,indices}=K;
const {createHash}=require('node:crypto');
const SHAPES=['dense2','sparse2','rational2','proportional','full','latefail','mixed','repeat'];
const ARMS=['forward','guard','memo','eager','lazy','declared_exact','declared_bound','discover_exact','discover_bound'];
const SEEDS=[130801,130802], DIMS=[128,512], NQ=6, NB=8;
const mass=h=>h.reduce((s,x)=>s+BigInt(Math.abs(x)),0n);
const gcd=(a,b)=>{while(b){const t=a%b;a=b;b=t;}return a;};
function stream(d,seed,shape){
 const r=rng(seed+100*d+SHAPES.indexOf(shape)),val=()=>1+r(7),v=()=>r(2)?val():-val();
 const J=[0,1,2,...indices(d-3,d/16-3,r).map(x=>x+3)];let f,old=null;
 function gen(sp){let h=Array(d).fill(0);for(const j of sp?J:indices(d,d,r))h[j]=v();return h;}
 return Array.from({length:NB},(_,t)=>{
  const kind=shape==='mixed'?['dense2','full','proportional','latefail'][t%4]:shape;
  const reset=t===0||shape==='rational2'||shape==='latefail'||shape==='mixed'&&t%2===0;
  if(reset){f=gen(shape==='sparse2').map(x=>2*x);old=null;}
  let h,hint=null;
  if(kind==='proportional'||kind==='repeat'){
   if(kind==='proportional'||!old)old=gen(true);h=[1,-1,2,-3,3,4].map(s=>old.map(x=>s*x));hint=[0];
  }else if(kind==='full'){
   h=Array.from({length:NQ},()=>gen(false));for(let i=0;i<3;i++)for(let j=0;j<3;j++)h[i][j]=+(i===j);
  }else{
   const a=gen(kind==='sparse2'),b=gen(kind==='sparse2');a[0]=1;a[1]=0;b[0]=0;b[1]=1;
   const w=kind==='rational2'?[[2,0],[0,3],[1,1],[1,-1],[3,-2],[-1,0]]:[[1,0],[0,1],[1,1],[1,-1],[2,-1],[-1,2]];
   h=w.map(([u,v])=>a.map((x,j)=>u*x+v*b[j]));
   if(kind==='latefail')h[NQ-1][d-1]++;else hint=[0,1];
  }
  const eta=mass(f);return {reset,f:f.slice(),fn:nz(f),eta,hint,qs:h.map(h=>({h,hn:nz(h),hm:mass(h),D:2n*S*eta*mass(h)}))};
 });
}
function scale(z,a,b){if(!a.hn.length)return z;const u=BigInt(a.hn[0][1]),v=BigInt(b.hn[0][1]),den=ab(u),n=z[0]*v,r=z[1]*ab(v);ok(n%u===0n&&r%den===0n,'proportional divide');return [n/u,r/den];}
function prop(a,b,c){if(a.hn.length!==b.hn.length)return false;if(!a.hn.length)return true;const u=a.hn[0][1],v=b.hn[0][1];for(let i=0;i<a.hn.length;i++){c.guardVisits++;let [j,x]=a.hn[i],[k,y]=b.hn[i];if(j!==k||x*v!==y*u)return false;}return true;}
function key(q,c){let g=0;for(const [,x] of q.hn){g=gcd(g,Math.abs(x));c.keyVisits++;}if(!g)return 'zero';g*=Math.sign(q.hn[0][1]);return q.hn.map(([i,x])=>i+':'+x/g).join(',');}
function groups(qs,c){let out=[];for(let i=0;i<qs.length;i++){let g=out.find(g=>prop(g.q,qs[i],c));if(!g){g={q:qs[i],items:[]};out.push(g);}g.items.push(i);}return out;}
// Derive a two-column minor, then check every row against it in exact integer arithmetic.
function cert(qs,hint,c){
 const d=qs[0].h.length;let i=hint?hint[0]:qs.findIndex(q=>q.hn.length);
 if(i===-1)return {ids:[],D:1,weights:qs.map(()=>[0,0])};
 if(i===undefined||!qs[i]||!qs[i].hn.length)return null;
 const a=qs[i].h,p=qs[i].hn[0][0];let j=-1,k=-1,D=0;
 const others=hint?(hint.length===2?[hint[1]]:[]):qs.map((_,t)=>t).filter(t=>t!==i);
 for(const t of others){if(t===i||!qs[t])return null;const b=qs[t].h;
  for(let l=0;l<d;l++){c.pivotVisits++;const z=a[p]*b[l]-a[l]*b[p];if(z){j=t;k=l;D=z;break;}}
  if(j>=0)break;
 }
 if(hint&&hint.length===2&&j<0)return null;
 const b=j>=0?qs[j].h:null,sgn=Math.sign(j>=0?D:a[p]);D=Math.abs(j>=0?D:a[p]);
 const w=[];
 for(const q of qs){let u=sgn*(b?q.h[p]*b[k]-q.h[k]*b[p]:q.h[p]),v=b?sgn*(a[p]*q.h[k]-a[k]*q.h[p]):0;
  for(let l=0;l<d;l++){c.certVisits++;if(D*q.h[l]!==u*a[l]+(b?v*b[l]:0))return null;}
  w.push([u,v]);
 }
 return {ids:j>=0?[i,j]:[i],D,weights:w};
}
function dot(z,b){let v=0n,r=0n;for(let j=0;j<z.length;j++)if(z[j]){const x=BigInt(z[j]);v+=x*b.m[j];r+=ab(x)*b.r[j];}return [v,r];}
function ceildiv(x,d){return (x+d-1n)/d;}
function decode(qs,e,b,C,mode,c){const {ids,D,weights}=C,den=BigInt(D),d=qs[0].h.length;
 const zv=ids.map(i=>{c.conv++;return conv(e.f,qs[i].h,e.fn,qs[i].hn,false)}),r=zv.map(z=>dot(z,b));
 const out=[];
 for(let i=0;i<qs.length;i++){
  const found=ids.indexOf(i);if(found>=0){out.push(r[found]);continue;}
  const [un,vn]=weights[i],u=BigInt(un),v=BigInt(vn),num=u*(r[0]?.[0]||0n)+v*(r[1]?.[0]||0n);
  ok(num%den===0n,'midpoint division');const m=num/den;let R=0n;
  if(mode.endsWith('_exact')){
   for(let j=0;j<d;j++){let n=un*(zv[0]?.[j]||0)+vn*(zv[1]?.[j]||0);c.radiusVisits++;ok(Number.isSafeInteger(n)&&n%D===0,'coefficient division');R+=BigInt(Math.abs(n/D))*b.r[j];}
  }else{
   const T=ceildiv(ab(u)*(r[0]?.[1]||0n)+ab(v)*(r[1]?.[1]||0n),den),G=e.eta*qs[i].hm*b.R;R=T<G?T:G;c.boundClamps+=G<T?1:0;
  }
  out.push([m,R]);c.reconstructed++;
 }
 return out;
}
function wide(d){return d<=16?9*d*d+2*d:3*wide(d/2)+32*d;}
const Bquote=(d,k)=>(3*k*d+d<=kscore(d)+3*d?9*k*d+d:wide(d)+6*d)+6*d+2*k;
function stats(){return {conv:0,full:0,coords:0,coordTerms:0,keyVisits:0,guardVisits:0,pivotVisits:0,certVisits:0,radiusVisits:0,reconstructed:0,rank0:0,rank1:0,rank2:0,rejected:0,noHint:0,memoHits:0,planVisits:0,boundClamps:0};}
function solve(d,seed,shape,arm){const t=process.hrtime.bigint(),cpu=process.cpuUsage(),b=basis(d),events=stream(d,seed,shape),out=[],c=stats();let z=null,cache=new Map(),memo=new Map();
 ok(2*kbound(d,14,35)<2**53,'narrow convolution');
 for(const e of events){if(e.reset){z=null;cache.clear();memo.clear();}const {f,fn,eta,qs,hint}=e;
  const direct=q=>{c.conv++;return forward(f,q.h,fn,q.hn,b);};
  const guarded=()=>{const out=[];for(const g of groups(qs,c)){const a=direct(g.q);for(const i of g.items)out[i]=scale(a,g.q,qs[i]);}return out;};
  let rs;
  if(arm==='forward')rs=qs.map(direct);
  else if(arm==='guard')rs=guarded();
  else if(arm==='memo'){rs=qs.map(q=>{const k=key(q,c);if(memo.has(k)){c.memoHits++;const p=memo.get(k);return scale(p.a,p.q,q);}const a=direct(q);memo.set(k,{a,q});return a;});}
  else if(arm==='eager'||arm==='lazy'){
   if(!z){let missing=new Set();if(arm==='lazy')for(const q of qs)for(const [j] of q.hn){c.planVisits++;if(!cache.has(j))missing.add(j);}
    if(arm==='eager'||Bquote(d,fn.length)<=(9*fn.length+1)*missing.size){z=full(f,b);cache.clear();c.full++;}
    else for(const j of missing){cache.set(j,coordinate(fn,j,b));c.coords++;c.coordTerms+=fn.length;}}
   rs=qs.map(q=>serve(q.hn,z||cache,(a,j)=>z?a[j]:a.get(j),eta,q.hm,b));
  }else{
   const declared=arm.startsWith('declared');const C=declared&&!hint?null:cert(qs,declared?hint:null,c);
   if(C){c['rank'+C.ids.length]++;rs=decode(qs,e,b,C,arm,c);}
   else{if(declared&&!hint)c.noHint++;else c.rejected++;rs=guarded();}
  }
  for(let i=0;i<qs.length;i++){const [v,r]=rs[i],D=qs[i].D;ok(r>=0n&&200n*r<=D,'radius limit');out.push([v,r,D]);}
 }
 const ns=Number(process.hrtime.bigint()-t),u=process.cpuUsage(cpu);return {out,c,ns,cpu:u.user+u.system};}
function verify(ref,res,arm){ok(ref.length===res.length,'result length');let exact=0,zero=0,ratioSum=0,maxRatio=0,loose=0;for(let i=0;i<ref.length;i++){const [v,r,D]=ref[i],[w,s,E]=res[i];ok(v===w&&D===E&&s>=r&&200n*s<=D,'interval '+arm+' '+i);if(s===r)exact++;else loose++;if(!r)zero++;else{const ratio=Number(s)/Number(r);ratioSum+=ratio;maxRatio=Math.max(maxRatio,ratio);}if(arm==='forward'||arm==='guard'||arm==='memo'||arm.endsWith('_exact'))ok(s===r,'tight radius');}return {exact,zero,loose,ratioSum,maxRatio};}
function timing(d,reps){const rows=[];for(const seed of SEEDS)for(const shape of SHAPES){const ref=solve(d,seed,shape,'forward').out,rec={};for(let rep=0;rep<reps;rep++){let order=ARMS.slice(),r=rng(seed+d+rep+19*SHAPES.indexOf(shape));for(let j=order.length-1;j>0;j--){const i=r(j+1);[order[i],order[j]]=[order[j],order[i]];}for(const arm of order){const x=solve(d,seed,shape,arm),v=verify(ref,x.out,arm),hash=createHash('sha256').update(JSON.stringify(x.out,(_,x)=>typeof x==='bigint'?String(x):x)).digest('hex');const det={c:x.c,v,hash};const a=rec[arm]||(rec[arm]={ns:[],cpu:[],det});ok(JSON.stringify(det)===JSON.stringify(a.det),'repeat');a.ns.push(x.ns);a.cpu.push(x.cpu);}}rows.push({d,seed,shape,q:ref.length,rec});}return {schema:'tg13-timing-v1',d,reps,rows};}
// Independent schoolbook negacyclic oracle; zero, signed, rational, permutation and rejection controls.
function school(f,h){const d=f.length,z=Array(d).fill(0);for(let i=0;i<d;i++)for(let j=0;j<d;j++){const t=i+j;z[t%d]+=(t<d?1:-1)*f[i]*h[j];}return z;}
function theory(){let cases=0,coeffChecks=0,intervalChecks=0,rejections=0,rankCounts=[0,0,0],permutations=0;const d=16,b=basis(d),rr=rng(130913);
 for(let t=0;t<128;t++){const a=Array.from({length:d},()=>rr(7)-3),x=Array.from({length:d},()=>rr(7)-3);a[0]=1;a[1]=0;x[0]=0;x[1]=1;const f=Array.from({length:d},()=>rr(7)-3),kind=t%4;
  let h=kind===0?Array.from({length:6},()=>Array(d).fill(0)):kind===1?[0,-2,1,3,-1,2].map(s=>a.map(v=>s*v)):[[2,0],[0,3],[1,1],[1,-1],[-2,3],[3,-1]].map(([u,v])=>a.map((y,i)=>u*y+v*x[i]));
  if(kind===3)h[5][d-1]++;
  for(let k=0;k<6;k++){const H=h.slice(k).concat(h.slice(0,k)),qs=H.map(h=>({h,hn:nz(h),hm:mass(h),D:2n*S*mass(f)*mass(h)})),c=stats(),C=cert(qs,null,c);permutations++;
   if(kind===3){ok(!C,'reject rank3');rejections++;continue;}
   ok(C&&C.ids.length===kind,'expected rank');rankCounts[kind]++;const e={f,fn:nz(f),eta:mass(f)};
   const ref=qs.map(q=>{const z=school(f,q.h);ok(z.every((v,i)=>v===conv(f,q.h,e.fn,q.hn,false)[i]),'schoolbook');coeffChecks+=d;return [...dot(z,b),q.D];});
   for(const mode of ['discover_exact','discover_bound']){const out=decode(qs,e,b,C,mode,stats()).map((x,i)=>[...x,qs[i].D]);verify(ref,out,mode);intervalChecks+=4*qs.length;}cases++;
  }
 }
 return {schema:'tg13-theory-v1',cases,coeffChecks,intervalChecks,rejections,rankCounts,permutations};}
if(require.main===module){const [mode,d,reps]=process.argv.slice(2);console.log(JSON.stringify(mode==='theory'?theory():timing(Number(d),Number(reps))));}
