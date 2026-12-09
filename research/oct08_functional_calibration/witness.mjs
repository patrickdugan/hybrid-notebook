// Adapted without changing the OCT-07 score scale, path/count scheme or log-10 inference.
import {sum,ck,rng,q,qa,qm,neg,le,sqrtUp,ceilDyadic,num} from "../oct06_joint_precision/statistics.mjs";
const SCALE=4096;
const add=(a,b)=>a.map((x,i)=>x+b[i]),dot=(a,b)=>sum(a.map((x,i)=>x*b[i])),mv=(A,x)=>A.map(r=>dot(r,x));
function binomial(n,p,r){
  ck(Number.isSafeInteger(n)&&n>=0&&p>=0&&p<=1,"binomial args");if(!n||!p)return 0;if(p===1)return n;
  const m=Math.min(n,Math.floor((n+1)*p)),h=Math.ceil(Math.sqrt(160*n*p*(1-p))+160/3)+4,lo=Math.max(0,m-h),hi=Math.min(n,m+h),w=new Float64Array(hi-lo+1);w[m-lo]=1;
  let t=1,s=1;
  for(let k=m;k>lo;k--){t*=k/(n-k+1)*(1-p)/p;w[k-1-lo]=t;s+=t;}
  t=1;for(let k=m;k<hi;k++){t*=(n-k)/(k+1)*p/(1-p);w[k+1-lo]=t;s+=t;}
  ck(Number.isFinite(s)&&s>=1,"binomial normalization");let u=r()*s;
  for(let j=0;j<w.length;j++){u-=w[j];if(u<0)return lo+j;}return hi;
}
export function multinomial(n,prob,r){
  ck(prob.every(x=>x>=-1e-10),"multinomial probability");const p=prob.map(x=>Math.max(0,x)),total=sum(p);ck(Math.abs(total-1)<1e-9,"multinomial mass");
  // Suffix sums avoid cancellation of the remaining probability mass.
  const tail=Array(p.length+1).fill(0);for(let i=p.length-1;i>=0;i--)tail[i]=tail[i+1]+p[i];
  let left=n;const out=[];for(let i=0;i<p.length-1;i++){const c=binomial(left,tail[i]===0?0:Math.min(1,p[i]/tail[i]),r);out.push(c);left-=c;}out.push(left);ck(sum(out)===n&&out.every(x=>Number.isSafeInteger(x)&&x>=0),"multinomial counts");return out;
}

export function sampleExact(D,ns,seed){
  const r=rng(seed),rows=[];let mean=q(0),V=q(0),H=q(0),b=q(0);
  for(let k=0;k<64;k++){
    const s=D.settings[k],n=ns[k],bins=s.bins,m=bins.length,labels=bins.map(x=>x.scoreInt),p=bins.map(x=>x.p),R=labels.at(-1)-labels[0];
    const pairs=multinomial(n/2,p.flatMap(x=>p.map(y=>x*y)),r),counts=Array(m).fill(0);
    let diff=0n;
    for(let i=0;i<m;i++)for(let j=0;j<m;j++){
      const c=pairs[i*m+j];counts[i]+=c;counts[j]+=c;diff+=BigInt(c)*BigInt(labels[i]-labels[j])**2n;
    }
    ck(sum(counts)===n,"pair marginals");
    // Restore complete path marginals conditioned on the adjusted-score counts.
    const paths=Object.create(null),byId=new Map(s.joint.map(x=>[x.id,x]));
    for(let i=0;i<m;i++){
      const ids=bins[i].ids,pp=ids.map(id=>Math.max(0,byId.get(id).p));
      let c=Array(ids.length).fill(0);if(counts[i]){const norm=sum(pp);ck(norm>0,"positive score mass");c=multinomial(counts[i],pp.map(x=>x/norm),r);}
      for(let j=0;j<ids.length;j++)paths[ids[j]]=c[j];
    }
    ck(sum(Object.values(paths))===n,"full path marginal");
    const N=BigInt(n),Q=BigInt(SCALE),rr=BigInt(R);
    mean=qa(mean,q(labels.reduce((a,x,i)=>a+BigInt(x)*BigInt(counts[i]),0n),Q*N));
    V=qa(V,q(diff,Q*Q*N*N));
    H=qa(H,q(rr**4n,2n*Q**4n*N**3n));
    const bi=q(rr,Q*N);if(le(b,bi))b=bi;
    rows.push({setting:k,shots:n,labels,counts,pairs,paths});
  }
  const U=qa(V,sqrtUp(qm(H,q(5)))),rad=ceilDyadic(qa(sqrtUp(qm(U,q(20))),qm(b,q(20,3))));
  const hi=ceilDyadic(mean),lo=neg(ceilDyadic(neg(mean)));
  return {draws:sum(ns),mean:num(hi),mean_interval:[num(lo),num(hi)],radius:num(rad),radius_exact:rad.map(String),mean_exact:mean.map(String),rows};
}

export function distLonger(R,model){
  let witness=0;
  const settings=R.settings.map(S=>{
    const joint=[];
    function visit(x,w,i,path,faces){
      if(i===4){const p=S.read.map(r=>dot(r,x));for(let j=0;j<3;j++)joint.push({id:path+j,p:sum(p.map((q,l)=>q*model.read[l][j])),score:w*(1-j),leak:false});return;}
      for(let j=0;j<S.stages[i].length;j++){
        const f=S.stages[i][j];let y;
        if(f.g<0)y=mv(f.M,x);
        else{
          const v=mv(f.E,x);let u=mv(model.maps[f.g+(faces>0&&f.g>=3?4:0)],v);
          if(f.g>=3&&faces>=2){const t=f.g%2?.27:-.21,c=(1-t*t)/(1+t*t),s=2*t/(1+t*t);u=mv([[1,0,0,0],[0,c,0,s],[0,0,1,0],[0,-s,0,c]],u);}
          y=mv(f.F,u);joint.push({id:path+j+"L",p:v[0]-u[0],score:0,leak:true});
        }visit(y,w*f.w,i+1,path+j,faces+ +(f.g>=0));
      }
    }
    visit(S.prep,S.sign,0,"",0);ck(Math.abs(sum(joint.map(x=>x.p))-1)<1e-10,"long memory normalization");
    const mean=sum(joint.map(x=>x.p*x.score));witness+=mean;return {joint,mean};
  });return {witness,settings};
}

