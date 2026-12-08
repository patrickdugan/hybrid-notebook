'use strict';
const K=require(process.env.TG12_KERNEL||'../../ix48_lifetime_admission/kernel');
const {S,ok,basis,forward,full,coordinate,serve,nz,kscore,kbound,rng,indices}=K;
const {createHash}=require('node:crypto');
const shapes=['dense','sparse','churn','proportional','repeat','dependent','mixed'];
const arms=['forward','key','guard','memo','eager','lazy','dispatch','staged'];
const seeds=[120601,120602];
const mass=h=>h.reduce((s,x)=>s+BigInt(Math.abs(x)),0n);
function stream(d,seed,shape){const r=rng(seed+100*d+shapes.indexOf(shape)), v=()=>1+r(15),val=()=>r(2)?v():-v(),f=Array(d).fill(0),J=indices(d,d/16,r);let old=null;
 const fresh=(sparse)=>{let h=Array(d).fill(0);for(const i of sparse?J:indices(d,d,r))h[i]=val();return h};
 return Array.from({length:16},(_,t)=>{const reset=t===0||shape==='churn'||(shape==='mixed'&&t%4===0);if(reset){f.fill(0);for(const i of shape==='sparse'?J:indices(d,d,r))f[i]=val();old=null}let hs;
 if(shape==='proportional'||shape==='repeat'){if(!old||shape==='proportional')old=fresh(true);hs=[1,-1,2,-3].map(a=>old.map(x=>x*a));}
 else if(shape==='dependent'){let a=fresh(false),b=fresh(false);a[0]=1;a[1]=0;b[0]=0;b[1]=1;hs=[a,b,a.map((x,i)=>x+b[i]),a.map((x,i)=>x-b[i])];}
 else hs=Array.from({length:4},()=>fresh(shape==='sparse'||shape==='mixed'&&t%4<2));
 const eta=mass(f);return {reset,f:f.slice(),fn:nz(f),eta,batch:hs.map(h=>({h,hn:nz(h),hm:mass(h),D:2n*S*eta*mass(h)}))};});}
