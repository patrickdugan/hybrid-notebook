'use strict';
const K=require(process.env.TG15_KERNEL||'../../ix48_lifetime_admission/kernel');
const {S,ab,ok,basis,conv,forward,full,coordinate,serve,nz,kscore,kbound,rng,indices}=K;
const {createHash}=require('node:crypto');
const ARMS=['forward','guard','memo','eager','lazy','fixed2','repair1','repair3','fixed3'];
const SHAPES=['stable2','sparse2','early','delayed','interleaved','switch','permuted','full','repeat'];
const SEEDS=[150801,150802],NB=6,NQ=10;
const mass=h=>h.reduce((s,x)=>s+BigInt(Math.abs(x)),0n);
function event(f,hs,reset){const eta=mass(f);return {reset,f:f.slice(),fn:nz(f),eta,qs:hs.map(h=>{let hm=mass(h);return {h,hn:nz(h),hm,D:2n*S*eta*hm}})};}
function stream(d,seed,shape){const r=rng(seed+100*d+SHAPES.indexOf(shape)),v=()=> (r(2)?1:-1)*(1+r(7));let f,old;const J=[0,1,2,3,...indices(d-4,Math.max(0,d/16-4),r).map(i=>i+4)];
 function gen(s){let h=Array(d).fill(0);for(const j of s?J:indices(d,d,r))h[j]=v();return h;}
 return Array.from({length:NB},(_,t)=>{let reset=t===0||['early','delayed','interleaved','switch','permuted'].includes(shape);if(reset){f=gen(shape==='sparse2').map(x=>2*x);old=null;}
 let H;if(shape==='repeat'){if(!old)old=gen(true);H=[1,-1,2,-3,3,4,-2,5,-4,6].map(s=>old.map(x=>s*x));}
 else if(shape==='full'){H=Array.from({length:NQ},()=>gen(false));for(let i=0;i<NQ;i++)for(let j=0;j<NQ;j++)H[i][j]=+(i===j);}
 else{let [a,b,c,u]=Array.from({length:4},()=>gen(shape==='sparse2'));for(let j=0;j<4;j++){a[j]=+(j===0);b[j]=+(j===1);c[j]=+(j===2);u[j]=+(j===3);}
 const m=(x,y)=>a.map((z,j)=>x*z+y*b[j]),n=(x,y)=>c.map((z,j)=>x*z+y*u[j]);let A=m(2,0),B=m(0,3),C=m(1,1),D=m(1,-1),E=m(-2,1),F=m(3,-2),P=m(-1,0),Q=m(0,1),T=m(2,3),V=m(-3,2);
 if(shape==='early')H=[A,c,B,C,D,E,F,P,Q,T];else if(shape==='delayed')H=[A,c,B,u,C,D,E,F,T,Q];else if(shape==='interleaved')H=[A,B,c,C,u,D,E,P,Q,T];else if(shape==='switch')H=[A,B,C,D,c,u,n(1,1),n(1,-1),n(2,1),n(3,-2)];else H=[A,B,C,D,E,F,P,Q,T,V];
 if(shape==='permuted'){H=[A,c,B,C,u,D,E,P,Q,T];for(let j=H.length-1;j>0;j--){let i=r(j+1);[H[j],H[i]]=[H[i],H[j]];}}}
 return event(f,H,reset);});}
