import {sum,ck} from "../oct06_joint_precision/statistics.mjs";
export const HALF=1408/15625/2,SCALE=4096;
export function action(k,t){
  const [p,f,c,a,b,o]=Array.from({length:6},(_,i)=>k>>i&1);
  return [p,f,...(t>=1?[c]:[]),...(t>=2?[o,o?b:a]:[]),...(t>=3?[o?a:b]:[])].join("/");
}
export function groups(t){
  const m=new Map();for(let k=0;k<64;k++){const id=action(k,t);if(!m.has(id))m.set(id,[]);m.get(id).push(k);}return [...m.values()];
}
export function edges(id){
  const out=[];let history="";
  for(let t=0;t<5;t++){
    const y=id[t]+(id[t+1]==="L"?"L":"");out.push({t,history,y});if(y.endsWith("L"))break;history+=y;
  }return out;
}
const tag=(k,t,h)=>t+"|"+action(k,t)+"|"+h;
export function tree(D){
  const nodes=new Map(),settingNodes=Array.from({length:64},()=>new Map());
  let checks=0,maxPrefix=0;
  const test=(v,m)=>{ck(v,m);checks++;};
  for(let k=0;k<64;k++)for(const x of D.settings[k].joint){
    for(const e of edges(x.id)){
      const id=tag(k,e.t,e.history);
      let n=nodes.get(id);if(!n){n={id,t:e.t,h:e.history,action:action(k,e.t),bySetting:new Map(),children:new Map()};nodes.set(id,n);}
      let a=n.bySetting.get(k);if(!a){a={p:0,w:0,out:new Map()};n.bySetting.set(k,a);settingNodes[k].set(id,a);}
      a.p+=x.p;a.w+=x.p*x.score;
      let b=a.out.get(e.y);if(!b){b={p:0,w:0};a.out.set(e.y,b);}b.p+=x.p;b.w+=x.p*x.score;
      if(e.t<4&&!e.y.endsWith("L")){
        const child=tag(k,e.t+1,e.history+e.y);
        if(!n.children.has(e.y))n.children.set(e.y,new Set());n.children.get(e.y).add(child);
      }
    }
  }
  const list=[...nodes.values()];
  for(const n of list){
    n.ks=[...n.bySetting.keys()].sort((a,b)=>a-b);
    const first=n.bySetting.get(n.ks[0]);n.p=first.p;
    n.out=[...first.out.keys()].sort().map(y=>{
      const p=first.out.get(y).p;
      let A=0;
      for(const k of n.ks){
        const a=n.bySetting.get(k),b=a.out.get(y);
        test(!!b&&a.out.size===first.out.size,"shared transition alphabet");
        const diff=Math.abs(b.p-p);maxPrefix=Math.max(maxPrefix,diff);test(diff<1e-10&&Math.abs(a.p-n.p)<1e-10,"shared prefix mass");
        if(b.p>1e-18)A+=b.w/b.p;
      }
      return {y,p,q:n.p>1e-18?p/n.p:0,A,delta:0};
    });
    n.mu=sum(n.out.map(x=>x.q*x.A));for(const x of n.out)x.delta=x.A-n.mu;
    n.var=sum(n.out.map(x=>x.q*x.delta*x.delta));n.c=n.p*n.var;
    test(n.p<1e-18||Math.abs(sum(n.out.map(x=>x.q))-1)<1e-9,"transition normalization");
  }
  return {nodes,list,settingNodes,checks,maxPrefix,witness:D.witness};
}
export function fixedValue(T,f,terminal=false){
  return sum(T.list.filter(n=>!terminal||n.t===4).map(n=>n.c/sum(n.ks.map(k=>f[k]))));
}
export function optimizeFixed(T,terminal=false){
  const stages=[0,1,2,3].map(t=>groups(t)),weights=new Map();
  for(const n of T.list)if(!terminal||n.t===4){
    const key=Math.min(n.t,3)+"|"+n.action;weights.set(key,(weights.get(key)||0)+n.c);
  }
  const nodes=new Map();
  for(let t=3;t>=0;t--)for(const ks of stages[t]){
    const key=t+"|"+action(ks[0],t),children=t===3?[]:stages[t+1].filter(g=>ks.includes(g[0])).map(g=>nodes.get((t+1)+"|"+action(g[0],t+1)));
    const v=(weights.get(key)||0)+sum(children.map(c=>Math.sqrt(c.v)))**2;
    nodes.set(key,{ks,v,children});
  }
  const roots=stages[0].map(g=>nodes.get("0|"+action(g[0],0))),coefficient=sum(roots.map(c=>Math.sqrt(c.v)))**2,f=Array(64).fill(0);
  function split(nodes,m){
    const s=sum(nodes.map(x=>Math.sqrt(x.v)));
    for(const x of nodes){const w=m*(s?Math.sqrt(x.v)/s:1/nodes.length);if(x.children.length)split(x.children,w);else f[x.ks[0]]=w;}
  }
  split(roots,1);ck(f.every(x=>x>0)&&Math.abs(sum(f)-1)<1e-12,"optimal design weights");
  const replay=fixedValue(T,f,terminal);ck(Math.abs(replay-coefficient)<1e-10*Math.max(1,coefficient),"fixed convex optimum replay");
  // KKT: all gradients agree at the optimum.
  const gradients=f.map((_,k)=>sum(T.list.filter(n=>n.ks.includes(k)&&(!terminal||n.t===4)).map(n=>n.c/sum(n.ks.map(i=>f[i]))**2)));
  ck(Math.max(...gradients.map(x=>Math.abs(x-coefficient)))<1e-8*Math.max(1,coefficient),"fixed optimum KKT");
  return {coefficient,f,kkt_error:Math.max(...gradients.map(x=>Math.abs(x-coefficient)))};
}
export function optimizeAdaptive(T,terminal=false){
  const values=new Map();
  for(const n of T.list.slice().sort((a,b)=>b.t-a.t)){
    const c=(!terminal||n.t===4)?n.p*n.p*n.var:0;
    let F=c;
    for(const x of n.out){
      const children=[...(n.children.get(x.y)||[])];
      if(x.q>1e-18)F+=sum(children.map(id=>Math.sqrt(values.get(id))))**2/x.q;
    }
    values.set(n.id,F);
  }
  const roots=T.list.filter(n=>n.t===0),coefficient=sum(roots.map(n=>Math.sqrt(values.get(n.id))))**2;
  const visits=new Map();
  function split(ids,m){
    if(!ids.length)return;const s=sum(ids.map(id=>Math.sqrt(values.get(id))));
    for(const id of ids){
      const v=m*(s?Math.sqrt(values.get(id))/s:1/ids.length);visits.set(id,v);
      const n=T.nodes.get(id);for(const x of n.out)if(x.q>1e-18)split([...(n.children.get(x.y)||[])],v*x.q);
    }
  }
  split(roots.map(n=>n.id),1);
  const replay=sum(T.list.filter(n=>!terminal||n.t===4).map(n=>{const c=n.p*n.p*n.var;return c>0?c/visits.get(n.id):0;}));
  ck(Math.abs(replay-coefficient)<1e-9*Math.max(1,coefficient),"adaptive flow optimum replay");
  return {coefficient,flow_error:Math.abs(replay-coefficient),positive_nodes:[...visits.values()].filter(x=>x>0).length};
}
export function scoreVariance(D,ns){
  const f=ns.map(n=>n/sum(ns));return sum(D.settings.map((s,k)=>{
    const m=sum(s.joint.map(x=>x.p*x.score));return sum(s.joint.map(x=>x.p*(x.score-m)**2))/f[k];
  }));
}
export function influence(T,D,ns){
  const f=ns.map(n=>n/sum(ns));let coefficient=0,maxMean=0;
  for(let k=0;k<64;k++){
    let m=0,v=0;
    for(const x of D.settings[k].joint){
      let z=0;for(const e of edges(x.id)){
        const n=T.nodes.get(tag(k,e.t,e.history)),y=n.out.find(a=>a.y===e.y);
        z+=y.delta/sum(n.ks.map(j=>f[j]));
      }
      m+=x.p*z;v+=x.p*z*z;
    }
    maxMean=Math.max(maxMean,Math.abs(m));coefficient+=f[k]*v;
  }
  const bound=fixedValue(T,f);ck(Math.abs(bound-coefficient)<1e-8*Math.max(1,bound)&&maxMean<1e-9,"efficient influence variance");
  return {coefficient,maxMean};
}
export function integerAllocation(f,N,floor=8192){
  ck(N>=64*floor,"budget floor");const out=Array(64).fill(floor),active=Array.from({length:64},(_,k)=>k);let rem=N,weight=sum(f);
  while(active.length){
    const low=active.filter(k=>rem*f[k]/weight<floor);if(!low.length)break;
    for(const k of low){active.splice(active.indexOf(k),1);rem-=floor;weight-=f[k];}
  }
  const a=active.map(k=>({k,x:rem*f[k]/weight}));for(const e of a)out[e.k]=Math.floor(e.x);
  let left=N-sum(out);a.sort((a,b)=>(b.x%1)-(a.x%1)||a.k-b.k);
  ck(left>=0&&left<=a.length,"allocation integer rounding");for(let i=0;i<left;i++)out[a[i].k]++;
  ck(sum(out)===N,"allocation budget");return out;
}
// Signed terminal-only local alternatives. Mix the existing recorded
// outcome with a context-gated replacement distribution. Calibration
// probes do not execute the complete witness prefix, so are unchanged.
export function terminalAlternative(T,D,f){
  const nodes=T.list.filter(n=>n.t===4),C=fixedValue(T,f,true);
  const dir=new Map(),max=Math.max(...nodes.flatMap(n=>n.out.map(x=>Math.abs(x.delta/f[n.ks[0]]))));
  const eps=Math.min(1.05*HALF/C,.25/max);
  let plus=0,minus=0,kl=0,chi=0,maxMix=0,checks=0;
  for(const n of nodes){
    const h=n.out.map(x=>x.delta/f[n.ks[0]]),mix=eps*Math.max(...h.map(Math.abs));
    maxMix=Math.max(maxMix,mix);
    const a=n.out.map((x,i)=>x.q*(1+eps*h[i])),b=n.out.map((x,i)=>x.q*(1-eps*h[i]));
    if(n.p>1e-18){
      ck(a.every(x=>x>=0)&&b.every(x=>x>=0)&&Math.abs(sum(a)-1)<1e-9&&Math.abs(sum(b)-1)<1e-9,"alternative transition");checks++;
      if(mix>0)for(const [i,x] of n.out.entries()){
        const rp=x.q*(1+eps*h[i]/mix),rm=x.q*(1-eps*h[i]/mix);
        ck(rp>=-1e-12&&rm>=-1e-12&&Math.abs((1-mix)*x.q+mix*rp-a[i])<1e-12&&Math.abs((1-mix)*x.q+mix*rm-b[i])<1e-12,"classical remapping realization");checks++;
      }
    }
    for(const [i,x] of n.out.entries())if(a[i]>0){kl+=f[n.ks[0]]*n.p*a[i]*Math.log(a[i]/b[i]);chi+=f[n.ks[0]]*n.p*(a[i]-b[i])**2/b[i];}
    dir.set(n.id,{a,b});
  }
  for(let k=0;k<64;k++)for(const x of D.settings[k].joint){
    let a=x.p,b=x.p;
    if(!x.id.includes("L")){
      const n=T.nodes.get(tag(k,4,x.id.slice(0,4))),j=n.out.findIndex(y=>y.y===x.id[4]),r=dir.get(n.id);
      a=n.p*r.a[j];b=n.p*r.b[j];
    }
    plus+=a*x.score;minus+=b*x.score;
  }
  ck(Math.abs(plus-D.witness-eps*C)<1e-9&&Math.abs(D.witness-minus-eps*C)<1e-9&&kl<=chi+1e-12,"terminal local score identity");
  // Data-processing: honest two-sided 95% CIs of deterministic halfwidth
  // < separation/2 imply a test with both errors <=.05. KL >= .9 log19.
  const gap=plus-minus,testingLower=gap>2*HALF&&chi>0?Math.ceil(.9*Math.log(19)/chi):null;
  return {coefficient:C,epsilon:eps,plus,minus,gap,maxMix,kl_per_shot:kl,chi2_upper_per_shot:chi,testing_lower_shots:testingLower,checks,scope:"Fixed design, terminal history-conditioned classical remap with unchanged calibration context. Numerical chi-square bound; finite-sample implication assumes uniform 95% coverage and deterministic halfwidth."};
}
export function localFull(T,D,f){
  const C=fixedValue(T,f),max=Math.max(...T.list.flatMap(n=>n.out.map(x=>Math.abs(x.delta/sum(n.ks.map(k=>f[k]))))));
  const eps=Math.min(1e-4,.02/max),alt=new Map();let kl=0,info=0;
  for(const n of T.list){
    const F=sum(n.ks.map(k=>f[k])),h=n.out.map(x=>x.delta/F),q=n.out.map((x,i)=>x.q*(1+eps*h[i]));
    if(n.p>1e-18)ck(q.every(x=>x>=0)&&Math.abs(sum(q)-1)<1e-9,"causal tilt");
    alt.set(n.id,q);info+=F*n.p*sum(n.out.map((x,i)=>x.q*h[i]**2));
  }
  let witness=0;
  for(let k=0;k<64;k++){
    let mass=0;
    for(const x of D.settings[k].joint){
      let p=x.p;
      if(p>0)for(const e of edges(x.id)){
        const n=T.nodes.get(tag(k,e.t,e.history)),j=n.out.findIndex(x=>x.y===e.y);
        p*=alt.get(n.id)[j]/n.out[j].q;
      }
      witness+=p*x.score;mass+=p;if(p>0&&x.p>0)kl+=f[k]*p*Math.log(p/x.p);
    }
    ck(Math.abs(mass-1)<1e-9,"tilt path normalization");
  }
  ck(Math.abs(info-C)<1e-9*Math.max(1,C),"least favorable information");
  return {epsilon:eps,derivative:(witness-D.witness)/eps,expected_derivative:C,information:info,kl_per_shot:kl,quadratic_kl:eps*eps*C/2,scope:"Classical nonparametric causal path model; arbitrary conditional tilts need not be realizable by the admitted PTMs."};
}
