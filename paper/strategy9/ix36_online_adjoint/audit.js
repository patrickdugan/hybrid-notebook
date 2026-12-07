"use strict";
function study(parent){
 const ok=(x,m)=>{if(!x)throw Error(m)},keys=["na","nm","wa","wm","visits","slots"],mk=()=>Object.fromEntries(keys.map(k=>[k,0])),score=(w,H)=>(w.na||0)+(w.nm||0)+(w.visits||0)+(w.slots||0)+H*((w.wa||0)+(w.wm||0)),sum=(a,b)=>Object.fromEntries(keys.map(k=>[k,(a[k]||0)+(b[k]||0)])),ab=x=>x<0n?-x:x,Q=1n<<96n;
 function sqrt(n){if(n<2n)return n;let x=1n<<BigInt(Math.ceil(n.toString(2).length/2));for(;;){const y=(x+n/x)>>1n;if(y>=x)return x;x=y}}
 function mids(d){let a=[[Q,Q],[0n,0n],[-Q,-Q],[0n,0n]];while(a.length<8*d){const n=a.length,b=[];for(let j=0;j<2*n;j++){if(!(j&1)){b.push(a[j/2]);continue}const [l,u]=a[j%n],lo=sqrt((Q+l)*Q/2n),v=(Q+u)*Q/2n,hi=sqrt(v),ceil=hi+BigInt(hi*hi!==v);b.push(n<2*j&&2*j<3*n?[-ceil,-lo]:[lo,ceil])}a=b}let k=1;const m=[];for(let j=0;j<d;j++){m.push(a[k][0]+a[k][1]);k=k*5%(8*d)}ok(m.every(x=>x!==0n),"midpoint nonzero");return m}
 function kcost(n,wide){const w=mk(),A=wide?"wa":"na",M=wide?"wm":"nm";if(n<=16){w[A]=w[M]=w.visits=n*n;w.slots=2*n;return w}const t=kcost(n/2,wide);for(const k of keys)w[k]=3*t[k];w[A]+=6*n;w.visits+=3*n;w.slots+=5*n;return w}
 function convcost(d,k,l,wide){const a=mk(),b=kcost(d,wide),A=wide?"wa":"na",M=wide?"wm":"nm";a[A]=a[M]=a.visits=k*l;a.slots=d;b[A]+=d;b.visits+=d;b.slots+=d;return score(a,1)<=score(b,1)?a:b}
 function forecast(d,k,H,h){return {F:score(convcost(d,k,h,false),H)+d+4*H*Math.min(d,k*h),G:h*(1+2*H)+2*H}}
 function eagerCost(d,k,H){return score(sum({...mk(),visits:3*d,slots:3*d+2*k},convcost(d,k,d,true)),H)}
 function init(d,c,B,mode){return {d,c,B,mode,owned:new Set(),credit:new Map(),C:0,full:false,paid:0,book:0,control:0,queries:0,buys:0,fullAt:null}}
 function step(st,request){
  const {S,F,G}=request,a={arm:0,new:[],full:0,buyCost:0,service:F,control:0,credit:0};
  const tick=(n=1)=>{a.control+=n;st.control+=n};
  const full=()=>{ok(!st.full,"duplicate full");st.full=true;st.fullAt=st.queries+1;a.full=1;a.buyCost+=st.B;tick(3)};
  const buy=j=>{ok(!st.owned.has(j),"duplicate coordinate");st.owned.add(j);st.buys++;a.new.push(j);a.buyCost+=st.c[j];tick(4)};
  const cached=()=>{a.arm=st.full?1:2;a.service=G};tick(3);
  if(F>G){if(st.full)cached();else if(st.mode==="eager"){tick(3);if(st.C+F-G>=st.B){const inc=st.B-st.C;st.C+=inc;a.credit+=inc;full();cached()}else{st.C+=F-G;a.credit+=F-G;tick(2)}}else{
   const missing=[];for(const j of S){tick();if(!st.owned.has(j))missing.push(j)}
   if(!missing.length)cached();else{let budget=F-G;for(const j of missing){tick(2);if(st.full)break;if(st.C===st.B){full();break}
   const old=st.credit.get(j)||0,c=st.c[j],inc=Math.min(budget,c-old,st.B-st.C);ok(inc>=0,"credit range");st.C+=inc;a.credit+=inc;budget-=inc;st.credit.set(j,old+inc);tick(8);if(old+inc===c)buy(j);if(st.C===st.B){full();break}if(budget===0)break}
   if(st.full)cached();else{let all=true;for(const j of S){tick();if(!st.owned.has(j)){all=false;break}}if(all)cached();else ok(budget===0,"rental credit")}}
  }}
  st.paid+=a.buyCost+a.service;st.book+=Math.min(F,G);st.queries++;ok(st.C<=st.B,"credit cap");
  if(st.mode==="partial"){ok([...st.credit.values()].reduce((s,x)=>s+x,0)===st.C,"credit conservation");ok(st.paid-st.book<=3*st.C,"partial invariant")}else ok(st.paid-st.book<=2*st.C,"eager invariant");return a;
 }
 function fixedModel(req,c,B){let forward=0,baseline=0;const seen=new Set();for(const r of req){forward+=r.F;baseline+=Math.min(r.F,r.G);if(r.F>r.G)for(const j of r.S)seen.add(j)}return {forward,global:B+baseline,lazy:baseline+[...seen].reduce((a,j)=>a+c[j],0),baseline}}
 function optimum(req,c,B){const base=req.reduce((a,r)=>a+Math.min(r.F,r.G),0);let v=base+B;for(let mask=0;mask<2**c.length;mask++){let cost=base;for(let j=0;j<c.length;j++)if(mask&(1<<j))cost+=c[j];for(const r of req)if(r.F>r.G&&r.S.some(j=>!(mask&(1<<j))))cost+=r.F-r.G;v=Math.min(v,cost)}return v}
 const exactSmall={sequences:0,prefixes:0,partialWorst:0,eagerWorst:0,partialExcessWorst:0,eagerExcessWorst:0,witness:null};
 for(const c of [[1,3,5],[0,2,4],[4,4,4]])for(const B of [0,3,8,17]){
  const reqs=[];for(let mask=1;mask<8;mask++)for(const rent of [1,5])reqs.push({S:[0,1,2].filter(j=>mask&(1<<j)),F:rent+2,G:2});reqs.push({S:[0,1,2],F:1,G:4});
  function walk(seq,depth){if(depth===4){exactSmall.sequences++;const a=init(3,c,B,"partial"),b=init(3,c,B,"eager"),prefix=[];for(const r of seq){prefix.push(r);step(a,r);step(b,r);const opt=optimum(prefix,c,B),f=fixedModel(prefix,c,B),eopt=Math.min(f.forward,f.global),base=f.baseline,av=a.paid-base,bv=b.paid-base,ov=opt-base,ev=eopt-base;ok(av<=3*ov&&bv<=2*ev,"competitive inequality");exactSmall.prefixes++;exactSmall.partialWorst=Math.max(exactSmall.partialWorst,a.paid/opt);exactSmall.eagerWorst=Math.max(exactSmall.eagerWorst,b.paid/eopt);if(ov>0&&av/ov>exactSmall.partialExcessWorst){exactSmall.partialExcessWorst=av/ov;exactSmall.witness={c,B,seq:prefix.slice(),online:a.paid,opt,baseline:base}}if(ev>0)exactSmall.eagerExcessWorst=Math.max(exactSmall.eagerExcessWorst,bv/ev)}return}for(const r of reqs)walk([...seq,r],depth+1)}walk([],0)
 }
 let seed=35061207;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>8};
 function indices(d,k){const a=Array.from({length:d},(_,i)=>i);for(let i=0;i<k;i++){const j=i+rng()%(d-i);[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,k)}
 const streams=[],groups=[];let bidx=0,checks=0;
 for(const d of [8,32,128,512,1024]){const m=mids(d);for(const family of ["zero","sparse","quarter","dense"]){if(d===1024&&family!=="dense"&&family!=="sparse")continue;
  const k=family==="zero"?0:family==="sparse"?Math.max(1,d/16):family==="quarter"?d/4:d,f=Array(d).fill(0n);for(const j of indices(d,k))f[j]=BigInt((rng()%2?1:-1)*(1+rng()%31));
  const fn=f.flatMap((x,i)=>x===0n?[]:[[i,x]]),eta=fn.reduce((s,[,x])=>s+ab(x),0n),adj=new Map();
  const get=j=>{if(!adj.has(j)){let v=0n;for(const [i,x] of fn){const t=i+j;v+=(t>=d?-x:x)*m[t%d]}adj.set(j,v)}return adj.get(j)};const gr={d,family,k,streams:[]};
  for(const pattern of ["dense","fresh_sparse","reused_sparse"]){const b=parent.batches[bidx++],seen=new Set(),fixed=indices(d,Math.max(1,d/16)),rows=[];
   ok(b.d===d&&b.family===family&&b.pattern===pattern&&b.kernelNonzeros===k&&b.eta===String(eta),"parent identity");
   for(let q=0;q<b.queryCount;q++){const h=Array(d).fill(0n),js=pattern==="dense"?Array.from({length:d},(_,i)=>i):pattern==="fresh_sparse"?indices(d,Math.max(1,d/16)):fixed;for(const j of js)h[j]=BigInt((rng()%2?1:-1)*(1+rng()%31));const hn=h.flatMap((x,j)=>x===0n?[]:[[j,x]]),S=hn.map(x=>x[0]);let miss=0;for(const j of S){if(!seen.has(j)){seen.add(j);miss++}}const a=b.rows[q],center=hn.reduce((s,[j,x])=>s+x*get(j),0n);
    ok(a.nonzero===S.length&&a.cacheMisses===miss,"support");ok(a.center===String(center),"center");checks+=2;
    for(const H of [1,4,16]){const F=score(a.costs.forward,H),G=score(a.costs.global,H),L=score(a.costs.lazy,H),price=k*(1+2*H)+1,P=forecast(d,k,H,S.length);ok(F<=P.F&&G<=P.G,"quote");ok(L===G+price*miss,"lazy price");ok(score(b.cacheBuild,H)===eagerCost(d,k,H),"build");checks+=3}
    rows.push({S,trace:a,source:pattern+":"+q})}
   ok(d+4*k+rows.reduce((s,r)=>s+d+4*r.S.length,0)===score(b.common,1),"common");checks++;
   const stream={id:`${d}:${family}:${pattern}`,d,k,family,pattern,rows,kind:"frozen",build:b.cacheBuild,tightExtra:b.tightExtra};streams.push(stream);gr.streams.push(stream)
  }groups.push(gr)
 }}ok(bidx===parent.batches.length,"complete parent");
 for(const g of groups){const [dense,fresh,reused]=g.streams;for(const order of [[reused,fresh,dense],[dense,reused,fresh]])streams.push({id:`${g.d}:${g.family}:shift_${order[0].pattern}`,d:g.d,k:g.k,family:g.family,pattern:"shift",kind:"derived_shift",rows:order.flatMap(s=>s.rows.slice(0,4)),build:dense.build,tightExtra:dense.tightExtra})}
 const batches=[];
 for(const s of streams)for(const H of [1,4,16]){
  const B=eagerCost(s.d,s.k,H),c=Array(s.d).fill(s.k*(1+2*H)+1),model=s.rows.map(r=>({S:r.S,...forecast(s.d,s.k,H,r.S.length)})),traces=s.rows.map(r=>({S:r.S,F:score(r.trace.costs.forward,H),G:score(r.trace.costs.global,H),T:score(r.trace.costs.tight,H)})),eager=init(s.d,c,B,"eager"),partial=init(s.d,c,B,"partial");
  let common=s.d+4*s.k,fa=0,ga=B,ta=B+score(s.tightExtra,H),la=0,actualE=0,actualP=0;const actualSeen=new Set(),prefix=[],events=[];
  for(let j=0;j<model.length;j++){
   const r=model[j],a=traces[j];common+=s.d+4*r.S.length;const e=step(eager,r),p=step(partial,r),charge=x=>x.buyCost+(x.arm===0?a.F:a.G);actualE+=charge(e);actualP+=charge(p);fa+=a.F;ga+=Math.min(a.F,a.G);ta+=Math.min(a.F,a.T);la+=Math.min(a.F,a.G);if(a.F>a.G)for(const i of a.S)if(!actualSeen.has(i)){actualSeen.add(i);la+=c[i]}
   const f=fixedModel(model.slice(0,j+1),c,B),opt=Math.min(f.forward,f.global,f.lazy);ok(partial.paid-f.baseline<=3*(opt-f.baseline),"model ratio");ok(eager.paid-f.baseline<=2*(Math.min(f.forward,f.global)-f.baseline),"eager ratio");ok(actualE<=eager.paid&&actualP<=partial.paid,"realized upper");checks+=3;
   const pack=x=>[x.arm,x.full,x.new.length,x.buyCost,x.service,x.control,x.credit];events.push([s.rows[j].source,r.S.length,r.F,r.G,a.F,a.G,...pack(e),...pack(p)]);
   if([1,2,4,8,12,16].includes(j+1)||j===model.length-1){const re=init(s.d,c,B,"eager"),rp=init(s.d,c,B,"partial");for(const q of model.slice(0,j+1)){step(re,q);step(rp,q)}ok(re.paid===eager.paid&&rp.paid===partial.paid&&rp.fullAt===partial.fullAt&&rp.control===partial.control,"prefix");checks++;
    const fixed=[common+fa,common+ga,common+ta,common+la],best=Math.min(...fixed),actual=[common+actualE+eager.control,common+actualP+partial.control];
    prefix.push({queries:j+1,model:[f.baseline,f.forward,f.global,f.lazy,eager.paid,partial.paid],common,fixed,actual,ratio:actual.map(x=>x/best),wins:actual.map(x=>x<fixed[0]),control:[eager.control,partial.control],purchases:[eager.fullAt,partial.fullAt,partial.buys]})
   }
  }batches.push({id:s.id,kind:s.kind,d:s.d,H,B,coordinateCost:c[0],prefix,events})
 }
 const stats=[];for(const kind of ["frozen","derived_shift"])for(const H of [1,4,16])for(const q of [1,2,4,8,12,16]){const xs=batches.filter(b=>b.kind===kind&&b.H===H).flatMap(b=>b.prefix.filter(p=>p.queries===q));if(!xs.length)continue;const row={kind,H,q,batches:xs.length};for(const [i,k] of ["eager","partial"].entries()){const ratios=xs.map(p=>p.ratio[i]).sort((a,b)=>a-b),f=xs.reduce((s,p)=>s+p.fixed[0],0),a=xs.reduce((s,p)=>s+p.actual[i],0);row[k]={wins:xs.filter(p=>p.wins[i]).length,medianRatio:ratios[Math.floor((ratios.length-1)/2)],worstRatio:ratios.at(-1),aggregateRelativeToForward:a/f,aggregateCost:a,forwardCost:f}}stats.push(row)}
 return {schema:"ix36-online-adjoint-admission-v1",scope:"Trace-driven online replay of IX35 synthetic integer contractions; no new hardware or measured runtime.",parentSchema:parent.schema,qpu_seconds:0,exactSmall,checks,originalStreams:54,derivedStreams:streams.length-54,onlineRuns:batches.length,columns:{events:["source","nonzero","quoteF","quoteG","actualF","actualG","eager_arm","eager_full_purchase","eager_new_coordinate_count","eager_purchase_cost","eager_quoted_service","eager_control_count","eager_credit","partial_arm","partial_full_purchase","partial_new_coordinate_count","partial_purchase_cost","partial_quoted_service","partial_control_count","partial_credit"],arm:{"0":"forward","1":"full_cache","2":"partial_cache"},prefix_model:["baseline","forward","full","all_needed_lazy","eager_paid","partial_paid"],prefix_fixed:["forward","global","tight","lazy"],prefix_actual:["eager","partial"],prefix_purchases:["eager_full_query","partial_full_query","partial_coordinate_count"]},stats,batches}
}
const fs=require("node:fs"),path=require("node:path");const load=p=>JSON.parse(fs.readFileSync(path.join(__dirname,p),"utf8"));const r=study(load("../ix35_cached_adjoint/results.json"));const chunks=Array.from({length:9},(_,i)=>r.batches.slice(30*i,30*(i+1)));delete r.batches;if(process.argv.includes("--check")){if(JSON.stringify(load("results.json"))!==JSON.stringify(r))throw Error("summary mismatch");for(let i=0;i<chunks.length;i++)if(JSON.stringify(load("traces/part"+i+".json"))!==JSON.stringify(chunks[i]))throw Error("trace mismatch "+i)}console.log(JSON.stringify(r,null,2));
