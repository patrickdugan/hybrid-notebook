import {sum,ck,N0,unit,planTarget,floor} from "./statistics.mjs";
export const levels=[1,2,3,4,6,8,12,16], regs=[0,.0005,.002,.01,.02];
const probes=[...Array(11).fill(18),3];
export function allocate(settings,budget,reg){
  const w=settings.map(s=>Math.sqrt(Math.max(0,s.variance)+reg*s.range*s.range)),n=Array(64).fill(floor/2),active=Array.from({length:64},(_,i)=>i);let left=budget/2,mass=sum(w);
  if(reg===-1)return Array(64).fill(budget/64);
  while(active.length){
    const low=active.filter(i=>mass===0||left*w[i]/mass<floor/2);if(!low.length)break;
    for(const i of low){left-=floor/2;mass-=w[i];active.splice(active.indexOf(i),1);}
  }
  ck(active.length>0&&left>=0,"allocation feasibility");
  const a=active.map(i=>({i,x:left*w[i]/mass}));for(const e of a)n[e.i]=Math.floor(e.x);
  let rem=budget/2-sum(n);a.sort((a,b)=>(b.x%1)-(a.x%1)||a.i-b.i);ck(rem>=0&&rem<=a.length,"allocation rounding");for(let i=0;i<rem;i++)n[a[i].i]++;
  return n.map(x=>2*x);
}
export function projected(settings,ns){
  const v=sum(settings.map((s,i)=>Math.max(0,s.variance)/ns[i])),H=sum(settings.map((s,i)=>s.range**4/(2*ns[i]**3))),b=Math.max(...settings.map((s,i)=>s.range/ns[i]));
  return Math.sqrt(18*(v+Math.sqrt(9*H/2)))+6*b;
}
function scaledCert(c,f){
  const a=f.map(x=>1/Math.sqrt(x));
  return sum(c.linear_groups.map((x,i)=>x*a[i]))+sum(c.quadratic_groups.map((row,i)=>sum(row.map((x,j)=>x*a[i]*a[j]))))+c.degree_ge_3*Math.max(...a)**3+c.center_rounding;
}
export function makePlan(pilots){
  for(const p of pilots){
    p.reg=regs.map(reg=>({reg,radius:projected(p.settings,allocate(p.settings,4*8388608,reg))})).sort((a,b)=>a.radius-b.radius||a.reg-b.reg)[0].reg;p.memo=new Map();
  }
  function witness(p,calRadius,reg=p.reg){
    if(calRadius>=planTarget)return {shots:Infinity};
    const key=calRadius+"/"+reg;if(p.memo.has(key))return p.memo.get(key);
    function at(k){const shots=k*unit,ns=allocate(p.settings,shots,reg);return {shots,ns,radius:projected(p.settings,ns)};}
    let l=2,h=4;while(h<=4096&&at(h).radius+calRadius>planTarget)h*=2;if(h>4096)return {shots:Infinity};
    while(l<h){const m=(l+h)>>1;if(at(m).radius+calRadius<=planTarget)h=m;else l=m+1;}
    const r=at(l);p.memo.set(key,r);return r;
  }
  function evaluate(f,reg=null){
    const calShots=sum(f.map((x,i)=>x*probes[i]*N0)),arms=pilots.map(p=>{const c=scaledCert(p.cert,f),w=witness(p,c,reg??p.reg);return {root:p.root,calibration:c,...w,reg:reg??p.reg};});
    return {f:[...f],calibration_shots:calShots,witness_shots:sum(arms.map(x=>x.shots)),total:calShots+sum(arms.map(x=>x.shots)),arms};
  }
  const uniform=levels.map(x=>evaluate(Array(12).fill(x),.02)).sort((a,b)=>a.total-b.total)[0],uniformOptim=levels.map(x=>evaluate(Array(12).fill(x))).sort((a,b)=>a.total-b.total)[0];
  let best=uniformOptim;
  for(let pass=0;pass<4;pass++){
    let improved=false;
    for(let g=0;g<12;g++){let next=best;for(const x of levels){if(x===best.f[g])continue;const f=[...best.f];f[g]=x;const candidate=evaluate(f);if(candidate.total<next.total)next=candidate;}if(next.total<best.total){best=next;improved=true;}}
    if(!improved)break;
  }
  ck(Number.isFinite(best.total),"finite plan");return {uniform_parent_regularization:uniform,uniform_optimized_regularization:uniformOptim,selected:best};
}