function stats(){return {conv:0,propVisits:0,propHits:0,spanHits:0,misses:0,pivotVisits:0,certVisits:0,radVisits:0,candidateTests:0,rebuilds:0,replacements:0,repairHits:0,postRepairHits:0,peakVectors:0,peakProbation:0,keyVisits:0,memoHits:0,full:0,coords:0,coordTerms:0,planVisits:0};}
function prop(a,b,c){if(a.hn.length!==b.hn.length)return false;if(!a.hn.length)return true;const u=a.hn[0][1],v=b.hn[0][1];for(let i=0;i<a.hn.length;i++){c.propVisits++;const [j,x]=a.hn[i],[k,y]=b.hn[i];if(j!==k||x*v!==y*u)return false;}return true;}
function scale(z,a,b){let u=BigInt(a.hn[0][1]),v=BigInt(b.hn[0][1]),D=ab(u),m=z[0]*v,r=z[1]*ab(v);ok(m%u===0n&&r%D===0n,'scale');return [m/u,r/D];}
function dot(z,b){let m=0n,r=0n;for(let i=0;i<z.length;i++)if(z[i]){let x=BigInt(z[i]);m+=x*b.m[i];r+=ab(x)*b.r[i];}return [m,r];}
function contract(q,e,b,c,vector=false){if(!q.hn.length)return {q,a:[0n,0n]};c.conv++;if(!vector)return {q,a:forward(e.f,q.h,e.fn,q.hn,b)};let z=conv(e.f,q.h,e.fn,q.hn,false);return {q,z,a:dot(z,b)};}
function det2(a,b,c,d){return a*d-b*c;}
function det3(a,b,c,d,e,f,g,h,i){return a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);}
function pair(a,b,c){const p=a.hn[0][0];for(let k=0;k<a.h.length;k++){c.pivotVisits++;let x=det2(a.h[p],b.h[p],a.h[k],b.h[k]);if(x)return {cols:[p,k],D:Math.abs(x),sgn:Math.sign(x)};}return null;}
function triple(a,b,v,P,c){let [p,k]=P.cols;for(let j=0;j<a.h.length;j++){c.pivotVisits++;let x=det3(a.h[p],b.h[p],v.h[p],a.h[k],b.h[k],v.h[k],a.h[j],b.h[j],v.h[j]);if(x)return {cols:[p,k,j],D:Math.abs(x),sgn:Math.sign(x)};}return null;}
function relation(q,rs,P,c){let [p,k,j]=P.cols,a=rs[0].q.h,b=rs[1].q.h,h=q.h,D=P.D,s=P.sgn,w;if(rs.length===2)w=[s*det2(h[p],b[p],h[k],b[k]),s*det2(a[p],h[p],a[k],h[k])];else{let v=rs[2].q.h;w=[s*det3(h[p],b[p],v[p],h[k],b[k],v[k],h[j],b[j],v[j]),s*det3(a[p],h[p],v[p],a[k],h[k],v[k],a[j],h[j],v[j]),s*det3(a[p],b[p],h[p],a[k],b[k],h[k],a[j],b[j],h[j])];}
 for(let i=0;i<h.length;i++){c.certVisits++;let z=w[0]*a[i]+w[1]*b[i]+(w.length===3?w[2]*rs[2].q.h[i]:0);if(D*h[i]!==z)return null;}return w;}