const gcd=(a,b)=>{while(b){let t=a%b;a=b;b=t}return a};
function key(q){let g=0;for(const [,v] of q.hn)g=gcd(g,Math.abs(v));if(!g)return 'zero';g*=Math.sign(q.hn[0][1]);return q.hn.map(([j,x])=>j+':'+x/g).join(',')}
function proportional(a,b,c){if(a.hn.length!==b.hn.length)return false;if(!a.hn.length)return true;let u=a.hn[0][1],v=b.hn[0][1];for(let i=0;i<a.hn.length;i++){c.guardVisits++;const [j,x]=a.hn[i],[k,y]=b.hn[i];if(j!==k||x*v!==y*u)return false}return true}
function group(batch,mode,c){let gs=[],map=new Map();for(let i=0;i<batch.length;i++){const q=batch[i];let g;if(mode==='key'||mode==='memo'||mode==='dispatch'){const k=key(q);c.keyVisits+=q.hn.length;g=map.get(k);if(!g){g={q,items:[],k};map.set(k,g);gs.push(g)}}else{g=gs.find(x=>proportional(x.q,q,c));if(!g){g={q,items:[]};gs.push(g)}}g.items.push(i)}return gs}
function scaled(z,a,b){if(!a.hn.length)return z;const u=BigInt(a.hn[0][1]),v=BigInt(b.hn[0][1]);const n=z[0]*v,r=z[1]*(v<0n?-v:v),den=u<0n?-u:u;ok(n%u===0n&&r%den===0n,'scale');return [n/u,r/den]}
function wide(d){return d<=16?9*d*d+2*d:3*wide(d/2)+32*d}
const Bquote=(d,k)=>(3*k*d+d<=kscore(d)+3*d?9*k*d+d:wide(d)+6*d)+6*d+2*k;
const Fquote=(d,k,l)=>Math.min(3*k*l+d,kscore(d)+3*d)+d+16*Math.min(d,k*l);
const Gquote=l=>9*l+8;
const Pquote=l=>4*l+4;
const cap=(a,l)=>4*a<=5*l;
function solve(d,seed,shape,mode){const t=process.hrtime.bigint(),u=process.cpuUsage(),b=basis(d),events=stream(d,seed,shape),out=[];
 const c={conv:0,full:0,coords:0,coordTerms:0,guardVisits:0,keyVisits:0,planVisits:0,groups:0,memoHits:0,peakMemo:0,capChecks:0,capReject:0,planSkip:0,partialBuys:0,fullBuys:0,maxCapPPM:0,charged:0,baseline:0};
 ok(2*kbound(d,15,45)<2**53,"narrow convolution bound");let z=null,cache=new Map(),memo=new Map(),credit=new Float64Array(d),R=0,A=0,L=0;
 for(const e of events){if(e.reset){z=null;cache.clear();memo.clear();credit.fill(0);R=A=L=0}const {f,fn,eta,batch}=e,k=fn.length,B=Bquote(d,k),bc=9*k+1,results=[];
 const direct=q=>{c.conv++;return forward(f,q.h,fn,q.hn,b)};
 const cached=q=>serve(q.hn,z||cache,(a,j)=>z?a[j]:a.get(j),eta,q.hm,b);
 const buyFull=()=>{z=full(f,b);cache.clear();c.full++};
 const buyPart=missing=>{for(const j of missing){cache.set(j,coordinate(fn,j,b));c.coords++;c.coordTerms+=k}};
 const missingFor=qs=>{const m=new Set();if(!z)for(const q of qs)for(const [j] of q.hn){c.planVisits++;if(!cache.has(j))m.add(j)}return [...m]};
 if(mode==='forward')for(let i=0;i<4;i++)results[i]=direct(batch[i]);
 else if(mode==='eager'||mode==='lazy'){if(!z){const miss=missingFor(batch);if(mode==='eager'||B<=bc*miss.length)buyFull();else buyPart(miss)}for(let i=0;i<4;i++)results[i]=cached(batch[i]);}
 else {const gs=group(batch,mode,c);c.groups+=gs.length;let dispatchCache=false;
  if(mode==='dispatch'){let miss=missingFor(gs.map(g=>g.q));const F=gs.reduce((s,g)=>s+Fquote(d,k,g.q.hn.length),0),G=gs.reduce((s,g)=>s+Gquote(g.q.hn.length),0);if(z||Math.min(B,bc*miss.length)+G<=F){if(!z){if(B<=bc*miss.length)buyFull();else buyPart(miss)}dispatchCache=true;}}
  for(const g of gs){const q=g.q,l=q.hn.length;let a;
   if(mode==='staged'){const F=Fquote(d,k,l),G=Gquote(l),P=Pquote(l),rent=Math.max(0,F-G);let spent=F;L+=F;R+=rent;
    if(z&&G<=F){a=cached(q);spent=G;}
    else if(!z&&cap(A+F+P,L)){
      const miss=missingFor([q]);const inc=l?Math.floor(rent/l):0;for(const j of miss)credit[j]+=inc;
      const C=bc*miss.length,cr=miss.reduce((s,j)=>s+credit[j],0);
      let options=[];if(!miss.length||C<=Math.max(rent,cr))options.push([C+G,'part']);if(R>=B)options.push([B+G,'full']);
      options.sort((a,b)=>a[0]-b[0]);const pick=options.find(([cost])=>cap(A+P+cost,L));
      if(pick){const [cost,which]=pick;if(which==='full'){buyFull();c.fullBuys++}else if(miss.length){buyPart(miss);c.partialBuys++}a=cached(q);spent=P+cost;}
      else{if(options.length)c.capReject++;spent=P+F;a=direct(q);}
    }else{if(!z)c.planSkip++;a=direct(q);}
    A+=spent;c.charged+=spent;c.baseline+=F;c.capChecks++;ok(cap(A,L),'prefix cap');c.maxCapPPM=Math.max(c.maxCapPPM,Math.ceil(1e6*A/L));
   }else if(mode==='memo'){let prev=memo.get(g.k);if(prev){a=scaled(prev.a,prev.q,q);c.memoHits+=g.items.length;}else{a=direct(q);memo.set(g.k,{a,q});c.peakMemo=Math.max(c.peakMemo,memo.size);}}
   else a=dispatchCache?cached(q):direct(q);
   for(const i of g.items)results[i]=scaled(a,q,batch[i]);
  }
 }
 for(let i=0;i<4;i++){const [v,r]=results[i],D=batch[i].D;ok(r>=0n&&200n*r<=D,'radius');out.push([v,r,D]);}}
 const elapsed=Number(process.hrtime.bigint()-t),cpu=process.cpuUsage(u);return {out,c,elapsed,cpu:cpu.user+cpu.system};}
