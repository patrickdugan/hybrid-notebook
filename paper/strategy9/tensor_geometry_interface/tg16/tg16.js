'use strict';
// Generic bounded synthetic signed-shift observable contractions.
const K=require(process.env.TG16_KERNEL||'../../ix48_lifetime_admission/kernel');
const {S,ab,ok,basis,conv,forward,nz,kbound,rng,indices}=K;
const {createHash}=require('node:crypto');
const ARMS=['forward','guard','fixed2','repair3','fixed3','fixed4','turn0','turn25'];
const SHAPES=['stable','switch','cold','return','alternating','early','sparse','full'];
const SEEDS=[160801,160802], NB=4,NQ=16;
const mass=h=>h.reduce((s,x)=>s+BigInt(Math.abs(x)),0n);
function event(f,H){let eta=mass(f);return {f,fn:nz(f),qs:H.map(h=>({h,hn:nz(h),D:2n*S*eta*mass(h)}))};}
function stream(d,seed,shape){const r=rng(seed+100*d+SHAPES.indexOf(shape)),v=()=> (r(2)?1:-1)*(1+r(5));let f;const J=[0,1,2,3,...indices(d-4,Math.max(0,d/16-4),r).map(i=>i+4)];
 function gen(s){let h=Array(d).fill(0);for(const j of s?J:indices(d,d,r))h[j]=v();return h;}
 return Array.from({length:NB},(_,t)=>{const sparse=shape==='sparse';if(!f||!['stable','full'].includes(shape))f=gen(sparse).map(x=>2*x);let H;
 if(shape==='full'){H=Array.from({length:NQ},()=>gen(false));for(let i=0;i<NQ;i++)for(let j=0;j<NQ;j++)H[i][j]=+(i===j);}
 else {let [a,b,c,e]=Array.from({length:4},()=>gen(sparse));for(let j=0;j<4;j++){a[j]=+(j===0);b[j]=+(j===1);c[j]=+(j===2);e[j]=+(j===3);}
 const mix=(a,b,x,y)=>a.map((z,j)=>x*z+y*b[j]);const W=[[2,0],[0,3],[1,1],[1,-1],[2,1],[1,2],[-2,1],[3,-2],[-3,1],[1,-3],[2,3],[3,1],[-1,3],[3,2],[-2,3],[3,-1]];
 const P=W.map(([x,y])=>mix(a,b,x,y)),Q=W.map(([x,y])=>mix(c,e,x,y));
 if(shape==='stable')H=P;
 else if(shape==='switch'||shape==='sparse')H=P.slice(0,6).concat(Q.slice(0,10));
 else if(shape==='cold')H=P.slice(0,2).concat(Q.slice(0,14));
 else if(shape==='return')H=P.slice(0,5).concat(Q.slice(0,6),P.slice(5,10));
 else if(shape==='alternating')H=Array.from({length:NQ},(_,i)=>(i%2?Q:P)[Math.floor(i/2)]);
 else H=[P[0],Q[0],P[1],...P.slice(2,15)];
 }return event(f,H);});}
