import {sum,ck,rng,multinomial} from "./statistics.mjs";
const add=(a,b)=>a.map((x,i)=>x+b[i]),sc=(a,b)=>a.map(x=>x*b),dot=(a,b)=>sum(a.map((x,i)=>x*b[i])),mv=(A,x)=>A.map(r=>dot(r,x)),mm=(A,B)=>A.map(r=>B[0].map((_,i)=>dot(r,B.map(x=>x[i]))));
export function trueModel(S){
  const maps=[...S.maps];
  for(let g=3;g<7;g++){
    const t=S.hidden?(g%2?.18:-.16):0,c=(1-t*t)/(1+t*t),s=2*t/(1+t*t);
    maps.push(mm([[1,0,0,0],[0,c,0,s],[0,0,1,0],[0,-s,0,c]],S.maps[g]));
  }return {maps,read:S.read};
}
export function dist(R,model,checkMass=true){
  let witness=0,minPath=1;
  const settings=R.settings.map(S=>{
    const bins=new Map(),joint=[];let loss=0;
    function visit(x,w,i,path,prior){
      if(i===4){
        const p=S.read.map(r=>dot(r,x));
        for(let j=0;j<3;j++){const v=sum(p.map((a,l)=>a*model.read[l][j])),score=w*(1-j);joint.push({id:path+j,p:v,score,leak:false});bins.set(score,(bins.get(score)||0)+v);}return;
      }
      for(let j=0;j<S.stages[i].length;j++){
        const f=S.stages[i][j];let y;
        if(f.g<0)y=mv(f.M,x);
        else{const v=mv(f.E,x),u=mv(model.maps[f.g+(prior&&f.g>=3?4:0)],v);y=mv(f.F,u);const p=v[0]-u[0];loss+=p;joint.push({id:path+j+"L",p,score:0,leak:true});}
        visit(y,w*f.w,i+1,path+j,prior||f.g>=0);
      }
    }
    visit(S.prep,S.sign,0,"",false);
    const b=[...bins].sort((a,b)=>a[0]-b[0]).map(([score,p])=>({score,p,leak:false}));b.push({score:0,p:loss,leak:true});
    minPath=Math.min(minPath,...joint.map(x=>x.p));if(checkMass)ck(Math.abs(sum(joint.map(x=>x.p))-1)<1e-10,"mass");
    const mean=sum(b.map(x=>x.score*x.p)),variance=sum(b.map(x=>x.score*x.score*x.p))-mean*mean,range=Math.max(...b.map(x=>x.score))-Math.min(...b.map(x=>x.score));
    witness+=mean;return {bins:b,joint,mean,variance,range};
  });return {witness,settings,minPath};
}
export function calibrate(model,ns,seed){
  const r=rng(seed),data=[],read=[];
  for(let g=0;g<11;g++)for(let i=1;i<4;i++)for(const sign of [1,-1])for(let j=1;j<4;j++){
    const x=[1,0,0,0];x[i]=sign;const w=mv(model.maps[g],x);data.push({g,input:i,sign,measure:j,counts:multinomial(ns[g],[(w[0]+w[j])/2,(w[0]-w[j])/2,1-w[0]],r)});
  }
  for(let j=0;j<3;j++)read.push({input:j,counts:multinomial(ns[11],model.read[j],r)});return {data,read};
}
export function roots(L){
  const geo=L.geometry(L.ar);
  const fresh=[0xc760601,0xc760602,0xc760603,0xc760604].map(seed=>{
    let x=seed;const r=()=>{x^=x<<13;x=x>>>17^x;x^=x<<5;return (x>>>0)/4294967296;};
    const params=Array.from({length:3},()=>Array.from({length:3},()=> (r()*19|0)-9));return {seed,params,settings:Array.from({length:64},(_,k)=>geo.settings(params,k))};
  });return [...L.held,...fresh];
}
export function floatBox(R,model,rad,c,seed){
  const r=rng(seed);let max=0;
  for(let t=0;t<12;t++){
    const noise=()=>t<6?(r()<.5?-1:1):2*r()-1;
    const m={maps:model.maps.map((M,g)=>M.map((row,i)=>row.map((x,j)=>x+noise()*rad[g*16+4*i+j]))),read:model.read.map((row,i)=>row.map((x,j)=>x+noise()*rad[176+3*i+j]))};
    const delta=Math.abs(dist(R,m,false).witness-c.center);ck(delta<=c.radius,"box probe");max=Math.max(max,delta);
  }return max;
}
