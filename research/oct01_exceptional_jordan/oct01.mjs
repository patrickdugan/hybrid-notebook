import {writeFileSync} from "node:fs";
function oct01(){
  // Matrix representation: a single rational denominator and integer
  // coordinates in the ordered real/octonion basis. Independent generic
  // multiplication table from oriented Fano lines.
  const triples=[[1,2,3],[1,4,5],[2,4,6],[3,4,7],[1,7,6],[2,5,7],[3,6,5]];
  const tab=Array.from({length:8},()=>Array(8).fill(null));
  for(let i=0;i<8;i++){tab[0][i]=[i,1n];tab[i][0]=[i,1n];if(i)tab[i][i]=[0,-1n];}
  for(const [a,b,c] of triples)for(const [i,j,k] of [[a,b,c],[b,c,a],[c,a,b]]){tab[i][j]=[k,1n];tab[j][i]=[k,-1n];}
  const abs=a=>a<0n?-a:a;
  function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a;}
  function q(n,d=1n){n=BigInt(n);d=BigInt(d);if(d===0n)throw Error("zero denom");if(d<0n){d=-d;n=-n;}const g=gcd(n,d);return {n:n/g,d:d/g};}
  const qa=(a,b)=>q(a.n*b.d+b.n*a.d,a.d*b.d), qm=(a,b)=>q(a.n*b.n,a.d*b.d),qn=a=>q(-a.n,a.d),qs=(a,b)=>qa(a,qn(b)),qe=(a,b)=>a.n===b.n&&a.d===b.d, qcmp=(a,b)=>a.n*b.d-b.n*a.d, qstr=a=>a.d===1n?String(a.n):`${a.n}/${a.d}`,flt=a=>Number(a.n)/Number(a.d);
  const Z=q(0),O=q(1);
  let assertions=0;
  function ck(v,msg){if(!v)throw Error(msg);assertions++;}
  function mat(x,d=1n){let g=d;for(const a of x)if(a)g=gcd(g,a);if(d<=0n)throw Error("matrix denom");return {v:g===1n?x:x.map(a=>a/g),d:d/g};}
  const zero=()=>Array(72).fill(0n);
  function ident(){const v=zero();for(let i=0;i<3;i++)v[8*(3*i+i)]=1n;return mat(v)}
  const I=ident();
  function plus(a,b){return mat(a.v.map((x,i)=>x*b.d+b.v[i]*a.d),a.d*b.d);}
  function scale(a,c){return mat(a.v.map(x=>x*c.n),a.d*c.d);}
  const minus=(a,b)=>plus(a,scale(b,q(-1))),equal=(a,b)=>a.d===b.d&&a.v.every((x,i)=>x===b.v[i]);
  function mm(a,b){
    const v=zero();
    for(let i=0;i<3;i++)for(let k=0;k<3;k++)for(let j=0;j<3;j++){
      const u=8*(3*i+k),w=8*(3*k+j),o=8*(3*i+j);
      for(let r=0;r<8;r++){const x=a.v[u+r];if(!x)continue;
        for(let s=0;s<8;s++){const y=b.v[w+s];if(!y)continue;const [t,e]=tab[r][s];v[o+t]+=x*y*e;}
      }
    }
    return mat(v,a.d*b.d);
  }
  const J=(a,b)=>scale(plus(mm(a,b),mm(b,a)),q(1,2));
  function U(a,b,assoc){return assoc?mm(mm(a,b),a):minus(scale(J(a,J(a,b)),q(2)),J(J(a,a),b));}
  const tr=a=>q(a.v[0]+a.v[32]+a.v[64],a.d);
  const ip=(a,b)=>tr(mm(a,b));
  function herm(a){for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<8;k++)if(a.v[8*(3*i+j)+k]!==a.v[8*(3*j+i)+k]*(k?-1n:1n))return false;return true;}
  function edge(i,j,k,c){const v=zero();v[8*(3*i+j)+k]=c.n;v[8*(3*j+i)+k]=k?-c.n:c.n;return mat(v,c.d);}
  const F12=(k,c)=>edge(0,1,k,c),F23=(k,c)=>edge(1,2,k,c),F31=(k,c)=>edge(2,0,k,c);
  const sum=xs=>xs.reduce(plus,mat(zero()));
  const A=plus(F12(1,q(3,5)),F23(0,q(4,5)));
  const B=plus(F12(2,q(3,5)),F31(0,q(4,5)));
  function Cmix(c,s){return sum([F23(3,qm(q(2,3),c)),F23(4,qm(q(2,3),s)),F31(2,q(2,3)),F12(0,q(1,3))]);}
  const C=Cmix(Z,O),C0=Cmix(O,Z);
  function projs(x,assoc){
    const xx=J(x,x), p=[scale(plus(xx,x),q(1,2)),minus(I,xx),scale(minus(xx,x),q(1,2))];
    ck(equal(J(x,xx),x)&&herm(x),"spin one");
    ck(equal(sum(p),I),"spectral completeness");
    for(let i=0;i<3;i++){ck(herm(p[i])&&qe(tr(p[i]),O)&&equal(J(p[i],p[i]),p[i]),"rank one");for(let j=i+1;j<3;j++)ck(equal(J(p[i],p[j]),mat(zero())),"orthogonal idempotents");}
    if(assoc)for(const v of p)ck(equal(mm(v,v),v),"associative projector");
    return p;
  }
  function direct(a,b,c,assoc){let v=U(c,J(a,b),assoc);return ip(c,minus(U(b,U(a,v,assoc),assoc),U(a,U(b,v,assoc),assoc)));}
  // Each setting is an actual partition, with a signed score per outcome.
  // Index 0 is a fully resolved +/-/0 measurement; index 1 preserves the
  // coherent +/- face as one outcome. First A uses +/- binary questions.
  function filters(P,first,choice){
    if(first){
      const j=choice===0?0:2,sign=choice===0?1:-1;
      return [{parts:[P[j]],w:q(sign,2)},{parts:P.filter((_,i)=>i!==j),w:q(-sign,2)}];
    }
    return choice===0?[{parts:[P[0]],w:q(2)},{parts:[P[1]],w:Z},{parts:[P[2]],w:q(2)}]:[{parts:[P[1]],w:Z},{parts:[P[0],P[2]],w:q(-1)}];
  }
  function channel(parts,x,assoc,g){
    const coherent=U(sum(parts),x,assoc);
    if(parts.length===1||g.n===0n)return coherent;
    return plus(scale(coherent,qs(O,g)),scale(sum(parts.map(p=>U(p,x,assoc))),g));
  }
  function estimator(a,b,c,assoc,g=Z,full=true,save=false){
    const P=projs(a,assoc),Q=projs(b,assoc),R=projs(c,assoc);
    let total=Z,V=Z,l1=Z,l2=Z,lo=null,hi=null,nterms=0,allPaths=0,rangeSq=Z;
    const groups=[];
    for(let bits=0;bits<64;bits++){
      const [prep,first,sc,sa,sb,ord]=Array.from({length:6},(_,i)=>bits>>i&1);
      const stages=[filters(P,true,first),filters(R,false,sc),...(ord===0?[filters(P,false,sa),filters(Q,false,sb)]:[filters(Q,false,sb),filters(P,false,sa)])];
      let mu=Z,m2=Z,mass=Z,zeroMass=Z,terms=[],n=0,min=Z,max=Z;
      function visit(x,w,stage,path){
        if(stage===4){
          for(let j=0;j<3;j++){
            const v=ip(R[j],x),ww=qm(w,q(j===0?1:j===2?-1:0));
            ck(qcmp(v,Z)>=0n&&qcmp(v,O)<=0n,"probability bound");
            mass=qa(mass,v);allPaths++;n++;
            if(!ww.n){zeroMass=qa(zeroMass,v);continue;}
            nterms++;mu=qa(mu,qm(ww,v));m2=qa(m2,qm(qm(ww,ww),v));l1=qa(l1,q(abs(ww.n),ww.d));l2=qa(l2,qm(ww,ww));
            if(lo===null||qcmp(v,lo)<0n)lo=v;if(hi===null||qcmp(v,hi)>0n)hi=v;
            if(qcmp(ww,min)<0n)min=ww;if(qcmp(ww,max)>0n)max=ww;
            if(save)terms.push({path:[...path,j],w:qstr(ww),p:qstr(v)});
          }return;
        }
        const outputs=[];
        for(let i=0;i<stages[stage].length;i++){
          const f=stages[stage][i],ww=qm(w,f.w);
          if(!full&&!ww.n)continue;
          const y=channel(f.parts,x,assoc,g);outputs.push(y);visit(y,ww,stage+1,[...path,i]);
        }
        if(full)ck(qe(qaMany(outputs.map(tr)),tr(x)),"instrument trace conservation");
      }
      function qaMany(xs){return xs.reduce(qa,Z);}
      const sign=(prep?-1:1)*(ord?-1:1);
      visit(Q[prep?2:0],q(sign),0,[]);
      if(full)ck(qe(mass,O),"setting joint mass");
      else ck(qcmp(mass,O)<=0n,"subnormalized nonzero paths");
      const v=qs(m2,qm(mu,mu));ck(qcmp(v,Z)>=0n,"variance");
      total=qa(total,mu);V=qa(V,v);rangeSq=qa(rangeSq,qm(qs(max,min),qs(max,min)));
      groups.push({setting:[prep,first,sc,sa,sb,ord],paths:n,probability_mass:qstr(mass),zero_payoff_mass:qstr(zeroMass),mean:qstr(mu),variance:qstr(v),range:[qstr(min),qstr(max)],...(save?{terms}:{})});
    }
    ck(nterms===864,"864 scored paths");ck(qe(l1,q(2000))&&qe(l2,q(5832)),"weights");
    ck(qe(rangeSq,q(1000)),"Hoeffding ranges");
    return {total,V,summary:{settings:groups.length,scored_terms:nterms,paths:allPaths,witness:qstr(total),variance_sum:qstr(V),variance_float:flt(V),l1:qstr(l1),l2:qstr(l2),min_probability:qstr(lo),max_probability:qstr(hi),range_squared_sum:qstr(rangeSq)},groups};
  }
  const exceptional=estimator(A,B,C,false,Z,true,true);
  ck(qe(direct(A,B,C,false),exceptional.total)&&qe(exceptional.total,q(1408,15625)),"exceptional value");
  ck(qe(exceptional.V,q(75992271569998n,1483154296875n)),"variance");
  ck(exceptional.summary.min_probability==="478594882757/142382812500000"&&exceptional.summary.max_probability==="461719181927/5932617187500","probability extrema");
  const shots=q(25n*exceptional.V.n*exceptional.total.d**2n,exceptional.V.d*exceptional.total.n**2n);const uniform=(shots.n+shots.d-1n)/shots.d;
  ck(uniform===157746n,"uniform shots");
  const neyman=Math.ceil(25*exceptional.groups.reduce((s,g)=>{let [n,d="1"]=g.variance.split("/");return s+Math.sqrt(Number(n)/Number(d));},0)**2/flt(exceptional.total)**2);
  const swapped=direct(B,A,C,false);ck(qe(swapped,qn(exceptional.total)),"order sign");
  let mix=[];
  for(const [co,si] of [[q(1),Z],[q(4,5),q(3,5)],[q(3,5),q(4,5)],[Z,O]]){
    const v=direct(A,B,Cmix(co,si),false),want=qm(q(1408,15625),qm(si,si));ck(qe(v,want),"mix law");mix.push({cos:qstr(co),sin:qstr(si),witness:qstr(v)});
  }
  const assoc=estimator(A,B,C0,true,Z,true,false);ck(qe(assoc.total,Z)&&qe(direct(A,B,C0,true),Z),"quaternionic null");
  // Independent real qutrit construction: rational rotations of diag(1,0,-1).
  function rot(i,j,t){const c=qs(O,qm(t,t)),d=qa(O,qm(t,t)),cos=q(c.n*d.d,c.d*d.n),sin=q(2n*t.n*d.d,t.d*d.n);let v=zero();let den=cos.d*sin.d;for(let k=0;k<3;k++)v[8*(3*k+k)]=k===i||k===j?cos.n*(den/cos.d):den;v[8*(3*i+j)]=-sin.n*(den/sin.d);v[8*(3*j+i)]=sin.n*(den/sin.d);return mat(v,den);}
  function trans(x){return mat(Array.from({length:72},(_,i)=>{const k=i%8,j=Math.floor(i/8)%3,r=Math.floor(i/24);return x.v[8*(3*j+r)+k]*(k?-1n:1n);}),x.d);}
  const diag=(()=>{let v=zero();v[0]=1n;v[64]=-1n;return mat(v)})();
  function observable(t,u,v){const r=mm(mm(rot(0,1,t),rot(1,2,u)),rot(0,2,v));ck(equal(mm(r,trans(r)),I),"orthogonal rotation");return mm(mm(r,diag),trans(r));}
  // Register fixed asymmetric frames before any noise result.
  const RA=observable(q(1,3),q(2,5),q(-1,4)),RB=observable(q(-2,3),q(1,2),q(1,5)),RC=observable(q(3,4),q(-1,3),q(2,7));
  // Independent signed-map evaluator avoids repeating 64 partitions in sweep.
  function fastNoise(a,b,c,g){
    const P=projs(a,true),Q=projs(b,true),R=projs(c,true);
    const Uop=(p,x)=>sum([0,1].flatMap(k=>filters(p,false,k)).filter(f=>f.w.n).map(f=>scale(channel(f.parts,x,true,g),f.w)));
    const Lop=(p,x)=>sum([0,1].flatMap(k=>filters(p,true,k)).map(f=>scale(channel(f.parts,x,true,g),f.w)));
    const y=Uop(R,Lop(P,b));return ip(c,minus(Uop(Q,Uop(P,y)),Uop(P,Uop(Q,y))));
  }
  let noise=[];
  for(const g of [Z,q(1,1000),q(1,100),q(1,20),q(1,10),q(1,2),O]){
    const v=fastNoise(RA,RB,RC,g),w=fastNoise(A,B,C0,g);
    noise.push({gamma:qstr(g),real_witness:qstr(v),real_float:flt(v),quaternionic_witness:qstr(w),quaternionic_float:flt(w)});
    if(g.n===0n)ck(qe(v,Z)&&qe(w,Z),"ideal null");
  }
  const realNoisy=estimator(RA,RB,RC,true,q(1,10),true,false);
  ck(qe(realNoisy.total,fastNoise(RA,RB,RC,q(1,10)))&&realNoisy.total.n!==0n,"noise expanded parity");
  const realIdeal=estimator(RA,RB,RC,true,Z,true,false);
  ck(qe(realIdeal.total,Z)&&qe(direct(RA,RB,RC,true),Z),"real ideal null");
  return {receipt:{schema:"hybrid-notebook-oct01/v1",source_commit:"03addc805fe08255f4f100843e837d25ed42f249",assertions,exceptional:{...exceptional.summary,uniform_shots_per_setting:Number(uniform),uniform_total:Number(uniform)*64,neyman_continuous_ceiling:neyman},mixing:mix,quaternionic_control:assoc.summary,real_control:realIdeal.summary,real_noisy_gamma_0_1:realNoisy.summary,noise,scope:"Exact finite algebra and specified instrument models. No physical octonionic access, experiment, or hardware execution."},settings:exceptional.groups};
}
const r=oct01();if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(r.settings,null,2)+"\n");console.log(JSON.stringify(r.receipt,null,2));
