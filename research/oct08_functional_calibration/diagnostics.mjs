import {q,qa,qm,sub,neg,le,sqrtUp,num,fromDouble,ck,sum,rng} from "../oct06_joint_precision/statistics.mjs";
import {dist} from "../oct06_joint_precision/model.mjs";
import {distLonger,multinomial} from "./witness.mjs";
const abs=a=>a[0]<0n?neg(a):a;
const isFace=id=>id[0]==="1"&&!id.startsWith("1L");
function intervalGeometry(L,ratios,rad){
  const dv=new DataView(new ArrayBuffer(8));
  function up(x){ck(Number.isFinite(x),"finite bound");if(x===0)return Number.MIN_VALUE;dv.setFloat64(0,x);const b=dv.getBigUint64(0);dv.setBigUint64(0,x>0?b+1n:b-1n);return dv.getFloat64(0);}
  const dn=x=>-up(-x),z=[0,0],v=x=>[x,x],zero=x=>x[0]===0&&x[1]===0,plus=(x,y)=>zero(x)?y:zero(y)?x:[dn(x[0]+y[0]),up(x[1]+y[1])],neg=x=>[-x[1],-x[0]];
  function mul(a,b){if(zero(a)||zero(b))return z;const x=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]];return [dn(Math.min(...x)),up(Math.max(...x))];}
  const div=(a,b)=>{ck(b[0]>0,"divisor");return mul(a,[dn(1/b[1]),up(1/b[0])]);},sub=(a,b)=>plus(a,neg(b));
  const dot=(a,b)=>a.reduce((s,x,i)=>plus(s,mul(x,b[i])),z),mv=(A,x)=>A.map(r=>dot(r,x));
  const fit=L.fitRat(ratios,(n,d)=>div(v(n),v(d)));
  fit.maps=fit.maps.map((M,g)=>M.map((r,i)=>r.map((x,j)=>plus(x,[-rad[16*g+4*i+j],rad[16*g+4*i+j]]))));
  fit.read=fit.read.map((r,i)=>r.map((x,j)=>plus(x,[-rad[176+3*i+j],rad[176+3*i+j]])));
  const geo=L.geometry({v,plus,mul,div,neg});
  function paths(params,k){
    const S=geo.settings(params,k),out=new Map();
    function visit(x,i,id,faces){
      if(i===4){const p=S.read.map(r=>dot(r,x));for(let j=0;j<3;j++)out.set(id+j,dot(p,fit.read.map(r=>r[j])));return;}
      for(let j=0;j<S.stages[i].length;j++){
        const f=S.stages[i][j];let y;
        if(f.g<0)y=mv(f.M,x);
        else{const u=mv(f.E,x),w=mv(fit.maps[f.g+(faces&&f.g>=3?4:0)],u);y=mv(f.F,w);out.set(id+j+"L",sub(u[0],w[0]));}
        visit(y,i+1,id+j,faces+ +(f.g>=0));
      }
    }visit(S.prep,0,"",0);return out;
  }
  function event(m,ids){const x=ids.reduce((s,id)=>plus(s,m.get(id)),z);return [Math.max(0,x[0]),Math.min(1,x[1])];}
  return {paths,event};
}
export function diagnosticDesign(L,R,pilot,pilotRat,rad,ns){
  const base=dist(R,pilot),alt=distLonger(R,pilot),ig=intervalGeometry(L,pilotRat,rad),candidates=[];
  for(let k=0;k<64;k++){
    const a=base.settings[k].joint,b=alt.settings[k].joint;
    const d=a.map((x,i)=>({id:x.id,p:x.p,shift:b[i].p-x.p}));
    const top=d.slice().sort((x,y)=>Math.abs(y.shift)-Math.abs(x.shift)||x.id.localeCompare(y.id)).slice(0,3);
    const sets=[...top.map(x=>[x]),d.filter(x=>x.shift>0),d.filter(x=>x.shift<0)].filter(x=>x.length);
    const m=ig.paths(R.params,k),r=Math.sqrt(7/ns[k]);
    for(const a of sets){const ids=a.map(x=>x.id),p=sum(a.map(x=>x.p)),shift=sum(a.map(x=>x.shift)),interval=ig.event(m,ids);
      ck(interval[0]<=p+1e-10&&p<=interval[1]+1e-10,"diagnostic pilot interval");
      const altp=p+shift,margin=Math.max(altp-interval[1],interval[0]-altp)-r;candidates.push({k,ids,p,shift,interval,margin});
    }
  }
  const event=candidates.sort((a,b)=>b.margin-a.margin||a.k-b.k)[0];
  let pair=null;
  for(let a=0;a<32;a++)for(let b=32;b<64;b++){
    if((a&3)!==(b&3))continue;const metric=Math.sqrt(7/ns[a])+Math.sqrt(7/ns[b]);
    if(!pair||metric<pair.metric)pair={a,b,metric};
  }
  return {event,pair};
}
function eventCount(paths,ids){return sum(ids.map(id=>paths[id]||0));}
function observed(r,ids){return q(eventCount(r.paths,ids),r.shots);}
function hoeffding(n){return sqrtUp(q(7,n));}
export function diagnosticTests(raw,design){
  const e=design.event,s=raw[e.k],p=observed(s,e.ids),r=hoeffding(s.shots);
  const lo=fromDouble(e.interval[0]),hi=fromDouble(e.interval[1]);
  const excluded=!le(sub(lo,r),p)||!le(p,qa(hi,r));
  const {a,b}=design.pair,u=raw[a],v=raw[b],pa=observed(u,Object.keys(u.paths).filter(isFace)),pb=observed(v,Object.keys(v.paths).filter(isFace)),rr=qa(hoeffding(u.shots),hoeffding(v.shots));
  return {event:{setting:e.k,observed:num(p),interval:e.interval,sampling_radius:num(r),excluded},prefix:{settings:[a,b],observed:[num(pa),num(pb)],radius:num(rr),excluded:!le(abs(sub(pa,pb)),rr)}};
}
export function suffixStress(R,model,ns,design,seed){
  const {a,b}=design.pair,base=dist(R,model),alt={maps:model.maps.map((M,g)=>g===(b>>1&1)?M.map(r=>r.map(x=>.8*x)):M),read:model.read};
  const other=dist(R,alt),r=rng(seed);
  function shot(D,k){const s=D.settings[k].joint,c=multinomial(ns[k],s.map(x=>x.p),r);return {setting:k,shots:ns[k],paths:Object.fromEntries(s.map((x,i)=>[x.id,c[i]]))};}
  const u=shot(base,a),v=shot(other,b),pa=observed(u,Object.keys(u.paths).filter(isFace)),pb=observed(v,Object.keys(v.paths).filter(isFace)),rad=qa(hoeffding(u.shots),hoeffding(v.shots));
  return {counts:[u,v],shots:u.shots+v.shots,observed:[num(pa),num(pb)],radius:num(rad),excluded:!le(abs(sub(pa,pb)),rad),scope:"Suffix-aware CP survival reduction on the first coarse branch in the preannounced b setting only."};
}
