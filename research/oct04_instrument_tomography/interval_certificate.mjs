export function intervalCertifier(L){
 const dv=new DataView(new ArrayBuffer(8));let rounded=0;
 function up(x){if(!Number.isFinite(x))throw Error("nonfinite bound");rounded++;if(x===0)return Number.MIN_VALUE;dv.setFloat64(0,x,false);const b=dv.getBigUint64(0,false);dv.setBigUint64(0,x>0?b+1n:b-1n,false);return dv.getFloat64(0,false)}
 const dn=x=>-up(-x),z0=[0,0],iv=x=>[x,x],iz=x=>x[0]===0&&x[1]===0;
 function ia(x,y){if(iz(x))return y;if(iz(y))return x;return [dn(x[0]+y[0]),up(x[1]+y[1])]}
 const neg=x=>[-x[1],-x[0]],is=(x,y)=>ia(x,neg(y));
 function im(x,y){if(iz(x)||iz(y))return z0;const p=[x[0]*y[0],x[0]*y[1],x[1]*y[0],x[1]*y[1]];return [dn(Math.min(...p)),up(Math.max(...p))]}
 function div(x,y){L.ck(y[0]>0,"positive interval divisor");return im(x,[dn(1/y[1]),up(1/y[0])])}
 const ratio=(n,d)=>div(iv(n),iv(d)),abs=x=>Math.max(Math.abs(x[0]),Math.abs(x[1]));
 const zv=n=>Array.from({length:n},()=>z0),add=(x,y)=>x.map((v,i)=>ia(v,y[i])),sc=(x,c)=>x.map(v=>im(v,c)),dot=(x,y)=>x.reduce((z,v,i)=>ia(z,im(v,y[i])),z0),mv=(M,x)=>M.map(r=>dot(r,x)),mm=(A,B)=>{const t=L.trans(B);return A.map(r=>t.map(c=>dot(r,c)))},ma=(A,B)=>A.map((r,i)=>add(r,B[i])),ms=(A,c)=>A.map(r=>sc(r,c));
 const geo=L.geometry({v:iv,plus:ia,mul:im,div,neg});
 const ua=(x,y)=>x===0?y:y===0?x:up(x+y),um=(x,y)=>x===0||y===0?0:up(x*y),udot=(x,y)=>x.reduce((s,v,i)=>ua(s,um(v,y[i])),0),uv=(A,x)=>A.map(r=>udot(r,x)),uadd=(a,b)=>a.map((v,i)=>ua(v,b[i]));
 function certify(R,cal,center){
   const before=rounded,fit=L.fitRat(L.ratios(cal.data,cal.read),ratio),grad=Array.from({length:L.K*16+9},()=>z0);let centerI=z0,remainder=0;
   for(let k=0;k<64;k++){
     const S=geo.settings(R.params,k),maps=[],bounds=[],derivatives=[];
     for(const stage of S.stages){
       let M=Array.from({length:9},()=>zv(9)),D=L.mat(9,9),ds=[];
       for(const f of stage){
         if(!f.w)continue;
         if(f.g<0){M=ma(M,ms(f.M,iv(f.w)));continue}
         M=ma(M,ms(mm(mm(f.F,fit.maps[f.g]),f.E),iv(f.w)));
         for(let i=0;i<4;i++)for(let j=0;j<4;j++){
           const col=f.F.map(r=>im(iv(f.w),r[i])),row=f.E[j],e=L.er[i][j],id=f.g*16+4*i+j;
           ds.push({col,row,id});
           for(let u=0;u<9;u++)for(let v=0;v<9;v++)D[u][v]=ua(D[u][v],um(e,um(abs(col[u]),abs(row[v]))));
         }
       }
       maps.push(M);bounds.push(D);derivatives.push(ds);
     }
     let r=zv(9),dr=L.vec(9);
     for(let j=0;j<3;j++){
       r=add(r,sc(S.read[j],is(fit.read[j][0],fit.read[j][2])));
       for(let i=0;i<9;i++)dr[i]=ua(dr[i],um(2*L.rr,abs(S.read[j][i])));
     }
     const forward=[sc(S.prep,iv(S.sign))];for(let i=0;i<4;i++)forward.push(mv(maps[i],forward[i]));
     centerI=ia(centerI,dot(r,forward[4]));
     let back=r;
     for(let i=3;i>=0;i--){for(const d of derivatives[i])grad[d.id]=ia(grad[d.id],im(dot(back,d.col),dot(d.row,forward[i])));back=mv(L.trans(maps[i]),back)}
     for(let j=0;j<3;j++){const v=dot(S.read[j],forward[4]);grad[L.K*16+3*j]=ia(grad[L.K*16+3*j],v);grad[L.K*16+3*j+2]=is(grad[L.K*16+3*j+2],v)}
     let P=L.vec(9),Q=L.vec(9);
     for(let i=0;i<4;i++){
       const A=maps[i].map(row=>row.map(abs)),D=bounds[i];
       const nextQ=uadd(uv(A,Q),uv(D,uadd(P,Q)));
       P=uadd(uv(A,P),uv(D,forward[i].map(abs)));Q=nextQ;
     }
     remainder=ua(remainder,ua(udot(r.map(abs),Q),udot(dr,uadd(P,Q))));
   }
   let first=0;for(let i=0;i<grad.length;i++){const e=i<L.K*16?L.er[(i%16)>>2][i%4]:L.rr;first=ua(first,um(abs(grad[i]),e))}
   L.ck(center>=centerI[0]-1e-12&&center<=centerI[1]+1e-12,"interval center parity");
   const centerError=up(Math.max(Math.abs(center-centerI[0]),Math.abs(center-centerI[1])));
   const rad=ua(ua(first,remainder),centerError);
   return {center_interval:centerI,first_order:first,higher_order:remainder,center_rounding:centerError,radius:rad,gradient_entries:grad.length,rounded_operations:rounded-before};
 }
 return {certify};
}
