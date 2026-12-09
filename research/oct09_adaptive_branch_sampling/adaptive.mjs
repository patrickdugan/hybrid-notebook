import {sum,ck,q,qa,qm,neg,sub,le,sqrtUp,ceilDyadic,num,combined,rng} from "../oct06_joint_precision/statistics.mjs";
import {multinomial} from "../oct08_functional_calibration/witness.mjs";
export const SCALE=4096,MIN=8192,UNIT=262144,HALF=1408/15625/2,PLAN=.043;
const MASS=64;
export function prefix(id,d){const i=id.indexOf("L");return i>=0&&i<=d?id.slice(0,i+1):id.slice(0,d);}
export function groups(d){
  const m=new Map();
  for(let k=0;k<64;k++){
    const [p,f,c,a,b,o]=Array.from({length:6},(_,i)=>k>>i&1);
    const key=[p,f,...(d>=2?[c]:[]),...(d>=3?[o,o?b:a]:[])].join("/");
    if(!m.has(key))m.set(key,[]);m.get(key).push(k);
  }return [...m.values()];
}
export function opCost(id){const i=id.indexOf("L");return i>=0?1+i:6;}
export function prefixCost(id,d){const i=id.indexOf("L");return 1+(i>=0?Math.min(d,i):d);}
export function raw(D){return {...D,settings:D.settings.map(s=>({...s,joint:s.joint.map(x=>({...x,scoreInt:Math.round(x.score*SCALE)}))}))};}
function buckets(D,k,d){
  const m=new Map();
  for(const x of D.settings[k].joint){
    const y=prefix(x.id,d),r=m.get(y)||{p:0,t:0,u:0,paths:[]};
    r.p+=x.p;r.t+=x.p*x.scoreInt;r.u+=x.p*x.scoreInt*x.scoreInt;r.paths.push(x);m.set(y,r);
  }return m;
}
export function collect(D,d){
  return groups(d).map(ks=>{
    const B=ks.map(k=>buckets(D,k,d)),keys=[...B[0].keys()].sort();
    for(const b of B)ck(b.size===keys.length&&keys.every(y=>b.has(y)),"prefix alphabet");
    for(const y of keys)for(const b of B)ck(Math.abs(b.get(y).p-B[0].get(y).p)<1e-10,"common prefix probability");
    return {ks,keys,B};
  });
}
// Solve the finite reciprocal-power-of-two probability allocation exactly
// for the supplied floating pilot objective. Each pi is at least 1/64.
export function dyadicPolicy(weights){
  const n=weights.length,options=[1,2,4,8,16,32,64],avg=sum(weights)/n;
  if(avg===0)return Array(n).fill(MASS/n);
  const w=weights.map(x=>x+.005*avg);
  let dp=Array(MASS+1).fill(null);dp[0]={v:0,units:[]};
  for(let i=0;i<n;i++){
    const next=Array(MASS+1).fill(null);
    for(let j=0;j<=MASS;j++)if(dp[j])for(const u of options){
      if(j+u>MASS)continue;
      const val=dp[j].v+w[i]*MASS/u;
      if(!next[j+u]||val<next[j+u].v-1e-12)next[j+u]={v:val,units:[...dp[j].units,u]};
    }dp=next;
  }
  ck(!!dp[MASS],"dyadic policy feasible");return dp[MASS].units;
}
export function policy(D,d,adaptive){
  return collect(D,d).map(({ks,keys,B})=>{
    const byPrefix={};
    for(const y of keys){
      const b=B.map(x=>x.get(y)),m=b.map(r=>r.p>1e-14?Math.round(r.t/r.p):0);
      const a=b.map((r,i)=>r.p>1e-14?Math.max(0,(r.u-2*m[i]*r.t+m[i]*m[i]*r.p)/r.p)/SCALE**2:0);
      const units=adaptive?dyadicPolicy(a):Array(ks.length).fill(MASS/ks.length);
      ck(sum(units)===MASS&&units.every(x=>MASS%x===0&&Number.isInteger(Math.log2(x))),"exact dyadic probabilities");
      byPrefix[y]={m,units};
    }
    return {settings:ks,byPrefix};
  });
}
export function joint(D,d,P){
  const G=collect(D,d);
  ck(G.length===P.length,"group count");
  let witness=0,checks=0,maxParity=0;
  const strata=G.map(({ks,keys,B},g)=>{
    const p=P[g],paths=[];
    ck(JSON.stringify(ks)===JSON.stringify(p.settings),"group settings");
    for(const y of keys){
      const c=p.byPrefix[y];ck(!!c&&c.m.length===ks.length&&c.units.length===ks.length&&sum(c.units)===MASS,"policy shape");
      const M=sum(c.m);
      for(let i=0;i<ks.length;i++){
        const r=B[i].get(y),u=c.units[i],inv=MASS/u;
        ck(Number.isInteger(inv)&&inv>0&&c.m.every(Number.isSafeInteger),"exact weights");
        // Exact affine control identity: (u/MASS)*(M+inv*(z-m)) =
        // (u*M/MASS)+z-m. Prove it on every possible path score.
        for(const x of r.paths){
          const z=M+inv*(x.scoreInt-c.m[i]);
          ck(Number.isSafeInteger(z)&&BigInt(u)*BigInt(z)===BigInt(u)*BigInt(M)+BigInt(MASS)*BigInt(x.scoreInt-c.m[i]),"integer score identity");checks++;
          paths.push({setting:ks[i],id:x.id,scoreInt:z,p:x.p*u/MASS,work:opCost(x.id)});
        }
      }
      // Common prefix mass and sum of inverse-probability corrections
      // guarantee the original group mean, independent of suffix law.
      const actual=sum(B.map(b=>b.get(y).t))/SCALE;
      const observed=sum(paths.filter(x=>prefix(x.id,d)===y).map(x=>x.p*x.scoreInt))/SCALE;
      maxParity=Math.max(maxParity,Math.abs(actual-observed));ck(Math.abs(actual-observed)<1e-10,"prefix expectation parity");
    }
    ck(Math.abs(sum(paths.map(x=>x.p))-1)<1e-10&&paths.every(x=>x.p>=-1e-10),"adaptive probability law");
    const mean=sum(paths.map(x=>x.p*x.scoreInt))/SCALE,variance=sum(paths.map(x=>x.p*(x.scoreInt/SCALE-mean)**2)),lo=Math.min(...paths.map(x=>x.scoreInt)),hi=Math.max(...paths.map(x=>x.scoreInt));
    const work=sum(paths.map(x=>x.p*x.work));
    witness+=mean;
    return {paths,mean,variance,range:(hi-lo)/SCALE,lo,hi,work};
  });
  ck(Math.abs(witness-D.witness)<1e-10,"witness parity");return {strata,witness,checks,maxParity};
}
export function freezeCenters(J){
  return J.strata.map(s=>Math.round(s.mean*SCALE));
}
export function moments(J,centers){
  return J.strata.map((s,i)=>{
    const c=centers[i],a=s.paths.map(x=>(x.scoreInt-c)**2);
    ck(a.every(Number.isSafeInteger),"square range");
    return {variance:s.variance,second:sum(s.paths.map((x,k)=>x.p*a[k]))/SCALE**2,squareRange:(Math.max(...a)-Math.min(...a))/SCALE**2,range:s.range,work:s.work};
  });
}
export function allocate(m,budget,reg){
  const weights=m.map(x=>Math.sqrt(Math.max(0,x.second)+reg*x.range*x.range)),n=m.length,out=Array(n).fill(MIN),active=Array.from({length:n},(_,i)=>i);let rem=budget,mass=sum(weights);
  while(active.length){
    const small=active.filter(i=>mass===0||rem*weights[i]/mass<MIN);
    if(!small.length)break;
    for(const i of small){active.splice(active.indexOf(i),1);rem-=MIN;mass-=weights[i];}
  }
  if(!active.length){ck(rem>=0,"floor");const u=Math.floor(rem/n);for(let i=0;i<n;i++)out[i]+=u+(i<rem%n?1:0);return out;}
  const v=active.map(i=>({i,x:rem*weights[i]/mass}));for(const p of v)out[p.i]=Math.floor(p.x);
  let left=budget-sum(out);v.sort((a,b)=>(b.x%1)-(a.x%1)||a.i-b.i);
  ck(left>=0&&left<=v.length,"rounding");for(let i=0;i<left;i++)out[v[i].i]++;
  ck(sum(out)===budget&&out.every(x=>x>=MIN),"allocation");return out;
}
export function projected(m,ns){
  const V=sum(m.map((x,i)=>x.second/ns[i])),H=sum(m.map((x,i)=>x.squareRange*x.squareRange/ns[i]**3)),b=Math.max(...m.map((x,i)=>x.range/ns[i]));
  return Math.sqrt(20*(V+Math.sqrt(5*H)))+20*b/3;
}
export function planBudget(m,cal,reg){
  const at=k=>{const shots=k*UNIT,ns=allocate(m,shots,reg);return {shots,ns,radius:projected(m,ns)};};
  if(cal>=PLAN)return null;let lo=1,hi=2;
  while(hi<=8192&&at(hi).radius+cal>PLAN)hi*=2;
  if(hi>8192)return null;
  while(lo<hi){const mid=(lo+hi)>>1;if(at(mid).radius+cal<=PLAN)hi=mid;else lo=mid+1;}
  return at(lo);
}
export function auditLog(){
  let n=1n,p=1n,f=1n;for(let i=1n;i<=30n;i++){p*=10n;f*=i;n=n*i+p;}
  ck(n>9600n*f,"witness log10 union across 48 arms at alpha .02");
}
auditLog();
export function sample(J,ns,centers,seed){
  const r=rng(seed),rows=J.strata.map((s,i)=>{
    const c=multinomial(ns[i],s.paths.map(x=>x.p),r);
    return {group:i,shots:ns[i],paths:s.paths.map((x,j)=>[x.setting,x.id,x.scoreInt,c[j]])};
  });return {rows,certificate:infer(rows,centers)};
}
export function infer(rows,centers){
  let mean=q(0),V=q(0),H=q(0),b=q(0),work=0,draws=0;
  for(const [i,s] of rows.entries()){
    const N=BigInt(s.shots),D=BigInt(SCALE),c=BigInt(centers[i]);
    ck(s.group===i&&s.shots>=MIN&&s.paths.every(x=>x.length===4&&Number.isSafeInteger(x[2])&&Number.isSafeInteger(x[3])&&x[3]>=0)&&sum(s.paths.map(x=>x[3]))===s.shots,"group count conservation");
    const z=s.paths.map(x=>BigInt(x[2])),a=z.map(x=>(x-c)**2n),mn=a.reduce((x,y)=>x<y?x:y),mx=a.reduce((x,y)=>x>y?x:y),range=z.reduce((x,y)=>x>y?x:y)-z.reduce((x,y)=>x<y?x:y);
    mean=qa(mean,q(s.paths.reduce((v,x,j)=>v+z[j]*BigInt(x[3]),0n),D*N));
    V=qa(V,q(s.paths.reduce((v,x,j)=>v+a[j]*BigInt(x[3]),0n),D*D*N*N));
    H=qa(H,q((mx-mn)**2n,D**4n*N**3n));const bi=q(range,D*N);if(le(b,bi))b=bi;
    work+=sum(s.paths.map(x=>x[3]*opCost(x[1])));draws+=s.shots;
  }
  // Variance <= E[(X-fixed pilot center)^2]; upper bound its weighted
  // sum by Hoeffding, then apply two-sided Bernstein to stratified mean.
  const upper=qa(V,sqrtUp(qm(H,q(5)))),radius=ceilDyadic(qa(sqrtUp(qm(q(20),upper)),qm(b,q(20,3))));
  const hi=ceilDyadic(mean),lo=neg(ceilDyadic(neg(mean)));
  return {draws,work,mean:num(hi),mean_interval:[num(lo),num(hi)],radius:num(radius),radius_exact:radius.map(String),mean_exact:mean.map(String),second_moment_exact:V.map(String)};
}
export function evaluate(sampled,cal,expected,center){
  const a=sampled.certificate,halfwidth=combined({radius:cal},a);
  return {...a,halfwidth,precision_pass:halfwidth<=HALF,sampling_coverage:Math.abs(expected-a.mean)<=a.radius,zero_excluded:Math.abs(a.mean-center)>halfwidth};
}
