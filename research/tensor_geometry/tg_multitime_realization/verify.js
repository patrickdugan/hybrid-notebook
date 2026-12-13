"use strict";
// MT06: exact three-port all-overlap formulas and causal tensor realization.
// Node >=18, no packages; all proof checks are integer arithmetic.
const min=(a,b)=>a<b?a:b;
const max=(a,b)=>a>b?a:b;
const sum=a=>a.reduce((x,y)=>x+y,0n);
const prod=a=>a.reduce((x,y)=>x*y,1n);
function ok(x,m){if(!x)throw Error(m)}
function gcd(a,b){while(b){[a,b]=[b,a%b]}return a}
function frac(a,b=1n){const g=gcd(a,b);return b/g===1n?String(a/g):(a/g)+"/"+(b/g)}
function rng(seed){let x=seed>>>0;return n=>{x^=x<<13;x^=x>>>17;x^=x<<5;x>>>=0;return x%n}}
function perms(a){if(!a.length)return [[]];return a.flatMap((x,i)=>perms(a.filter((_,j)=>j!==i)).map(p=>[x,...p]))}
function labels(d){
  let a=[[]];for(const n of d)a=a.flatMap(x=>Array.from({length:n},(_,i)=>[...x,i]));return a;
}
function width(d){let n=0;for(let k=1n;k<d;k*=2n)n++;return n}
function trip(d,departure,caps){
  const dim=d.map(BigInt),[h,U,T,W,k]=caps.map(BigInt);
  const left=[0,1],right=departure.slice(1),last=departure[2];
  const ldim=dim.map((z,i)=>i===0?min(z,h):z),rdim=dim.map((z,i)=>i===last?min(z,k):z);
  let M,allowedL,allowedR;
  if(right.includes(0)&&right.includes(1)){
    const cap=min(U,min(W,min(ldim[0],rdim[0])*min(ldim[1],rdim[1])));
    M=cap*dim[2];
    allowedL=allowedR=x=>x[0]<Number(min(ldim[0],rdim[0]))&&x[1]<Number(min(ldim[1],rdim[1]))&&BigInt(x[0])*min(ldim[1],rdim[1])+BigInt(x[1])<cap;
  }else{
    const B=left.find(i=>right.includes(i)),A=left.find(i=>i!==B),C=right.find(i=>i!==B);
    const a=ldim[A],b=min(ldim[B],rdim[B]),c=rdim[C];
    const uu=min(U,a*ldim[B]),vv=min(W,c*rdim[B]);
    const p=uu/a,q=vv/c,z=min(b,min(p,q));
    M=z*a*c;
    if(z<b)M+=min(a,max(0n,uu-a*z))*min(c,max(0n,vv-c*z));
    allowedL=x=>BigInt(x[B])<ldim[B]&&BigInt(x[A])<a&&BigInt(x[B])*a+BigInt(x[A])<uu;
    allowedR=x=>BigInt(x[B])<rdim[B]&&BigInt(x[C])<c&&BigInt(x[B])*c+BigInt(x[C])<vv;
  }
  const retained=min(M,T);
  return {M:retained,join:M,D:prod(dim),support:()=>{
    const S=labels(d).filter(x=>allowedL(x)&&allowedR(x));
    ok(BigInt(S.length)===M,"join count");
    return S.slice(0,Number(retained));
  }};
}
function masks(n,k){
  const out=[];for(let m=0;m<2**n;m++){let z=m,p=0;while(z){z&=z-1;p++}if(p===k)out.push(m)}return out;
}
function bruteTrip(d,dep,caps){
  const [h,U,T,W,k]=caps,last=dep[2],L=[0,1],R=dep.slice(1);
  const l=labels(L.map(i=>d[i])).filter(x=>x[0]<h),r=labels(R.map(i=>d[i])).filter(x=>x[R.indexOf(last)]<k);
  const lm=masks(l.length,Math.min(U,l.length)),rm=masks(r.length,Math.min(W,r.length));
  const key=x=>x.join(",");
  const li=new Map(l.map((x,i)=>[key(x),i])),ri=new Map(r.map((x,i)=>[key(x),i]));
  const pairs=labels(d).map(x=>[li.get(key(L.map(i=>x[i]))),ri.get(key(R.map(i=>x[i])))]).filter(x=>x.every(v=>v!==undefined));
  let best=0;
  for(const a of lm)for(const b of rm){
    let n=0;for(const [i,j] of pairs)if((a&(1<<i))&&(b&(1<<j)))n++;
    best=Math.max(best,n);if(best>=T)return BigInt(T);
  }
  return BigInt(best);
}
function validate(d,dep,caps,z){
  const active=[[0],[0,1],[0,1,2],dep.slice(1),[dep[2]]],S=z.support();
  ok(BigInt(S.length)===z.M,"retained support");
  for(let j=0;j<5;j++)ok(new Set(S.map(x=>active[j].map(i=>x[i]).join(","))).size<=caps[j],"cap overflow");
}
function oldBounds(d,dep,caps){
  const active=[[0],[0,1],[0,1,2],dep.slice(1),[dep[2]]];
  let U=prod(d.map(BigInt));
  for(let m=0;m<32;m++){
    let c=1n;const hit=new Set();
    for(let j=0;j<5;j++)if(m&(1<<j)){c*=BigInt(caps[j]);for(const i of active[j])hit.add(i)}
    for(let i=0;i<3;i++)if(!hit.has(i))c*=BigInt(d[i]);U=min(U,c);
  }
  function spectral(arr,ret,cap){
    let x=[1n];for(let j=0;j<3;j++){x=x.flatMap(v=>Array(d[arr[j]]).fill(v));x=x.map((v,i)=>i<cap[j]?v:0n)}
    for(let j=0;j<3;j++){const y=[],n=d[ret[j]];for(let i=0;i<x.length;i+=n)y.push(sum(x.slice(i,i+n)));x=y;if(j<2)x=x.map((v,i)=>i<cap[j+3]?v:0n)}
    return x[0];
  }
  const f=spectral([0,1,2],dep,caps),r=spectral(dep.slice().reverse(),[2,1,0],caps.slice().reverse());
  return {multicut:U,forward:f,reverse:r,combined:min(U,min(f,r))};
}
function frontier(d,dep,B,target){
  const D=prod(d.map(BigInt)),pts=new Map();let cases=0;
  function rec(w){
    if(w.length<5){for(let b=0;b<=B[w.length];b++)rec([...w,b]);return}
    const M=trip(d,dep,w.map(b=>1n<<BigInt(b))).M,C=BigInt(w.reduce((x,y)=>x+y,0));
    const old=pts.get(M);if(!old||C<old.C)pts.set(M,{M,C,w});cases++;
  }rec([]);
  const h=[];
  for(const p of [...pts.values()].sort((a,b)=>a.M<b.M?-1:a.M>b.M?1:0)){
    while(h.length&&h.at(-1).C>=p.C)h.pop();
    while(h.length>=2){const a=h.at(-2),b=h.at(-1);if((b.C-a.C)*(p.M-b.M)<(p.C-b.C)*(b.M-a.M))break;h.pop()}
    h.push(p);
  }
  const [n,dn]=target.map(BigInt),F=n*D;let cost="INFEASIBLE";
  if(F<=dn*h[0].M)cost=String(h[0].C);
  else for(let i=1;i<h.length;i++)if(F<=dn*h[i].M){const a=h[i-1],b=h[i],den=dn*(b.M-a.M);cost=frac(a.C*den+(F-dn*a.M)*(b.C-a.C),den);break}
  return {cases,vertices:h.map(x=>({f:frac(x.M,D),cost:String(x.C),widths:x.w})),target:frac(n,dn),cost};
}
// Rational real isometries: first columns of products of 3-4-5 plane rotations.
function iso(rows,cols,rnd){
  ok(rows>=cols,"isometry shape");
  let a=Array.from({length:rows},(_,i)=>Array.from({length:cols},(_,j)=>i===j?1n:0n)),den=1n;
  for(let t=0;t<rows*2;t++){
    if(rows===1)break;const i=rnd(rows),j=(i+1+rnd(rows-1))%rows;
    const u=a[i],v=a[j];a=a.map((x,k)=>k===i?x.map((z,l)=>3n*z+4n*v[l]):k===j?x.map((z,l)=>3n*z-4n*u[l]):x.map(z=>5n*z));den*=5n;
  }
  for(let i=0;i<cols;i++)for(let j=0;j<cols;j++)ok(sum(a.map(r=>r[i]*r[j]))===(i===j?den*den:0n),"isometry");
  return {a,den};
}
function sign(x,s){let p=0;for(let z=x&s;z;z&=z-1)p^=1;return p?-1n:1n}
function design(d){const L=2**width(BigInt(d)),out=[];for(let t=0;t<d;t++)for(let s=0;s<L;s++)out.push([t,s]);return {L,out}}
// U|x> = sign(x,s)|x+t mod d>. U is real orthogonal.
function checkTwirl(core,d,r0,r1){
  const {L,out}=design(d),n=r0*d;let checks=0;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const m=Math.floor(i/d),x=i%d,v=Math.floor(j/d),y=j%d;
    let q=0n;
    for(const [t,s] of out)for(let k=0;k<r1;k++)
      q+=sign(x,s)*sign(y,s)*core.a[((x+t)%d)*r1+k][m]*core.a[((y+t)%d)*r1+k][v];
    ok(q===(i===j?BigInt(L)*core.den*core.den:0n),"Kraus completeness");checks++;
  }
  return checks;
}
function contract(cores,events,ranks,x,choices,twirl){
  let state=[1n];
  for(let j=0;j<events.length;j++){
    const e=events[j],r=ranks[j+1],d=e.d;
    let y=x[j],s=1n;
    if(twirl){const [t,mask]=choices[e.id];y=(y+t)%d;s=sign(x[j],mask)}
    const next=Array(r).fill(0n);
    for(let m=0;m<state.length;m++)for(let k=0;k<r;k++)next[k]+=s*state[m]*cores[j].a[y*r+k][m];
    state=next;
  }
  return state[0];
}
function tensorFixture(d,order,rnd){
  const events=order.map(([id,incoming])=>({id,d:d[id],incoming})),N=events.length;
  const ranks=[1];let left=1,right=d.reduce((a,b)=>a*b*b,1);
  for(let j=0;j<N;j++){
    left*=events[j].d;right/=events[j].d;
    const lo=Math.ceil(ranks[j]/events[j].d),hi=Math.min(4,left,right,ranks[j]*events[j].d);
    ranks.push(lo+rnd(hi-lo+1));
  }
  const cores=events.map((e,j)=>iso(e.d*ranks[j+1],ranks[j],rnd));
  const den=prod(cores.map(c=>c.den)),all=labels(events.map(e=>e.d));
  const base=all.map(x=>contract(cores,events,ranks,x,null,false)),norm=sum(base.map(x=>x*x));
  ok(norm===den*den,"tensor normalization");
  const bell=x=>d.every((_,id)=>{const p=events.findIndex(e=>e.id===id&&e.incoming),q=events.findIndex(e=>e.id===id&&!e.incoming);return x[p]===x[q]});
  const overlap=sum(base.filter((_,i)=>bell(all[i])));
  let comp=0,branches=0,amplitudes=0;
  for(let j=0;j<N;j++)if(events[j].incoming)comp+=checkTwirl(cores[j],events[j].d,ranks[j],ranks[j+1]);
  const options=d.map(z=>design(z).out),choiceSets=labels(options.map(x=>x.length));
  const cases=d.length<=2?choiceSets:choiceSets.filter((_,i)=>i%Math.max(1,Math.floor(choiceSets.length/20))===0).slice(0,24);
  for(const cs of cases){
    const ch=cs.map((z,i)=>options[i][z]),v=all.map(x=>contract(cores,events,ranks,x,ch,true));
    const nn=sum(v.map(z=>z*z)),oo=sum(v.filter((_,i)=>bell(all[i])));
    ok(nn===norm&&oo===overlap,"twirled branch norm/overlap");branches++;
    for(let i=0;i<all.length;i++){
      const x=all[i],y=x.map((z,j)=>(z+ch[events[j].id][0])%events[j].d);
      let index=0;for(let j=0;j<N;j++)index=index*events[j].d+y[j];
      const s=prod(x.map((z,j)=>sign(z,ch[events[j].id][1])));
      ok(v[i]===s*base[index],"branch amplitude");amplitudes++;
    }
  }
  const total=prod(d.map(z=>BigInt(z)*BigInt(design(z).L)));
  ok(total===BigInt(choiceSets.length),"uniform history normalization");
  return {comp,branches,amplitudes,nonzero:overlap!==0n};
}
// Incidence-class grouping: retain only the binding cuts; each class
// is a mixed-radix port spanning its consecutive active-cut indices.
function grouped(ports,caps){
  const times=[...new Set(ports.flatMap(p=>[p[0],p[1]]))].sort((a,b)=>a-b);
  const active=times.slice(1).map((t,j)=>ports.map(([s,e])=>s<=times[j]&&e>=t));
  ok(active.length===caps.length,"group caps");
  const binding=active.map((row,j)=>prod(ports.filter((_,i)=>row[i]).map(p=>BigInt(p[2])))>BigInt(caps[j])?j:-1).filter(j=>j>=0);
  const classes=new Map(),free=[];
  for(let i=0;i<ports.length;i++){
    const J=binding.map((j,k)=>active[j][i]?k:-1).filter(k=>k>=0);
    if(!J.length){free.push(i);continue}
    ok(J.every((v,k)=>v===J[0]+k),"nonconsecutive incidence");
    const key=J.join(",");
    if(!classes.has(key))classes.set(key,{first:J[0],last:J.at(-1),ids:[],dimension:1n});
    const z=classes.get(key);z.ids.push(i);z.dimension*=BigInt(ports[i][2]);
  }
  const cs=[...classes.values()];
  for(let j=0;j<binding.length;j++){
    const a=prod(cs.filter(x=>x.first<=j&&j<=x.last).map(x=>x.dimension));
    const b=prod(ports.filter((_,i)=>active[binding[j]][i]).map(p=>BigInt(p[2])));ok(a===b,"incidence dimension");
  }
  return {binding,classes:cs.map(z=>({...z,dimension:String(z.dimension)})),free};
}
function run(){
  const rnd=rng(20261214),P=perms([0,1,2]);let exhaustive=0,random=0,strict=0,best=null,completeness=0,branches=0,amplitudes=0,nonzero=0;
  for(const dep of P)for(let code=0;code<2*3*4*3*2;code++){
    let q=code;const caps=[2,3,4,3,2].map(n=>{const v=q%n;q=Math.floor(q/n);return 1<<v});
    const d=[2,2,2],z=trip(d,dep,caps);
    ok(z.M===bruteTrip(d,dep,caps),"exhaustive triple optimum");validate(d,dep,caps,z);exhaustive++;
  }
  for(let j=0;j<700;j++){
    const d=Array.from({length:3},()=>2+rnd(2)),dep=P[rnd(6)],caps=[1+rnd(d[0]),1+rnd(d[0]*d[1]),1+rnd(d.reduce((a,b)=>a*b,1)),1+rnd(d[dep[1]]*d[dep[2]]),1+rnd(d[dep[2]])];
    const z=trip(d,dep,caps);ok(z.M===bruteTrip(d,dep,caps),"random triple optimum");validate(d,dep,caps,z);random++;
  }
  for(const dep of P)for(let code=0;code<3*5*6*5*3;code++){
    let q=code;const caps=[3,5,6,5,3].map(n=>{const v=q%n;q=Math.floor(q/n);return 1<<v});
    const z=trip([3,3,3],dep,caps),u=oldBounds([3,3,3],dep,caps);
    ok(z.M<=u.combined,"old upper conflict");
    if(z.M<u.combined){strict++;if(!best||z.M*best.U<best.M*u.combined)best={M:z.M,U:u.combined,dep,caps,bounds:u}}
  }
  for(let t=0;t<36;t++){
    const d=t<24?[2+rnd(2),2+rnd(2)]:[2,2,2+rnd(2)];
    const order=t%3===0?d.flatMap((_,i)=>[[i,true],[i,false]]):t%3===1?[...d.map((_,i)=>[i,true]),...d.map((_,i)=>[i,false])]:d.length===2?[[0,true],[1,true],[1,false],[0,false]]:[[0,true],[1,true],[0,false],[2,true],[1,false],[2,false]];
    const a=tensorFixture(d,order,rnd);completeness+=a.comp;branches+=a.branches;amplitudes+=a.amplitudes;nonzero+=Number(a.nonzero);
  }
  const fixture=best?{M:String(best.M),U:String(best.U),departure:best.dep,caps:best.caps,bounds:Object.fromEntries(Object.entries(best.bounds).map(([k,v])=>[k,String(v)]))}:null;
  ok(fixture.M==="10"&&fixture.U==="12"&&strict===22,"strict profile grid");
  const f=frontier([3,3,3],[0,1,2],[2,2,4,2,2],[10,27]);
  const f2=frontier([3,3,3],[0,1,2],[2,2,3,2,2],[1,3]);
  ok(f2.cost==="INFEASIBLE","hard cap infeasibility");
  const prime=trip([17,289,17],[0,1,2],[32,512,16384,512,32]);ok(prime.M===8674n,"synthetic prime count");
  const gp=[[0,5,3],[1,6,3],[2,7,3],[2,5,2],[8,9,2]],gc=[3,9,16,9,3,1,1,2];
  // Endpoint segments: [0,1],[1,2],[2,5],[5,6],[6,7],[7,8],[8,9].
  const grouping=grouped(gp,[3,4,54,4,3,1,2]);
  ok(grouping.binding.join(",")==="1,3"&&grouping.classes.map(x=>x.dimension).join(",")==="3,3,3"&&grouping.free.join(",")==="3,4","grouping fixture");
  // Effective triangle with a,b,c=3 and U=W=4. Other ports are unconstrained.
  const groupedAcceptance=frac(10n,27n);
  return {status:"PASS",exhaustive_triple_cases:exhaustive,random_triple_cases:random,binary_grid_profiles:6*3*5*6*5*3,strict_combined_gap_profiles:strict,worst_combined_gap:fixture,tensor_fixtures:36,nonzero_bell_overlap_fixtures:nonzero,exact_completeness_entries:completeness,branch_histories:branches,branch_amplitudes:amplitudes,mean_frontier:f,lower_peak_infeasible:f2,synthetic_order17:{dims:[17,289,17],retained:String(prime.M),acceptance:frac(prime.M,prime.D)},grouping:{...grouping,acceptance:groupedAcceptance},qpu_seconds:0};
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
