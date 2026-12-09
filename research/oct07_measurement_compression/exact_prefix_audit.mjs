import {q,qa,qm,neg,sub,le,fromDouble,ck} from "../oct06_joint_precision/statistics.mjs";
const SCALE=4096;
export function exactPrefixAudit(L,receipt){
  let checks=0;
  const check=(v,m)=>{ck(v,m);checks++;},z=q(0),one=q(1),v=x=>fromDouble(x),div=(a,b)=>q(a[0]*b[1],a[1]*b[0]),eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
  const geo=L.geometry({v,plus:qa,mul:qm,div,neg}),dot=(a,b)=>a.reduce((s,x,i)=>qa(s,qm(x,b[i])),z),mv=(M,x)=>M.map(r=>dot(r,x)),trace=x=>qa(qa(x[0],x[1]),x[2]);
  const eye=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>q(+(i===j))));
  const row=receipt.rows.find(x=>x.root===209061377);
  // Two independent rational physical instrument laws. Survival times
  // a rotation about Y and a convex mixture of I and complete dephasing.
  // In the longer-memory law, face count >=2 changes the rotation.
  function transfer(g,faces,longer){
    const T=eye(4),t=q((g%2?1:-1)*(g+1+(faces>=1?3:0)+(longer&&faces>=2?8:0)),40),tt=qm(t,t),c=div(sub(one,tt),qa(one,tt)),s=div(qm(q(2),t),qa(one,tt)),a=q(15-g%3,16),u=q(5+g%3,8);
    T[1][1]=qm(c,u);T[1][3]=s;T[2][2]=u;T[3][1]=neg(qm(s,u));T[3][3]=c;
    return T.map(r=>r.map(x=>qm(a,x)));
  }
  const details=[];
  for(const longer of [false,true]){
    const M=[];
    for(let k=0;k<64;k++){
      const S=geo.settings(row.params,k),stages=[],start=[{id:"",x:S.prep,faces:0,loss:null}];
      let active=start;
      for(let i=0;i<3;i++){
        const next=[];
        for(const b of active){
          if(b.loss!==null){next.push(b);continue;}
          for(let j=0;j<S.stages[i].length;j++){
            const f=S.stages[i][j],id=b.id+j;
            if(f.g<0)next.push({id,x:mv(f.M,b.x),faces:b.faces,loss:null});
            else{
              const x=mv(f.E,b.x),y=mv(transfer(f.g,b.faces,longer),x),loss=sub(x[0],y[0]);
              check(le(z,loss),"nonnegative exact leakage");
              next.push({id:id+"L",loss,x:null,faces:b.faces+1},{id,x:mv(f.F,y),faces:b.faces+1,loss:null});
            }
          }
        }
        active=next;const m=new Map(active.map(b=>[b.id,b.loss===null?trace(b.x):b.loss]));check(m.size===active.length,"exact unique paths");
        let total=z;for(const p of m.values()){check(le(z,p),"nonnegative exact mass");total=qa(total,p);}check(eq(total,one),"exact unit prefix mass");stages.push(m);
      }M.push(stages);
    }
    let delta=z,cancellations=0,probabilities=0;
    for(let d=0;d<3;d++){
      const groups=new Map();
      for(let k=0;k<64;k++){
        const [p,f,c,a,b,o]=Array.from({length:6},(_,i)=>k>>i&1),key=[p,f,...(d>=1?[c]:[]),...(d>=2?[o,o?b:a]:[])].join("/");
        if(!groups.has(key))groups.set(key,[]);groups.get(key).push(k);
      }
      for(const g of groups.values()){
        const m=M[g[0]][d];
        for(const k of g)check(M[k][d].size===m.size&&Object.keys(row.control[k][d]).length===m.size,"exact shared alphabet");
        for(const [key,p] of m){
          let coeff=0;
          for(const k of g){
            check(eq(M[k][d].get(key),p),"exact shared prefix probability");probabilities++;
            const h=row.control[k][d][key];check(Number.isSafeInteger(h),"integer control");coeff+=h;delta=qa(delta,qm(q(h,SCALE),M[k][d].get(key)));
          }
          check(coeff===0,"exact pointwise coefficient cancellation");cancellations++;
        }
      }
    }
    check(eq(delta,z),"exact total expectation correction zero");
    details.push({law:longer?"longer_memory":"binary_memory",root:row.root,probabilities,cancellations,expectation_correction:delta.map(String)});
  }
  // A setting-aware apparatus can violate the prefix assumption. Two
  // settings with opposite h(y)=1 at y=1 but unequal prefix probabilities.
  const shift=sub(q(3,4),q(1,4));check(eq(shift,q(1,2)),"future-context counterexample");
  return {schema:"oct07-exact-prefix/v1",checks,details,future_context_counterexample:{prefix_probability_0:"3/4",prefix_probability_1:"1/4",correction:"1/2"},scope:"Exact rational physical prefix propagation for two specified memory laws and one root; general unbiasedness follows from the pointwise cancellation identity conditional on common prefix marginals."};
}