function check(ref,res,arm){let exact=0;for(let i=0;i<ref.out.length;i++){let [a,r,D]=ref.out[i],[b,s,E]=res.out[i];ok(a===b&&D===E&&s>=r&&200n*s<=E,'interval '+arm);if(r===s)exact++;if(['forward','key','guard','memo'].includes(arm))ok(r===s,'exact radius');}return exact}
function timing(d,reps){let rows=[];for(const seed of seeds)for(const shape of shapes){const ref=solve(d,seed,shape,'forward'),rec={};for(let rep=0;rep<reps;rep++){let order=arms.slice(),r=rng(seed+d+rep+shapes.indexOf(shape)*17);for(let j=order.length-1;j>0;j--){let i=r(j+1);[order[i],order[j]]=[order[j],order[i]]}for(const a of order){const x=solve(d,seed,shape,a),exact=check(ref,x,a),hash=createHash('sha256').update(JSON.stringify(x.out,(_,v)=>typeof v==='bigint'?String(v):v)).digest('hex');let z=rec[a]||(rec[a]={times:[],cpu:[],c:x.c,exact,hash});ok(JSON.stringify(z.c)===JSON.stringify(x.c)&&z.exact===exact&&z.hash===hash,'repeat');z.times.push(x.elapsed);z.cpu.push(x.cpu)}}rows.push({d,seed,shape,queries:ref.out.length,rec})}return {schema:'tg12-timing-v1',reps,rows}}
function theory(){// Exact independent rents and cap-guard audit on small AND-support cases.
 const prices=[[0,0],[1,0],[1,2],[3,1]],builds=[0,1,4],caps=[[0,1],[1,4],[1,1],[2,1]];let seq=0,prefix=0,comps=0,maxRatio=0;
 for(const B0 of builds)for(const B1 of builds)for(const [p,q] of caps)for(let code=0;code<4096;code++){let x=code,L=[0,0],A=[0,0],R=[0,0],C=[0,0],bought=[false,false],B=[B0,B1];for(let t=0;t<3;t++){for(let j=0;j<2;j++){let [F,G]=prices[x%4];x=Math.floor(x/4);let r=Math.max(F-G,0);L[j]+=F;R[j]+=r;C[j]+=Math.min(F,G);if(!bought[j]&&r>0&&R[j]>=B[j]&&q*B[j]<=q*r+p*L[j]){bought[j]=true;A[j]+=B[j]}A[j]+=bought[j]?Math.min(F,G):F;ok(q*A[j]<=(p+q)*L[j],'local cap');comps++}let a=A[0]+A[1],l=L[0]+L[1],c=C[0]+C[1],o=Math.min(B0,R[0])+Math.min(B1,R[1]);ok(q*a<=(p+q)*l&&a>=c+o,'global cap/offline');comps+=2;if(p){ok(p*(a-c)<=Math.max(2*p,p+q)*o,'competitive');comps++;}if(o)maxRatio=Math.max(maxRatio,(a-c)/o);prefix++}seq++}
 // Arbitrary nonseparable actions: guard planning fee and acquisition, otherwise forward.
 let andSeq=0,andPrefix=0;for(let B=0;B<=4;B++)for(let p=0;p<=4;p++)for(let code=0;code<4096;code++){let x=code,A=0,L=0,have=0;for(let t=0;t<3;t++){let s=x%16;x=Math.floor(x/16);let need=1+(s%3),F=1+(s>>2),P=s%2,G=0;L+=F;let miss=need&~have,build=B*((miss&1)+((miss>>1)&1));if(4*(A+F+P)<=(4+p)*L){A+=P;if(4*(A+build+G)<=(4+p)*L){have|=need;A+=build+G}else A+=F}else A+=F;ok(4*A<=(4+p)*L,'AND cap');andPrefix++}andSeq++}
 // Nonproportional dependent row controls: h1,h2,h1+h2,h1-h2 have rank 2 by anchor coordinates.
 let dependent=0;for(const d of [128,512])for(const s of seeds)for(const e of stream(d,s,'dependent')){const [a,b,c,z]=e.batch.map(q=>q.h);ok(a[0]===1&&a[1]===0&&b[0]===0&&b[1]===1&&c.every((x,i)=>x===a[i]+b[i])&&z.every((x,i)=>x===a[i]-b[i]),'rank two');dependent++;}
 return {schema:'tg12-theory-v1',seq,prefix,comps,maxRatio,andSeq,andPrefix,dependent,complementarity:{B:[1,1],F:1,G:0,need:3,steps:[4,16,64,256],singleMarginalRent:0,offline:2}}}
if(require.main===module){let a=process.argv[2];console.log(JSON.stringify(a==='theory'?theory():timing(Number(process.argv[3]),Number(process.argv[4]))))}
