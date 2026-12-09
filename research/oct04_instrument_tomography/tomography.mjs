export function library(){
 const N=262144,BUDGET=8388608,MIN=8192,target=1408/15625,roots=[0x0c740401,0x0c740402,0x0c740403,0x0c740404],K=7,alpha=.025/24;
 const cells=["A_not_plus@0","A_not_minus@0","C_pm@1","A_pm@2","B_pm@2","A_pm@3","B_pm@3"];
 let checks=0,maxError=0;
 function ck(v,m){if(!v)throw Error(m);checks++}
 function near(x,y,t,m){maxError=Math.max(maxError,Math.abs(x-y));ck(Math.abs(x-y)<=t,m+" "+(x-y))}
 function rng(seed){let x=seed>>>0;ck(x!==0,"rng");return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
 const vec=n=>Array(n).fill(0),mat=(m,n)=>Array.from({length:m},()=>vec(n)),eye=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>+(i===j)));
 const add=(x,y)=>x.map((v,i)=>v+y[i]),sc=(x,s)=>x.map(v=>v*s),dot=(x,y)=>x.reduce((z,v,i)=>z+v*y[i],0),mv=(M,x)=>M.map(r=>dot(r,x)),trans=M=>M[0].map((_,j)=>M.map(r=>r[j])),mm=(A,B)=>{const T=trans(B);return A.map(r=>T.map(c=>dot(r,c)))},outer=(x,y)=>x.map(v=>sc(y,v)),ms=(A,s)=>A.map(r=>sc(r,s));
 const pairs=[[0,1],[0,2],[1,2]];
 // Generic algebra for the exact same frame and filter construction in
 // ordinary arithmetic and directed interval arithmetic.
 function geometry(ar){
   const {v,plus,mul,div,neg}=ar;
   const va=(x,y)=>x.map((a,i)=>plus(a,y[i])),vs=(x,s)=>x.map(a=>mul(a,s)),vd=(x,y)=>x.reduce((z,a,i)=>plus(z,mul(a,y[i])),v(0)),vm=(A,B)=>A.map(r=>trans(B).map(c=>vd(r,c)));
   const vt=(x,y)=>x.map(a=>vs(y,a));
   function g(i,j,t){const M=eye(3).map(r=>r.map(v)),tt=mul(t,t),d=plus(v(1),tt),c=div(plus(v(1),neg(tt)),d),s=div(mul(v(2),t),d);M[i][i]=M[j][j]=c;M[i][j]=neg(s);M[j][i]=s;return M}
   function frame(p){const t=p.map(x=>div(v(x),v(10)));return trans(vm(vm(g(0,1,t[0]),g(1,2,t[1])),g(0,2,t[2])))}
   function tr(u){return [...u.map(x=>mul(x,x)),...pairs.flatMap(([i,j])=>[mul(v(2),mul(u[i],u[j])),v(0)])]}
   function pr(u){return [...u.map(x=>mul(x,x)),...pairs.flatMap(([i,j])=>[mul(u[i],u[j]),v(0)])]}
   function face(u,w){
     const U=tr(u),W=tr(w),p=pr(u),q=pr(w),a=(i,j)=>mul(u[i],w[j]);
     const X=[...u.map((_,i)=>mul(v(2),a(i,i))),...pairs.flatMap(([i,j])=>[mul(v(2),plus(a(i,j),a(j,i))),v(0)])];
     const Y=[v(0),v(0),v(0),...pairs.flatMap(([i,j])=>[v(0),mul(v(-2),plus(a(i,j),neg(a(j,i))))])];
     const fx=[...u.map((_,i)=>a(i,i)),...pairs.flatMap(([i,j])=>[mul(v(.5),plus(a(i,j),a(j,i))),v(0)])];
     const fy=[v(0),v(0),v(0),...pairs.flatMap(([i,j])=>[v(0),mul(v(-.5),plus(a(i,j),neg(a(j,i))))])];
     return {E:[va(U,W),X,Y,va(U,vs(W,v(-1)))],F:trans([vs(va(p,q),v(.5)),fx,fy,vs(va(p,vs(q,v(-1))),v(.5))])};
   }
   function settings(params,k){
     const [A,B,C]=params.map(frame),[prep,f,sc,sa,sb,ord]=Array.from({length:6},(_,i)=>k>>i&1);
     const rank=(u,w)=>({M:vt(pr(u),tr(u)),g:-1,w}),fo=(F,ids,g,w)=>({...face(F[ids[0]],F[ids[1]]),g,w});
     const first=f?[rank(A[2],-.5),fo(A,[0,1],1,.5)]:[rank(A[0],.5),fo(A,[1,2],0,-.5)];
     const later=(F,k,g)=>k?[rank(F[1],0),fo(F,[0,2],g,-1)]:[rank(F[0],2),rank(F[1],0),rank(F[2],2)];
     return {prep:pr(B[prep?2:0]),sign:(prep?-1:1)*(ord?-1:1),stages:[first,later(C,sc,2),ord?later(B,sb,4):later(A,sa,3),ord?later(A,sa,5):later(B,sb,6)],read:C.map(tr)};
   }
   return {settings,frame,face,pr,tr};
 }
 const ar={v:x=>x,plus:(x,y)=>x+y,mul:(x,y)=>x*y,div:(x,y)=>x/y,neg:x=>-x},geo=geometry(ar);
 function root(seed){const r=rng(seed),params=Array.from({length:3},()=>Array.from({length:3},()=> (r()*19|0)-9));for(const p of params){const F=geo.frame(p);for(let i=0;i<3;i++)for(let j=0;j<3;j++)near(dot(F[i],F[j]),+(i===j),1e-13,"frame orthogonal");const f=geo.face(F[0],F[2]);const test=mm(f.E,f.F);for(let i=0;i<4;i++)for(let j=0;j<4;j++)near(test[i][j],+(i===j),1e-13,"face coordinate parity")}return {seed,params,settings:Array.from({length:64},(_,i)=>geo.settings(params,i))}}
 const held=roots.map(root);
 function rotation(axis,t){const c=(1-t*t)/(1+t*t),s=2*t/(1+t*t);return axis==="y"?[[1,0,0,0],[0,c,0,s],[0,0,1,0],[0,-s,0,c]]:[[1,0,0,0],[0,c,-s,0],[0,s,c,0],[0,0,0,1]]}
 function truthMap(g,v){
   const gamma=[.025,.06,.48,.60,.52,.77,.71][g],s=1-[.004,.006,.035,.03,.025,.05,.04][g],c=(v===0?[.99,.98,.95,.96,.94,.93,.92]:[.98,.97,.94,.95,.93,.92,.91])[g],dep=.06;
   const D=[[1,0,0,0],[0,1-gamma,0,0],[0,0,1-gamma,0],[0,0,0,1]],amp=[[1,0,0,0],[0,c,0,0],[0,0,c,0],[1-c*c,0,0,c*c]],pol=[[1,0,0,0],[0,1-dep,0,0],[0,0,1-dep,0],[0,0,0,1-dep]],ry=rotation("y",[.035,-.045,.055,.06,-.04,.07,-.065][g]),rz=rotation("z",[.06,-.03,.08,-.055,.045,-.075,.06][g]*(v===0?1:-1));
   return ms(mm(rz,mm(ry,mm(pol,mm(amp,D)))),s);
 }
 const truth=[0,1].map(v=>Array.from({length:K},(_,g)=>truthMap(g,v))),RO=[[.96,.015,.025],[.012,.976,.012],[.008,.032,.96]];
 const scenarios=[{name:"matched_joint",maps:truth[0],read:RO,hidden:false,seed:0x0c74ca01},{name:"matched_phase_flip",maps:truth[1],read:RO,hidden:false,seed:0x0c74ca02},{name:"hidden_branch_memory",maps:truth[0],read:RO,hidden:true,seed:0x0c74ca03}];
 function multinomial(p,n,r){ck(p.every(x=>x>=-1e-12&&x<=1+1e-12),"probability");near(p.reduce((s,x)=>s+x,0),1,1e-12,"probability sum");let t=0;const cum=p.map(x=>t+=Math.max(0,x));cum[cum.length-1]=1;const c=vec(p.length);for(let i=0;i<n;i++){const u=r();let j=0;while(u>=cum[j])j++;c[j]++}return c}
 function ratios(data,read){
   const maps=[];
   for(let g=0;g<K;g++){
     const r=data.filter(x=>x.g===g),M=Array.from({length:4},()=>Array(4));
     const obs=(row,input,sign)=>{const z=r.filter(x=>x.input===input&&x.sign===sign&&(row===0||x.measure===row));ck(z.length===(row===0?3:1),"cal grouping");return {n:z.reduce((s,x)=>s+(row===0?x.counts[0]+x.counts[1]:x.counts[0]-x.counts[1]),0),d:N*z.length}};
     for(let j=0;j<4;j++){let tn=0,td=0;for(let i=1;i<4;i++){const p=obs(j,i,1),m=obs(j,i,-1);ck(p.d===m.d,"denominator");M[j][i]=[p.n-m.n,2*p.d];tn+=p.n+m.n;td+=p.d+m.d}M[j][0]=[tn,td]}
     maps.push(M)
   }
   return {maps,read:read.map(r=>r.counts.map(c=>[c,N]))};
 }
 function fitRat(r,div){return {maps:r.maps.map(M=>M.map(row=>row.map(([n,d])=>div(n,d)))),read:r.read.map(row=>row.map(([n,d])=>div(n,d))) }}
 function calibrate(S){const r=rng(S.seed),data=[],read=[];for(let g=0;g<K;g++)for(let i=1;i<4;i++)for(const sign of [1,-1])for(let j=1;j<4;j++){const v=[1,0,0,0];v[i]=sign;const w=mv(S.maps[g],v);data.push({g,input:i,sign,measure:j,counts:multinomial([(w[0]+w[j])/2,(w[0]-w[j])/2,1-w[0]],N,r)})}for(let j=0;j<3;j++)read.push({input:j,counts:multinomial(S.read[j],N,r)});return {data,read,fit:fitRat(ratios(data,read),(n,d)=>n/d)}}
 const D=1n<<30n;
 function radius(n,d){let l=0n,h=D;const x=BigInt(n)*D*D,y=BigInt(d);while(l<h){const m=(l+h)>>1n;if(m*m*y>=x)h=m;else l=m+1n}ck(l*l*y>=x&&(l===0n||(l-1n)*(l-1n)*y<x),"dyadic radius");return Number(l)/Number(D)}
 const er=Array.from({length:4},(_,j)=>Array.from({length:4},(_,i)=>j===0?(i===0?radius(1,3*N):radius(1,N)):(i===0?radius(4,N):radius(12,N)))),rr=radius(6,N);
 let num=1n,fac=1n,power=1n;for(let i=1n;i<=16n;i++){fac*=i;power*=12n;num=num*i+power}ck(num*25n>2n*BigInt(scenarios.length*(K*16+9))*1000n*fac,"calibration union");
 function restricted(fit){return {maps:fit.maps.map((_,i)=>{const j=i===5?3:i===6?4:i,s=fit.maps[j][0][0],b=Math.min(s,Math.max(0,fit.maps[j][1][1]));return [[s,0,0,0],[0,b,0,0],[0,0,b,0],[0,0,0,s]]}),read:eye(3)}}
 function apply(f,x,model,prior,hidden){
   if(f.g<0)return {y:mv(f.M,x),loss:0};
   const v=mv(f.E,x);let w=mv(model.maps[f.g],v);
   if(hidden&&prior&&f.g>=3)w=mv(rotation("y",f.g%2?.18:-.16),w);
   return {y:mv(f.F,w),loss:v[0]-w[0]}
 }
 function dist(R,model,hidden=false){
   let witness=0,minPath=1;const settings=[];
   for(const S of R.settings){const bins=new Map(),joint=[];let loss=0;
     function visit(x,w,i,path,prior){
       if(i===4){const p=S.read.map(r=>dot(r,x));for(let j=0;j<3;j++){const v=p.reduce((z,q,l)=>z+q*model.read[l][j],0),score=w*(1-j);joint.push({id:path+j,p:v,score,leak:false});bins.set(score,(bins.get(score)||0)+v)}return}
       let mass=0;
       for(let j=0;j<S.stages[i].length;j++){const f=S.stages[i][j],v=apply(f,x,model,prior,hidden);mass+=v.y[0]+v.y[1]+v.y[2]+v.loss;if(f.g>=0){loss+=v.loss;joint.push({id:path+j+"L",p:v.loss,score:0,leak:true})}visit(v.y,w*f.w,i+1,path+j,prior||f.g>=0)}
       near(mass,x[0]+x[1]+x[2],2e-12,"branch mass");
     }
     visit(S.prep,S.sign,0,"",false);
     const b=[...bins].sort((a,b)=>a[0]-b[0]).map(([score,p])=>({score,p,leak:false}));b.push({score:0,p:loss,leak:true});
     minPath=Math.min(minPath,...joint.map(x=>x.p));near(joint.reduce((s,x)=>s+x.p,0),1,2e-12,"joint mass");near(b.reduce((s,x)=>s+x.p,0),1,2e-12,"score mass");
     const mean=b.reduce((z,x)=>z+x.score*x.p,0),second=b.reduce((z,x)=>z+x.score*x.score*x.p,0),range=Math.max(...b.map(x=>x.score))-Math.min(...b.map(x=>x.score));
     witness+=mean;settings.push({bins:b,joint,mean,variance:second-mean*mean,range,loss});
   }
   return {witness,settings,minPath}
 }
 function allocate(pred){
   const w=pred.settings.map(s=>Math.sqrt(Math.max(0,s.variance)+.02*s.range*s.range)),cnt=vec(64),active=Array.from({length:64},(_,i)=>i);let left=BUDGET/2,mass=w.reduce((s,x)=>s+x,0);
   while(true){const low=active.filter(i=>left*w[i]/mass<MIN/2);if(!low.length)break;for(const i of low){cnt[i]=MIN/2;left-=MIN/2;mass-=w[i];active.splice(active.indexOf(i),1)}}
   const p=active.map(i=>({i,v:left*w[i]/mass}));for(const x of p)cnt[x.i]=Math.floor(x.v);const n=BUDGET/2-cnt.reduce((s,x)=>s+x,0);p.sort((a,b)=>(b.v%1)-(a.v%1)||a.i-b.i);ck(n>=0&&n<=p.length,"rounding");for(let j=0;j<n;j++)cnt[p[j].i]++;
   const out=cnt.map(x=>2*x);ck(out.reduce((s,x)=>s+x,0)===BUDGET&&out.every(x=>x>=MIN&&x%2===0),"allocation");return out
 }
 function sample(actual,ns,seed){
   ck(actual.minPath>=-1e-10,"true CP probabilities");const r=rng(seed),data=[];let mean=0,varHat=0,H=0,maxRange=0;
   for(let i=0;i<64;i++){const s=actual.settings[i],n=ns[i],p=s.bins.map(x=>Math.max(0,x.p));let acc=0;const cdf=p.map(x=>acc+=x);cdf[cdf.length-1]=1;function draw(){const u=r();let j=0;while(u>=cdf[j])j++;return j}const k=p.length,c=vec(k),pairCounts=vec(k*k);let vv=0;for(let j=0;j<n/2;j++){const x=draw(),y=draw();c[x]++;c[y]++;pairCounts[x*k+y]++;vv+=(s.bins[x].score-s.bins[y].score)**2/2}ck(c.reduce((s,x)=>s+x,0)===n&&pairCounts.reduce((s,x)=>s+x,0)===n/2,"paired count");mean+=c.reduce((z,x,j)=>z+x*s.bins[j].score,0)/n;varHat+=vv/(n/2)/n;H+=(s.range*s.range/(2*n))**2/(n/2);maxRange=Math.max(maxRange,s.range/n);data.push({setting:i,shots:n,labels:s.bins.map(({score,leak})=>({score,leak})),counts:c,pairs:pairCounts})}
   const upper=varHat+Math.sqrt(H*Math.log(1/alpha)/2),log=Math.log(2/alpha),rad=Math.sqrt(2*upper*log)+2*maxRange*log/3;return {mean,rad,varHat,upper,data}
 }
 function discrepancy(A,B){let s=0,m=0;for(let i=0;i<64;i++){const x=A.settings[i].joint,y=B.settings[i].joint;ck(x.length===y.length,"path arity");let d=0;for(let j=0;j<x.length;j++){ck(x[j].id===y[j].id&&x[j].score===y[j].score,"path identity");d+=Math.abs(x[j].p-y[j].p)/2}s+=d;m=Math.max(m,d)}return {mean:s/64,max:m}}
 return {N,BUDGET,MIN,target,roots,K,alpha,cells,scenarios,held,er,rr,geometry,ar,ck,near,vec,mat,eye,trans,ratios,fitRat,calibrate,restricted,dist,allocate,sample,discrepancy,stats:()=>({checks,max_error:maxError})}
}