function stats(){return {conv:0,propVisits:0,propHits:0,spanHits:0,pivotVisits:0,certVisits:0,radVisits:0,misses:0,candidateTests:0,shadowTests:0,shadowHits:0,single:0,turns:0,rebuilds:0,capReject:0,prefixChecks:0,maxCapPPM:0,peakVectors:0,peakProbation:0,postTurnHits:0};}
function prop(a,b,c){if(a.hn.length!==b.hn.length)return false;if(!a.hn.length)return true;const u=a.hn[0][1],v=b.hn[0][1];for(let i=0;i<a.hn.length;i++){c.propVisits++;const [j,x]=a.hn[i],[k,y]=b.hn[i];if(j!==k||x*v!==y*u)return false;}return true;}
function scale(z,a,b){let u=BigInt(a.hn[0][1]),v=BigInt(b.hn[0][1]),D=ab(u),m=z[0]*v,r=z[1]*ab(v);ok(m%u===0n&&r%D===0n,'scale');return [m/u,r/D];}
function dot(z,b){let m=0n,r=0n;for(let i=0;i<z.length;i++)if(z[i]){let x=BigInt(z[i]);m+=x*b.m[i];r+=ab(x)*b.r[i];}return [m,r];}
function contract(q,e,b,c,vector=false){if(!q.hn.length)return {q,a:[0n,0n]};c.conv++;if(!vector)return {q,a:forward(e.f,q.h,e.fn,q.hn,b)};let z=conv(e.f,q.h,e.fn,q.hn,false);return {q,z,a:dot(z,b)};}
function det(a){let n=a.length;if(n===1)return a[0][0];if(n===2)return a[0][0]*a[1][1]-a[0][1]*a[1][0];let s=0;for(let j=0;j<n;j++)s+=(j%2?-1:1)*a[0][j]*det(a.slice(1).map(r=>r.filter((_,k)=>k!==j)));return s;}
function extend(rs,cols,c){let n=rs.length;for(let j=0;j<rs[0].q.h.length;j++){if(cols.includes(j))continue;c.pivotVisits++;let cs=cols.concat(j),M=cs.map(i=>rs.map(r=>r.q.h[i])),D=det(M);if(D)return {cols:cs,M,D:Math.abs(D),sgn:Math.sign(D)};}return null;}
function pair(a,b,c){return extend([{q:a},{q:b}],[a.hn[0][0]],c);}
function relation(q,rs,P,c){let {M,cols,D,sgn}=P;let w=rs.map((_,j)=>sgn*det(M.map((r,i)=>r.map((v,k)=>k===j?q.h[cols[i]]:v))));for(let i=0;i<q.h.length;i++){c.certVisits++;let z=0;for(let j=0;j<rs.length;j++)z+=w[j]*rs[j].q.h[i];if(D*q.h[i]!==z)return null;}return w;}
function combine(rs,w,P,b,c){let D=P.D,den=BigInt(D),m=0n,r=0n;for(let j=0;j<rs.length;j++)m+=BigInt(w[j])*rs[j].a[0];ok(m%den===0n,'midpoint division');for(let i=0;i<rs[0].z.length;i++){let z=0;for(let j=0;j<rs.length;j++)z+=w[j]*rs[j].z[i];c.radVisits++;ok(Number.isSafeInteger(z)&&z%D===0,'radius division');r+=BigInt(Math.abs(z/D))*b.r[i];}return [m/den,r];}
function dictionary(e,b,c,mode){let rs=[],seen=[],prob=[],P=null,shadow=null,last=null,turned=false,U=0;const start=c.conv,cap=mode==='fixed4'?4:mode==='fixed3'?3:2,repair=['repair3','turn0','turn25'].includes(mode),turn=mode.startsWith('turn'),p=mode==='turn25'?5:4;
 const addProb=q=>{prob=prob.filter(x=>x!==q);prob.push(q);prob=prob.slice(-3);};const clearShadow=()=>{shadow=null;last=null;};
 return e.qs.map(q=>{if(!q.hn.length)return [0n,0n];let hit=seen.find(x=>prop(x.q,q,c));if(hit){c.propHits++;return scale(hit.a,hit.q,q);}U++;let a;
 if(mode==='guard')a=contract(q,e,b,c).a;
 else if(rs.length<2){let x=contract(q,e,b,c,true);rs.push(x);a=x.a;if(rs.length===2){P=pair(rs[0].q,rs[1].q,c);ok(P,'pair');}}
 else{let w=relation(q,rs,P,c);if(w){c.spanHits++;if(turned)c.postTurnHits++;a=combine(rs,w,P,b,c);clearShadow();}
 else{c.misses++;if(rs.length<cap){let T=extend(rs.concat({q}),P.cols,c);ok(T,'extension');let x=contract(q,e,b,c,true);rs.push(x);P=T;a=x.a;}
 else {let proposal=null;if(repair)for(let i=prob.length-1;i>=0&&!proposal;i--)for(let j=0;j<2&&!proposal;j++){let h=prob[i],keep=rs[j];c.candidateTests++;let T=pair(keep.q,h,c);if(T){let z=relation(q,[keep,{q:h}],T,c);if(z&&z.every(x=>x!==0))proposal={j,h,T,z};}}
 if(proposal){let {j,h,T,z}=proposal;let old=rs[1-j].q;rs=[rs[j]];rs.push(contract(h,e,b,c,true));c.rebuilds++;c.single++;P=T;prob=prob.filter(x=>x!==h);addProb(old);c.spanHits++;a=combine(rs,z,P,b,c);clearShadow();}
 else{let z=null;if(turn&&shadow){c.shadowTests++;z=relation(q,shadow.rs,shadow.P,c);if(z&&z.every(x=>x!==0)){shadow.hits++;c.shadowHits++;}else z=null;}
 if(turn&&z&&shadow.hits>=2&&4*(c.conv-start+2)<=p*U){const old=rs.map(x=>x.q),target=shadow.rs.map(x=>x.q),T=shadow.P;rs=[];for(let h of target)rs.push(contract(h,e,b,c,true));P=T;c.rebuilds+=2;c.turns++;c.spanHits++;turned=true;prob=prob.filter(h=>!target.includes(h));for(let h of old)addProb(h);a=combine(rs,z,P,b,c);clearShadow();}
 else{if(turn&&z&&shadow.hits>=2)c.capReject++;if(turn){if(!z){let T=last?pair(last,q,c):null;shadow=T?{rs:[{q:last},{q}],P:T,hits:0}:null;}last=q;}a=contract(q,e,b,c).a;if(repair)addProb(q);}
 }}}}
 c.peakVectors=Math.max(c.peakVectors,rs.length);c.peakProbation=Math.max(c.peakProbation,prob.length);seen.push({q,a});if(turn){let C=c.conv-start;ok(4*C<=p*U,'prefix cap');c.prefixChecks++;c.maxCapPPM=Math.max(c.maxCapPPM,Math.ceil(1000000*C/U));}return a;});}