function combine(rs,w,P,b,c){let D=P.D,den=BigInt(D),m=0n,r=0n;for(let j=0;j<rs.length;j++)m+=BigInt(w[j])*rs[j].a[0];ok(m%den===0n,'midpoint division');for(let i=0;i<rs[0].z.length;i++){let z=0;for(let j=0;j<rs.length;j++)z+=w[j]*rs[j].z[i];c.radVisits++;ok(Number.isSafeInteger(z)&&z%D===0,'radius division');r+=BigInt(Math.abs(z/D))*b.r[i];}return [m/den,r];}
function dictionary(e,b,c,mode){let rs=[],seen=[],prob=[],P=null,repaired=false;let cap=mode==='fixed3'?3:2,history=mode==='repair1'?1:mode==='repair3'?3:0;
 return e.qs.map(q=>{if(!q.hn.length)return [0n,0n];let hit=seen.find(x=>prop(x.q,q,c));if(hit){c.propHits++;return scale(hit.a,hit.q,q);}let a;
 if(mode==='guard')a=contract(q,e,b,c).a;
 else if(rs.length<2){let s=contract(q,e,b,c,true);rs.push(s);a=s.a;if(rs.length===2){P=pair(rs[0].q,rs[1].q,c);ok(P,'pair');}}
 else{let w=relation(q,rs,P,c);if(w){c.spanHits++;if(repaired)c.postRepairHits++;a=combine(rs,w,P,b,c);}
 else{c.misses++;
 if(rs.length<cap){let T=triple(rs[0].q,rs[1].q,q,P,c);ok(T,'third pivot');let s=contract(q,e,b,c,true);rs.push(s);P=T;a=s.a;}
 else{let proposal=null;if(history)for(let i=prob.length-1;i>=0&&!proposal;i--)for(let j=0;j<2&&!proposal;j++){let h=prob[i],keep=rs[j];c.candidateTests++;let T=pair(keep.q,h,c);if(!T)continue;let w=relation(q,[keep,{q:h}],T,c);if(w&&w.every(x=>x!==0))proposal={j,h,T,w};}
 if(proposal){let {j,h,T,w}=proposal;let old=rs[1-j].q;rs=[rs[j]];let s=contract(h,e,b,c,true);c.rebuilds++;c.replacements++;rs.push(s);P=T;prob=prob.filter(x=>x!==h);prob.push(old);prob=prob.slice(-history);c.spanHits++;c.repairHits++;repaired=true;a=combine(rs,w,P,b,c);}
 else{a=contract(q,e,b,c).a;if(history){prob.push(q);prob=prob.slice(-history);}}}}}
 c.peakVectors=Math.max(c.peakVectors,rs.length);c.peakProbation=Math.max(c.peakProbation,prob.length);seen.push({q,a});return a;});}
const gcd=(a,b)=>{while(b){let t=a%b;a=b;b=t;}return a;};
function key(q,c){let g=0;for(const [,x] of q.hn){c.keyVisits++;g=gcd(g,Math.abs(x));}if(!g)return 'zero';g*=Math.sign(q.hn[0][1]);return q.hn.map(([j,x])=>j+':'+x/g).join(',');}
function wide(d){return d<=16?9*d*d+2*d:3*wide(d/2)+32*d;}
const Bquote=(d,k)=>(3*k*d+d<=kscore(d)+3*d?9*k*d+d:wide(d)+6*d)+6*d+2*k;
function solve(d,seed,shape,arm){let start=process.hrtime.bigint(),cpu=process.cpuUsage(),b=basis(d),events=stream(d,seed,shape),c=stats(),out=[],z=null,cache=new Map(),memo=new Map();ok(2*kbound(d,14,42)<2**53,'kernel bound');
 for(const e of events){if(e.reset){z=null;cache.clear();memo.clear();}let rs;if(arm==='forward')rs=e.qs.map(q=>contract(q,e,b,c).a);else if(arm==='memo')rs=e.qs.map(q=>{if(!q.hn.length)return [0n,0n];let k=key(q,c),x=memo.get(k);if(x){c.memoHits++;return scale(x.a,x.q,q);}x=contract(q,e,b,c);memo.set(k,x);return x.a;});else if(arm==='eager'||arm==='lazy'){if(!z){let missing=new Set();if(arm==='lazy')for(const q of e.qs)for(const [j] of q.hn){c.planVisits++;if(!cache.has(j))missing.add(j);}if(arm==='eager'||Bquote(d,e.fn.length)<=(9*e.fn.length+1)*missing.size){z=full(e.f,b);cache.clear();c.full++;}else for(const j of missing){cache.set(j,coordinate(e.fn,j,b));c.coords++;c.coordTerms+=e.fn.length;}}rs=e.qs.map(q=>serve(q.hn,z||cache,(a,j)=>z?a[j]:a.get(j),e.eta,q.hm,b));}else rs=dictionary(e,b,c,arm);
 for(let i=0;i<rs.length;i++){let [v,r]=rs[i],D=e.qs[i].D;ok(r>=0n&&200n*r<=D,'radius');out.push([v,r,D]);}}
 let ns=Number(process.hrtime.bigint()-start),u=process.cpuUsage(cpu);return {out,c,ns,cpu:u.user+u.system};}
