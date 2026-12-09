function run(){
  const tol=1e-10; function assert(x,msg){if(!x)throw Error(msg)}
  function pop(x){let k=0;while(x){x&=x-1;k++}return k}
  function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
  function polar(r,t){return [r*Math.cos(t),r*Math.sin(t)]}
  function conj(z){return [z[0],-z[1]]}
  function add(z,w){return [z[0]+w[0],z[1]+w[1]]}
  function mul(z,w){return [z[0]*w[0]-z[1]*w[1],z[0]*w[1]+z[1]*w[0]]}
  function get(v,i){return [v[2*i],v[2*i+1]]}
  function put(v,i,z){v[2*i]=z[0];v[2*i+1]=z[1]}
  function makeGates(n,depth,seed){
    const r=rng(seed),g=[];
    for(let d=0;d<depth;d++){
      const p=Array.from({length:n},(_,i)=>i);
      for(let i=n-1;i>0;i--){let j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}
      for(let i=0;i+1<n;i+=2){
        const t=Math.acos(Math.sqrt(r())),u=2*Math.PI*r(),v=2*Math.PI*r(),h=2*Math.PI*r(),phase=polar(1,h);
        const m=[[polar(1,2*Math.PI*r()),[0,0],[0,0],[0,0]],
        [[0,0],mul(phase,polar(Math.cos(t),u)),mul(phase,polar(Math.sin(t),v)),[0,0]],
        [[0,0],mul(phase,polar(-Math.sin(t),-v)),mul(phase,polar(Math.cos(t),-u)),[0,0]],
        [[0,0],[0,0],[0,0],polar(1,2*Math.PI*r())]];
        g.push({a:p[i],b:p[i+1],m});
      }
    }return g
  }
  function matrix(g,rev){return rev?g.m.map((row,i)=>row.map((_,j)=>conj(g.m[j][i]))):g.m}
  function fullU(v,n,gates,rev){
    const gs=rev?[...gates].reverse():gates;
    for(const g of gs){
      const m=matrix(g,rev),a=1<<g.a,b=1<<g.b,mask=a|b,out=new Float64Array(v.length);
      for(let x=0;x<(1<<n);x++){
        const col=((x&a)?1:0)+((x&b)?2:0),base=x&~mask,z=get(v,x);
        for(let row=0;row<4;row++){const y=base|((row&1)?a:0)|((row&2)?b:0),w=mul(m[row][col],z);out[2*y]+=w[0];out[2*y+1]+=w[1]}
      }v=out
    }return v
  }
  function fullX(v,bit){const w=new Float64Array(v.length);for(let x=0;x<v.length/2;x++)put(w,x^(1<<bit),get(v,x));return w}
  function fullZ(v,bit){const w=v.slice();for(let x=0;x<w.length/2;x++)if(x&(1<<bit)){w[2*x]*=-1;w[2*x+1]*=-1}return w}
  function norm(v){let s=0;for(const x of v)s+=x*x;return s}
  function zexp(v,labels,M){let s=0;for(let i=0;i<labels.length;i++){const x=labels[i];s+=(x&(1<<M)?-1:1)*(v[2*i]**2+v[2*i+1]**2)}return s}
  function layout(n,q,j){
    const labels=[];for(let x=0;x<(1<<n);x++){const d=Math.abs(pop(x)-q);if(d<=j&&(j-d)%2===0)labels.push(x)}
    return {labels,index:new Map(labels.map((x,i)=>[x,i]))}
  }
  function grayCost(i,j){return 2*pop(i^j)-1}
  function compactU(v,L,gates,rev,stats){
    for(const g of rev?[...gates].reverse():gates){
      const m=matrix(g,rev),a=1<<g.a,b=1<<g.b;
      for(let i=0;i<L.labels.length;i++){
        const x=L.labels[i],c=((x&a)?1:0)+((x&b)?2:0);
        if(c===0||c===3){put(v,i,mul(m[c][c],get(v,i)));stats.phases++;stats.controlled++}
        else if(c===1){
          const j=L.index.get(x^a^b);assert(j!==undefined,"sector closure");
          const u=get(v,i),w=get(v,j);put(v,i,add(mul(m[1][1],u),mul(m[1][2],w)));put(v,j,add(mul(m[2][1],u),mul(m[2][2],w)));
          stats.blocks++;stats.controlled+=grayCost(i,j)
        }
      }
    }return v
  }
  function compactX(v,L,K,bit,stats){
    const size=v.length/2,p=new Int32Array(size).fill(-1),used=new Uint8Array(size);
    for(let i=0;i<L.labels.length;i++){const j=K.index.get(L.labels[i]^(1<<bit));assert(j!==undefined&&!used[j],"X injection");p[i]=j;used[j]=1}
    let j=0;for(let i=L.labels.length;i<size;i++){while(used[j])j++;p[i]=j;used[j]=1}
    assert(used.every(x=>x===1),"permutation extension");
    const seen=new Uint8Array(size);
    for(let i=0;i<size;i++)if(!seen[i]){seen[i]=1;for(let k=p[i];k!==i;k=p[k]){assert(!seen[k],"permutation cycle");seen[k]=1;stats.swaps++;stats.controlled+=grayCost(i,k)}}
    const w=new Float64Array(v.length);for(let i=0;i<size;i++)put(w,p[i],get(v,i));return w
  }
  function compactZ(v,L,M,stats){for(let i=0;i<L.labels.length;i++)if(L.labels[i]&(1<<M)){v[2*i]*=-1;v[2*i+1]*=-1;stats.phases++;stats.controlled++}return v}
  function compare(v,L,f){
    let e=0,leak=0;for(let x=0;x<f.length/2;x++){const i=L.index.get(x);if(i===undefined)leak=Math.max(leak,Math.hypot(...get(f,x)));else e=Math.max(e,Math.hypot(v[2*i]-f[2*x],v[2*i+1]-f[2*x+1]))}
    for(let i=L.labels.length;i<v.length/2;i++)leak=Math.max(leak,Math.hypot(...get(v,i)));
    assert(e<tol&&leak<tol,"state mismatch or leakage");return Math.max(e,leak)
  }
  function calc(n,q,depth,seed){
    const labels=Array.from({length:1<<n},(_,i)=>i),B=0,M=n-1,gates=makeGates(n,depth,seed),L=[0,1,2].map(j=>layout(n,q,j)),width=Math.ceil(Math.log2(Math.max(...L.map(l=>l.labels.length)))),stats={phases:0,blocks:0,swaps:0,controlled:0};
    const init=(1<<q)-1,z=init&(1<<M)?-1:1,initial=new Float64Array(2*(1<<n));initial[2*init]=1;
    let f=initial.slice(),v=new Float64Array(2*(1<<width));v[2*L[0].index.get(init)]=1;
    let maxStateError=0,checks=0;function check(j){maxStateError=Math.max(maxStateError,compare(v,L[j],f));assert(Math.abs(norm(v)-1)<tol&&Math.abs(norm(f)-1)<tol,"norm");checks++}
    check(0);f=fullU(f,n,gates,false);v=compactU(v,L[0],gates,false,stats);check(0);
    f=fullX(f,B);v=compactX(v,L[0],L[1],B,stats);check(1);
    f=fullU(f,n,gates,true);v=compactU(v,L[1],gates,true,stats);check(1);
    f=fullZ(f,M);v=compactZ(v,L[1],M,stats);check(1);
    const mid=f.slice();
    f=fullU(f,n,gates,false);v=compactU(v,L[1],gates,false,stats);check(1);
    f=fullX(f,B);v=compactX(v,L[1],L[2],B,stats);check(2);
    f=fullU(f,n,gates,true);v=compactU(v,L[2],gates,true,stats);check(2);
    const exact=z*zexp(f,labels,M),encoded=z*zexp(v,L[2].labels,M);
    function echo(w){return fullU(fullX(fullU(w,n,gates,false),B),n,gates,true)}
    // Direct definition (WZ)^4, independent of the two-echo expectation identity.
    let direct=initial.slice();for(let k=0;k<4;k++)direct=echo(fullZ(direct,M));
    const directVal=direct[2*init],directImag=direct[2*init+1];
    // Insert a deterministic sector phase between echoes; decompose independently by projection.
    let phase=mid.slice(),low=mid.slice(),high=mid.slice();
    for(let x=0;x<labels.length;x++){
      if(pop(x)===q+1){phase[2*x]*=-1;phase[2*x+1]*=-1;put(low,x,[0,0])}
      else put(high,x,[0,0]);
    }
    const flipped=z*zexp(echo(phase),labels,M),incoherent=z*(zexp(echo(low),labels,M)+zexp(echo(high),labels,M)),diag=(exact+flipped)/2,coherence=(exact-flipped)/2;
    const error=Math.max(Math.abs(exact-encoded),Math.abs(exact-directVal),Math.abs(directImag),Math.abs(diag-incoherent));
    assert(error<tol,"observable, direct identity or phase decomposition");
    // Phase-flipped compact replay, same width. Sign acts on the charge label coherently.
    let vp=new Float64Array(2*(1<<width));vp[2*L[0].index.get(init)]=1;const tmp={phases:0,blocks:0,swaps:0,controlled:0};
    vp=compactU(vp,L[0],gates,false,tmp);vp=compactX(vp,L[0],L[1],B,tmp);vp=compactU(vp,L[1],gates,true,tmp);vp=compactZ(vp,L[1],M,tmp);
    let signPhases=0;for(let i=0;i<L[1].labels.length;i++)if(pop(L[1].labels[i])===q+1){vp[2*i]*=-1;vp[2*i+1]*=-1;signPhases++}
    vp=compactU(vp,L[1],gates,false,tmp);vp=compactX(vp,L[1],L[2],B,tmp);vp=compactU(vp,L[2],gates,true,tmp);
    const phaseError=Math.abs(z*zexp(vp,L[2].labels,M)-flipped);assert(phaseError<tol,"encoded phase control");
    function rounded(x){return Number(x.toFixed(12))}
    return {n,q,depth,seed,width,stageDimensions:L.map(l=>l.labels.length),stateChecks:checks,exact:rounded(exact),diagonal:rounded(diag),coherence:rounded(coherence),absCoherence:rounded(Math.abs(coherence)),stateError:maxStateError,observableError:Math.max(error,phaseError),originalTwoQubitGates:4*gates.length,encodedBlocks:stats.blocks,encodedPhases:stats.phases,encodedSwapTranspositions:stats.swaps,fullyControlledOneQubitPrimitives:stats.controlled,phaseControlAdditionalPhases:signPhases};
  }
  function C(n,k){if(k<0||k>n)return 0n;let v=1n;for(let j=1;j<=k;j++)v=v*BigInt(n-j+1)/BigInt(j);return v}
  function capacity(n,q){let d=[C(n,q),C(n,q-1)+C(n,q+1),C(n,q-2)+C(n,q)+C(n,q+2)],mx=d.reduce((a,b)=>a>b?a:b);return {n,q,dimensions:d.map(String),width:mx===1n?0:(mx-1n).toString(2).length}}
  const rows=[];
  for(const n of [6,8,10,12])for(const q of [...new Set([0,1,Math.floor(n/2),Math.round(.78125*n),n-2,n-1,n])].sort((a,b)=>a-b))for(const depth of [3,7])for(const seed of [101,202])rows.push(calc(n,q,depth,seed));
  const maxStateError=Math.max(...rows.map(x=>x.stateError)),maxObservableError=Math.max(...rows.map(x=>x.observableError));
  const reduced=rows.filter(x=>x.width<x.n),lost=rows.filter(x=>x.absCoherence>.04),high=rows.filter(x=>x.q===Math.round(.78125*x.n)),maxCoherence=Math.max(...rows.map(x=>x.absCoherence));
  const summary={cases:rows.length,stateChecks:rows.reduce((s,x)=>s+x.stateChecks,0),stateAndObservableTolerance:tol,maxStateErrorUpperBound:Math.ceil(maxStateError*1e14)/1e14,maxObservableErrorUpperBound:Math.ceil(maxObservableError*1e14)/1e14,reducedWidthCases:reduced.length,coherenceDeletionErrorAbove004:lost.length,headlineLikeCases:high.length,headlineLikeDeletionErrorAbove004:high.filter(x=>x.absCoherence>.04).length,maxCoherence,headlineLikeMaxCoherence:Math.max(...high.map(x=>x.absCoherence)),maxSavings:Math.max(...rows.map(x=>x.n-x.width)),maxControlledPrimitives:Math.max(...rows.map(x=>x.fullyControlledOneQubitPrimitives)),hardwareUse:0,sourceFixture:"synthetic charge-conserving random matchings; not the published circuit"};
  return {summary,capacity:[50,54,56,60,62,64].map(q=>capacity(64,q)),rows:rows.map(({stateError,observableError,...r})=>r)};
}

console.log(JSON.stringify(run(), null, 2));
