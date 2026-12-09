export function functionalCertifier(L) {
  const dv=new DataView(new ArrayBuffer(8));
  let rounded=0;
  function up(x) {
    if(!Number.isFinite(x)) throw Error("nonfinite interval");
    rounded++;
    if(x===0) return Number.MIN_VALUE;
    dv.setFloat64(0,x,false);
    const b=dv.getBigUint64(0,false);
    dv.setBigUint64(0,x>0?b+1n:b-1n,false);
    const y=dv.getFloat64(0,false);
    if(!Number.isFinite(y)) throw Error("interval overflow");
    return y;
  }
  const dn=x=>-up(-x), z=[0,0], iv=x=>[x,x], zero=a=>a[0]===0&&a[1]===0;
  const ia=(a,b)=>zero(a)?b:zero(b)?a:[dn(a[0]+b[0]),up(a[1]+b[1])];
  const neg=a=>[-a[1],-a[0]];
  function im(a,b) {
    if(zero(a)||zero(b))return z;
    const p=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]];
    return [dn(Math.min(...p)),up(Math.max(...p))];
  }
  const div=(a,b)=>{if(!(b[0]>0))throw Error("positive divisor");return im(a,[dn(1/b[1]),up(1/b[0])]);};
  const abs=a=>Math.max(Math.abs(a[0]),Math.abs(a[1]));
  const zv=n=>Array(n).fill(z), zm=(m,n)=>Array.from({length:m},()=>zv(n));
  const va=(a,b)=>a.map((x,i)=>ia(x,b[i])), vs=(a,b)=>a.map(x=>im(x,b));
  const dot=(a,b)=>a.reduce((s,x,i)=>ia(s,im(x,b[i])),z);
  const mv=(A,x)=>A.map(r=>dot(r,x)), mm=(A,B)=>A.map(r=>L.trans(B).map(c=>dot(r,c)));
  const ma=(A,B)=>A.map((r,i)=>va(r,B[i])), ms=(A,c)=>A.map(r=>vs(r,c));
  const ua=(a,b)=>a===0?b:b===0?a:up(a+b), um=(a,b)=>a===0||b===0?0:up(a*b);
  const plus=(a,b)=>a.map((x,i)=>ua(x,b[i])), udot=(a,b)=>a.reduce((s,x,i)=>ua(s,um(x,b[i])),0), uv=(A,x)=>A.map(r=>udot(r,x));
  const geo=L.geometry({v:iv,plus:ia,mul:im,div,neg});
  const n=11*16+9,dim=18,group=id=>id<176?Math.floor(id/16):11;
  function certify(R,ratios,radii,prediction) {
    const rad=id=>radii[id],start=rounded,fit=L.fitRat(ratios,(a,b)=>div(iv(a),iv(b)));
    const coefficients=new Map(),grad=zv(n);
    let local2=0,tail=0,center=z,terms=0;
    for(let k=0;k<64;k++){
      const S=geo.settings(R.params,k),M=[],D=[],ds=[];
      for(const stage of S.stages){
        let A=zm(dim,dim),B=L.mat(dim,dim),diff=[];
        for(const f of stage){
          if(!f.w)continue;
          for(let h=0;h<2;h++){
            const out=f.g<0?h:1;
            const g=f.g<0?-1:f.g+(h&&f.g>=3?4:0);
            const block=f.g<0?f.M:mm(mm(f.F,fit.maps[g]),f.E);
            for(let u=0;u<9;u++)for(let v=0;v<9;v++)A[9*out+u][9*h+v]=ia(A[9*out+u][9*h+v],im(iv(f.w),block[u][v]));
            if(g<0)continue;
            for(let i=0;i<4;i++)for(let j=0;j<4;j++){
              const id=g*16+4*i+j,col=zv(dim),row=zv(dim);
              for(let u=0;u<9;u++){col[9*out+u]=im(iv(f.w),f.F[u][i]);row[9*h+u]=f.E[j][u];}
              diff.push({id,col,row});
              for(let u=9*out;u<9*out+9;u++)for(let v=9*h;v<9*h+9;v++)B[u][v]=ua(B[u][v],um(rad(id),um(abs(col[u]),abs(row[v]))));
            }
          }
        }
        M.push(A);D.push(B);ds.push(diff);
      }
      let r=zv(dim),dr=L.vec(dim);
      const rd=[];
      for(let j=0;j<3;j++){
        const row=[...S.read[j],...S.read[j]];
        r=va(r,vs(row,ia(fit.read[j][0],neg(fit.read[j][2]))));
        rd.push({id:176+3*j,row},{id:176+3*j+2,row:vs(row,iv(-1))});
        for(let i=0;i<dim;i++)dr[i]=ua(dr[i],um(2*radii[176+3*j],abs(row[i])));
      }
      const fwd=[[...vs(S.prep,iv(S.sign)),...zv(9)]],back=Array(5);
      for(let i=0;i<4;i++)fwd.push(mv(M[i],fwd[i]));
      back[4]=r;
      for(let i=3;i>=0;i--)back[i]=mv(L.trans(M[i]),back[i+1]);
      center=ia(center,dot(r,fwd[4]));
      for(let i=0;i<4;i++)for(const d of ds[i])grad[d.id]=ia(grad[d.id],im(dot(back[i+1],d.col),dot(d.row,fwd[i])));
      for(const d of rd)grad[d.id]=ia(grad[d.id],dot(d.row,fwd[4]));
      function addPair(a,b,c){
        if(a===b)throw Error("repeated coordinate within setting");
        const key=Math.min(a,b)*n+Math.max(a,b);
        coefficients.set(key,ia(coefficients.get(key)||z,c));
        local2=ua(local2,um(um(rad(a),rad(b)),abs(c)));terms++;
      }
      for(let i=0;i<4;i++)for(const a of ds[i]){
        const left=dot(a.row,fwd[i]);
        let mid=vs(a.col,left);
        for(let j=i+1;j<4;j++){
          for(const b of ds[j])addPair(a.id,b.id,im(dot(back[j+1],b.col),dot(b.row,mid)));
          mid=mv(M[j],mid);
        }
        for(const b of rd)addPair(a.id,b.id,dot(b.row,mid));
      }
      // P,Q,H bound exactly degree one, exactly degree two, and all degrees >=3.
      let P=L.vec(dim),Q=L.vec(dim),H=L.vec(dim);
      for(let i=0;i<4;i++){
        const A=M[i].map(r=>r.map(abs)),B=D[i];
        const h=plus(uv(A,H),uv(B,plus(Q,H)));
        const q=plus(uv(A,Q),uv(B,P));
        P=plus(uv(A,P),uv(B,fwd[i].map(abs)));Q=q;H=h;
      }
      tail=ua(tail,ua(udot(r.map(abs),H),udot(dr,plus(Q,H))));
    }
    let first=0,second=0;const linearGroups=L.vec(12),quadraticGroups=L.mat(12,12);
    for(let i=0;i<n;i++){const x=um(rad(i),abs(grad[i]));first=ua(first,x);linearGroups[group(i)]=ua(linearGroups[group(i)],x);}
    for(const [key,c] of coefficients){const a=Math.floor(key/n),b=key%n,x=um(um(rad(a),rad(b)),abs(c));second=ua(second,x);quadraticGroups[group(a)][group(b)]=ua(quadraticGroups[group(a)][group(b)],x);}
    const centerRound=up(Math.max(Math.abs(prediction-center[0]),Math.abs(prediction-center[1])));
    if(!(prediction>=center[0]-1e-10&&prediction<=center[1]+1e-10&&second<=local2+1e-12))throw Error("coefficient audit");
    const radius=ua(ua(ua(first,second),tail),centerRound);
    return {gradient_intervals:grad,center_interval:center,center_rounding:centerRound,first_order:first,quadratic:second,uncancelled_quadratic:local2,degree_ge_3:tail,radius,linear_groups:linearGroups,quadratic_groups:quadraticGroups,quadratic_pairs:coefficients.size,setting_pair_terms:terms,rounded_operations:rounded-start};
  }
  return {certify};
}