function verify(ref,res,arm){ok(ref.length===res.length,'length');let exact=0;for(let i=0;i<ref.length;i++){const [v,r,D]=ref[i],[w,s,E]=res[i];ok(v===w&&D===E&&s>=r&&200n*s<=E,'interval '+arm);if(r===s)exact++;if(arm!=='eager'&&arm!=='lazy')ok(r===s,'tight radius');}return exact;}
function timing(d,reps){let rows=[];for(const seed of SEEDS)for(const shape of SHAPES){let ref=solve(d,seed,shape,'forward').out,rec={};for(let rep=0;rep<reps;rep++){let order=ARMS.slice(),r=rng(seed+d+rep+19*SHAPES.indexOf(shape));for(let j=order.length-1;j>0;j--){let i=r(j+1);[order[j],order[i]]=[order[i],order[j]];}for(const arm of order){let x=solve(d,seed,shape,arm),exact=verify(ref,x.out,arm),hash=createHash('sha256').update(JSON.stringify(x.out,(_,v)=>typeof v==='bigint'?String(v):v)).digest('hex'),det={c:x.c,exact,hash},a=rec[arm]||(rec[arm]={ns:[],cpu:[],det});ok(JSON.stringify(a.det)===JSON.stringify(det),'repeat');a.ns.push(x.ns);a.cpu.push(x.cpu);}}let guard=rec.guard.det.c.conv;for(const a of ['fixed2','repair1','repair3','fixed3']){let c=rec[a].det.c;ok(c.conv+c.spanHits-c.rebuilds===guard&&c.conv<=guard,'conv ledger');}rows.push({d,seed,shape,q:ref.length,rec});}return {schema:'tg15-timing-v1',d,reps,rows};}
function school(f,h){let d=f.length,z=Array(d).fill(0);for(let i=0;i<d;i++)for(let j=0;j<d;j++){let k=i+j;z[k%d]+=(k<d?1:-1)*f[i]*h[j];}return z;}
function theory(){let d=16,b=basis(d),cases=0,coeffChecks=0,intervalChecks=0,saved=0,repairs=0,post=0;for(let seed of [151101,151102])for(let shape of SHAPES)for(let e of stream(d,seed,shape)){for(let shift=0;shift<NQ;shift++){let qs=e.qs.slice(shift).concat(e.qs.slice(0,shift));if(shift===0)qs=qs.slice(0,-1).concat(event(e.f,[Array(d).fill(0)],true).qs);let f=shift===1?Array(d).fill(0):e.f;let ev=event(f,qs.map(q=>q.h),true);let ref=ev.qs.map(q=>{let z=school(f,q.h),got=conv(f,q.h,ev.fn,q.hn,false);ok(z.every((x,i)=>x===got[i]),'school');coeffChecks+=d;return [...dot(z,b),q.D];});let gc=stats();dictionary(ev,b,gc,'guard');for(let mode of ['fixed2','repair1','repair3','fixed3']){let c=stats(),out=dictionary(ev,b,c,mode).map((x,i)=>[...x,ev.qs[i].D]);verify(ref,out,mode);ok(c.peakVectors<=(mode==='fixed3'?3:2)&&c.conv+c.spanHits-c.rebuilds===gc.conv&&c.conv<=gc.conv,'ledger');intervalChecks+=4*NQ;if(mode==='repair3'){repairs+=c.replacements;post+=c.postRepairHits;saved+=gc.conv-c.conv;}}cases++;}}return {schema:'tg15-theory-v1',cases,coeffChecks,intervalChecks,repairs,post,saved};}
if(require.main===module){let [mode,d,reps]=process.argv.slice(2);console.log(JSON.stringify(mode==='theory'?theory():timing(Number(d),Number(reps))));}