function solve(d,seed,shape,arm){let start=process.hrtime.bigint(),cpu=process.cpuUsage(),b=basis(d),events=stream(d,seed,shape),c=stats(),out=[];ok(2*kbound(d,10,25)<2**53,'kernel bound');for(const e of events){let rs=arm==='forward'?e.qs.map(q=>contract(q,e,b,c).a):dictionary(e,b,c,arm);for(let i=0;i<rs.length;i++){let [v,r]=rs[i],D=e.qs[i].D;ok(r>=0n&&200n*r<=D,'radius');out.push([v,r,D]);}}let ns=Number(process.hrtime.bigint()-start),u=process.cpuUsage(cpu);return {out,c,ns,cpu:u.user+u.system};}
function verify(ref,res){ok(ref.length===res.length,'length');for(let i=0;i<ref.length;i++){let [v,r,D]=ref[i],[w,s,E]=res[i];ok(v===w&&D===E&&r===s&&200n*s<=E,'exact interval');}}
function ledger(c,U,m){ok(c.conv+c.spanHits-c.rebuilds===U&&c.rebuilds===c.single+2*c.turns,'ledger');ok(c.peakVectors<=(m==='fixed4'?4:m==='fixed3'?3:2)&&c.peakProbation<=3,'capacity');if(m!=='turn25')ok(c.conv<=U,'count');else ok(4*c.conv<=5*U,'count25');}
function timing(d,reps){let rows=[];for(const seed of SEEDS)for(const shape of SHAPES){let ref=solve(d,seed,shape,'forward').out,rec={};for(let rep=0;rep<reps;rep++){let order=ARMS.slice(),r=rng(seed+d+rep+19*SHAPES.indexOf(shape));for(let j=order.length-1;j>0;j--){let i=r(j+1);[order[i],order[j]]=[order[j],order[i]];}for(const arm of order){let x=solve(d,seed,shape,arm);verify(ref,x.out);let hash=createHash('sha256').update(JSON.stringify(x.out,(_,v)=>typeof v==='bigint'?String(v):v)).digest('hex'),det={c:x.c,hash},a=rec[arm]||(rec[arm]={ns:[],cpu:[],det});ok(JSON.stringify(det)===JSON.stringify(a.det),'repeat');a.ns.push(x.ns);a.cpu.push(x.cpu);}}for(let m of ARMS.slice(2))ledger(rec[m].det.c,rec.guard.det.c.conv,m);rows.push({d,seed,shape,q:ref.length,rec});}return {schema:'tg16-timing-v1',d,reps,rows};}
function school(f,h){let d=f.length,z=Array(d).fill(0);for(let i=0;i<d;i++)for(let j=0;j<d;j++){let k=i+j;z[k%d]+=(k<d?1:-1)*f[i]*h[j];}return z;}
function theory(){let d=16,b=basis(d),cases=0,coeffChecks=0,intervalChecks=0,counts={};for(let m of ARMS.slice(2))counts[m]={turns:0,capReject:0,saved:0,postTurnHits:0,prefixChecks:0};for(let seed of [161101,161102])for(let shape of SHAPES)for(let e of stream(d,seed,shape))for(let shift=0;shift<NQ;shift++){let H=e.qs.slice(shift).concat(e.qs.slice(0,shift)).map(q=>q.h);if(shift===0)H[NQ-1]=Array(d).fill(0);let f=shift===1?Array(d).fill(0):e.f,ev=event(f,H),ref=ev.qs.map(q=>{let z=school(f,q.h),got=conv(f,q.h,ev.fn,q.hn,false);ok(z.every((x,i)=>x===got[i]),'school');coeffChecks+=d;return [...dot(z,b),q.D];});let gc=stats();dictionary(ev,b,gc,'guard');for(let m of ARMS.slice(2)){let c=stats(),out=dictionary(ev,b,c,m).map((x,i)=>[...x,ev.qs[i].D]);verify(ref,out);ledger(c,gc.conv,m);intervalChecks+=4*NQ;for(let k of ['turns','capReject','postTurnHits','prefixChecks'])counts[m][k]+=c[k];counts[m].saved+=gc.conv-c.conv;}cases++;}return {schema:'tg16-theory-v1',cases,coeffChecks,intervalChecks,counts};}
if(require.main===module){let [mode,d,reps]=process.argv.slice(2);console.log(JSON.stringify(mode==='theory'?theory():timing(Number(d),Number(reps))));}
