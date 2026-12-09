function run(){
  const tol=1e-9;
  const assert=(p,m)=>{if(!p)throw Error(m)};
  const pop=x=>{let k=0;while(x){x&=x-1;k++}return k};
  function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
  function shuffle(p,r){for(let i=p.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}return p}
  const polar=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
  const conj=z=>[z[0],-z[1]];
  function gate(a,b,r){
    const t=Math.acos(Math.sqrt(r())),u=2*Math.PI*r(),v=2*Math.PI*r(),h=2*Math.PI*r();
    return {a,b,m:[polar(1,2*Math.PI*r()),polar(Math.cos(t),h+u),polar(Math.sin(t),h+v),polar(-Math.sin(t),h-v),polar(Math.cos(t),h-u),polar(1,2*Math.PI*r())]}
  }
  function gates(n,w,depth,seed,top){
    const r=rng(seed),gs=[];
    for(let d=0;d<depth;d++){
      if(top==="mixed"){
        const p=shuffle(Array.from({length:n},(_,i)=>i),r);
        for(let j=0;j<n;j+=2)gs.push(gate(p[j],p[j+1],r));
      }else{
        for(let a=0;a<n;a+=w){const p=shuffle(Array.from({length:w},(_,i)=>a+i),r);for(let j=0;j<w;j+=2)gs.push(gate(p[j],p[j+1],r))}
        if(top==="sparse"&&d%3===1){const b=Math.floor(d/3)%(n/w-1);gs.push(gate(b*w+Math.floor(r()*w),(b+1)*w+Math.floor(r()*w),r))}
      }
    }return gs
  }
  function mat(g,rev){const m=g.m;return rev?[conj(m[0]),conj(m[1]),conj(m[3]),conj(m[2]),conj(m[4]),conj(m[5])]:m}
  function phase(v,i,p){const x=v[2*i],y=v[2*i+1];v[2*i]=p[0]*x-p[1]*y;v[2*i+1]=p[0]*y+p[1]*x}
  function pair(v,i,j,m){
    const a=v[2*i],b=v[2*i+1],c=v[2*j],d=v[2*j+1],p=m[1],q=m[2],r=m[3],s=m[4];
    v[2*i]=p[0]*a-p[1]*b+q[0]*c-q[1]*d;
    v[2*i+1]=p[0]*b+p[1]*a+q[0]*d+q[1]*c;
    v[2*j]=r[0]*a-r[1]*b+s[0]*c-s[1]*d;
    v[2*j+1]=r[0]*b+r[1]*a+s[0]*d+s[1]*c
  }
  const prob=(v,i)=>v[2*i]**2+v[2*i+1]**2;
  function fullGate(v,g,rev){
    const a=1<<g.a,b=1<<g.b,m=mat(g,rev);
    for(let x=0;x<v.length/2;x++){const c=Number(!!(x&a))+2*Number(!!(x&b));if(c===0)phase(v,x,m[0]);else if(c===3)phase(v,x,m[5]);else if(c===1)pair(v,x,x^a^b,m)}
  }
  function fullX(v,B){let b=1<<B;for(let x=0;x<v.length/2;x++)if(!(x&b)){let y=x|b,a=v[2*x],c=v[2*x+1];v[2*x]=v[2*y];v[2*x+1]=v[2*y+1];v[2*y]=a;v[2*y+1]=c}}
  function fullZ(v,M){for(let x=0;x<v.length/2;x++)if(x&(1<<M)){v[2*x]*=-1;v[2*x+1]*=-1}}
  function echoFull(v,gs,B){for(const g of gs)fullGate(v,g,false);fullX(v,B);for(let i=gs.length-1;i>=0;i--)fullGate(v,gs[i],true);return v}
  function exp(v,labels,M){let s=0;for(let i=0;i<v.length/2;i++){const x=labels?labels[i]:i;if(x>=0)s+=(x&(1<<M)?-1:1)*prob(v,i)}return s}
  function norm(v){let s=0;for(let x of v)s+=x*x;return s}
  function layout(n,w,mode){
    const blocks=[];let width=0;
    for(let k=0;k<n/w;k++){
      const a=[];for(let x=0;x<(1<<w);x++){const holes=w-pop(x);if(k===0||(mode==="fixed"?holes===1:holes<=(w===4?1:2)))a.push(x)}
      const bits=Math.ceil(Math.log2(a.length));blocks.push({k,a,index:new Map(a.map((x,i)=>[x,i])),bits,offset:width,mask:((1<<bits)-1)<<width});width+=bits;
    }
    const labels=new Int32Array(1<<width).fill(-1);
    for(let i=0;i<labels.length;i++){let x=0,valid=true;for(const b of blocks){const v=b.a[(i&b.mask)>>b.offset];if(v===undefined){valid=false;break}x|=v<<(b.k*w)}if(valid)labels[i]=x}
    return {blocks,width,labels,w,n}
  }
  function encode(L,x){let i=0;for(const b of L.blocks){const j=b.index.get((x>>(b.k*L.w))&((1<<L.w)-1));assert(j!==undefined,"initial outside window");i|=j<<b.offset}return i}
  function gateTable(L,g){
    const a=L.blocks[Math.floor(g.a/L.w)],b=L.blocks[Math.floor(g.b/L.w)],same=a===b,blocks=same?[a]:[a,b],mask=a.mask|b.mask;
    const entries=[],labels=new Map(),local=new Map();let phases=0,pairs=0,missing=0,cost=0;
    for(let i=0;i<a.a.length;i++)for(let j=0;j<(same?1:b.a.length);j++){
      const id=(i<<a.offset)|(same?0:j<<b.offset),x=(a.a[i]<<(a.k*L.w))|(same?0:b.a[j]<<(b.k*L.w));
      labels.set(x,id);local.set(id,x)
    }
    const ga=1<<g.a,gb=1<<g.b;
    for(const [id,x] of local){
      const c=Number(!!(x&ga))+2*Number(!!(x&gb));
      if(c===0||c===3){entries.push({id,c,kind:0});phases++;cost++}
      else{const j=labels.get(x^ga^gb);if(j===undefined){entries.push({id,c,kind:2});missing++}else if(c===1){entries.push({id,j,c,kind:1});pairs++;cost+=2*pop(id^j)-1}}
    }
    const originalLocal=blocks.reduce((s,t)=>s+t.bits,0);
    return {mask,entries,phases,pairs,missing,cost,cross:!same,arity:originalLocal}
  }
  function compactGate(v,g,T,rev){
    const m=mat(g,rev);let loss=0;
    for(let k=0;k<v.length/2;k++)if(!(k&T.mask)){
      for(const e of T.entries){
        const i=k|e.id;
        if(e.kind===0)phase(v,i,m[e.c===0?0:5]);
        else if(e.kind===1)pair(v,i,k|e.j,m);
        else{
          const a=e.c===1?m[1]:m[4],b=e.c===1?m[3]:m[2];
          loss+=prob(v,i)*((a[0]-1)**2+a[1]**2+b[0]**2+b[1]**2)
        }
      }
    }
    return Math.sqrt(loss)
  }
  function compactX(v,L,B){
    const b=L.blocks[0];assert(B<L.w&&b.a.length===1<<L.w,"butterfly block must be full");
    const mask=1<<(b.offset+B);
    for(let x=0;x<v.length/2;x++)if(!(x&mask)){const y=x|mask,a=v[2*x],c=v[2*x+1];v[2*x]=v[2*y];v[2*x+1]=v[2*y+1];v[2*y]=a;v[2*y+1]=c}
  }
  function compactZ(v,L,M){for(let i=0;i<L.labels.length;i++)if(L.labels[i]>=0&&(L.labels[i]&(1<<M))){v[2*i]*=-1;v[2*i+1]*=-1}}
  function echoCompact(v,L,gs,ts,B){let bound=0;for(let i=0;i<gs.length;i++)bound+=compactGate(v,gs[i],ts[i],false);compactX(v,L,B);for(let i=gs.length-1;i>=0;i--)bound+=compactGate(v,gs[i],ts[i],true);return bound}
  function phaseFull(v,q){for(let i=0;i<v.length/2;i++)if(pop(i)===q+1){v[2*i]*=-1;v[2*i+1]*=-1}else if(pop(i)!==q-1)assert(prob(v,i)<tol,"full charge leakage")}
  function phaseLocal(v,L,q){
    const powers=[[1,0],[0,1],[-1,0],[0,-1]];
    for(const b of L.blocks)for(let i=0;i<v.length/2;i++)if(L.labels[i]>=0)phase(v,i,powers[pop(b.a[(i&b.mask)>>b.offset])%4]);
    const common=powers[((-(q-1)%4)+4)%4];
    for(let i=0;i<v.length/2;i++)if(L.labels[i]>=0){const c=pop(L.labels[i]);if(c!==q-1&&c!==q+1)assert(prob(v,i)<tol,"compact charge leakage");phase(v,i,common)}
  }
  function stateDistance(f,v,L){
    let d=0;const seen=new Uint8Array(f.length/2);
    for(let i=0;i<L.labels.length;i++){const x=L.labels[i];if(x<0){assert(prob(v,i)<tol,"padding leak");continue}seen[x]=1;d+=(v[2*i]-f[2*x])**2+(v[2*i+1]-f[2*x+1])**2}
    for(let x=0;x<seen.length;x++)if(!seen[x])d+=prob(f,x);return Math.sqrt(d)
  }
  function initial(n,w){let x=(1<<n)-1;for(let a=0;a<n;a+=w)x^=1<<(a+w-1);if(w===6)x^=1<<(w-2);return x}
  function calc(n,w,depth,seed,top){
    const gs=gates(n,w,depth,seed,top),B=0,M=seed===101?1:n-2,x=initial(n,w),q=pop(x),z=x&(1<<M)?-1:1;
    const f=new Float64Array(2*(1<<n));f[2*x]=1;echoFull(f,gs,B);fullZ(f,M);
    const fm=f.slice(),fp=f.slice();phaseFull(fm,q);echoFull(fp,gs,B);echoFull(fm,gs,B);
    const cp=z*exp(fp,null,M),cm=z*exp(fm,null,M),coh=(cp-cm)/2,rows=[];
    for(const mode of ["fixed","cap"]){
      const L=layout(n,w,mode),ts=gs.map(g=>gateTable(L,g)),v=new Float64Array(2*(1<<L.width));v[2*encode(L,x)]=1;
      const e1=echoCompact(v,L,gs,ts,B);compactZ(v,L,M);
      assert(stateDistance(f,v,L)<=e1+tol,"first echo telescoping bound");
      const vm=v.slice(),vp=v.slice();phaseLocal(vm,L,q);
      const ep=e1+echoCompact(vp,L,gs,ts,B),em=e1+echoCompact(vm,L,gs,ts,B);
      const ap=z*exp(vp,L.labels,M),am=z*exp(vm,L.labels,M),ac=(ap-am)/2;
      const dp=stateDistance(fp,vp,L),dm=stateDistance(fm,vm,L);
      assert(Math.abs(norm(vp)-1)<tol&&Math.abs(norm(vm)-1)<tol,"norm drift");
      assert(dp<=ep+tol&&dm<=em+tol,"telescoping bound");
      assert(Math.abs(ap-cp)<=Math.min(2,2*ep)+tol&&Math.abs(am-cm)<=Math.min(2,2*em)+tol,"observable bound");
      const localCost=4*ts.filter(t=>!t.cross).reduce((s,t)=>s+t.cost,0),crossCost=4*ts.filter(t=>t.cross).reduce((s,t)=>s+t.cost,0);
      const phaseCost=L.blocks.reduce((s,b)=>s+b.a.filter(x=>pop(x)%4!==0).length,0);
      rows.push({n,w,depth,seed,top,mode,q,M,width:L.width,savings:n-L.width,originalTwoQubitGates:4*gs.length,crossOriginal:4*ts.filter(t=>t.cross).length,localControlledPrimitives:localCost,crossControlledPrimitives:crossCost,controlledPrimitives:localCost+crossCost,phaseToggleLocalDiagonalTerms:phaseCost,maxPrimitiveArity:Math.max(...ts.map(t=>t.arity)),exact:cp,approx:ap,exactCoherence:coh,approxCoherence:ac,absError:Math.abs(ap-cp),coherenceError:Math.abs(ac-coh),observableCertificate:Math.min(2,2*ep),phaseCertificate:Math.min(2,2*em),coherenceCertificate:(Math.min(2,2*ep)+Math.min(2,2*em))/2,stateDistance:dp,phaseStateDistance:dm,firstEchoResidual:e1});
    }return rows
  }
  const rows=[];
  for(const [n,w] of [[8,4],[12,4],[16,4],[12,6]])for(const depth of [3,7])for(const seed of [101,202])for(const top of ["local","sparse","mixed"])rows.push(...calc(n,w,depth,seed,top));
  const summary=[];
  for(const top of ["local","sparse","mixed"])for(const mode of ["fixed","cap"]){
    const a=rows.filter(r=>r.top===top&&r.mode===mode);
    summary.push({top,mode,cases:a.length,within004:a.filter(r=>r.absError<=.04).length,coherenceWithin004:a.filter(r=>r.coherenceError<=.04).length,bothWithin004:a.filter(r=>r.absError<=.04&&r.coherenceError<=.04).length,certifiedBoth004:a.filter(r=>r.observableCertificate<=.04&&r.coherenceCertificate<=.04).length,exact:a.filter(r=>r.absError<tol&&r.coherenceError<tol).length,mae:a.reduce((s,r)=>s+r.absError,0)/a.length,coherenceMAE:a.reduce((s,r)=>s+r.coherenceError,0)/a.length,maxError:Math.max(...a.map(r=>r.absError)),maxCoherenceError:Math.max(...a.map(r=>r.coherenceError)),minSaving:Math.min(...a.map(r=>r.savings)),maxSaving:Math.max(...a.map(r=>r.savings)),maxArity:Math.max(...a.map(r=>r.maxPrimitiveArity))});
  }
  const rnum=x=>typeof x==="number"&&!Number.isInteger(x)?Number(x.toFixed(12)):x;
  const rounded=r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,rnum(v)]));
  return {protocol:{tolerance:tol,errorGate:.04,hardwareUse:0,fixtures:rows.length/2,arms:rows.length,fullAndCompactNormChecks:rows.length*2,phaseAndNormalCertificateChecks:rows.length*2,firstEchoCertificateChecks:rows.length,seedRoles:"101,202 exploratory; no held-out confirmation",primitiveScope:"two-level Gray-path controlled one-qubit primitives for four traversals; butterfly, intermediate Z, final readout and compilation excluded; phase toggle diagonal terms counted separately"},summary:summary.map(rounded),rows:rows.map(rounded)};
}

console.log(JSON.stringify(run(), null, 2));
