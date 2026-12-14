"use strict";
// TGB-MT18: polynomial clean canonical elliptic translation.
// Field kernels are a direct JS port of the pinned TGB04 ripple/reducer
// contract; no truth table or point enumeration enters compilation.
const ok=(x,m)=>{if(!x)throw Error(m)};
const range=n=>Array.from({length:n},(_,i)=>i),sum=a=>a.reduce((x,y)=>x+y,0);
const mod=(a,p)=>(a%p+p)%p,bit=(a,i)=>Number((BigInt(a)>>BigInt(i))&1n);
const bits=a=>BigInt(a).toString(2).length;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const rev=a=>a.slice().reverse();
const R=(a,b,c)=>[[a,b],[a,c],[b,c,a]];
function ripple(a,b,c,o=null){
 ok(a.length===b.length&&a.length>0,"ripple shape");
 const g=[];
 for(let i=0;i<a.length;i++){const k=i?a[i-1]:c;g.push(...R(a[i],b[i],k))}
 if(o!==null)g.push([a.at(-1),o]);
 for(let i=a.length-1;i>=0;i--){const k=i?a[i-1]:c;g.push([b[i],k,a[i]],[a[i],k],[k,b[i]])}
 return g;
}
function controlled(g,c,s){
 return g.flatMap(a=>a.length<3?[[c,...a]]:[[c,a[0],s],[s,a[1],a[2]],[c,a[0],s]]);
}
const kernels=new Map();
function kernel(op,p,k=0n){
 p=BigInt(p);k=mod(BigInt(k),p);const id=[op,p,k].join(":");if(kernels.has(id))return kernels.get(id);
 const n=bits(p),two=["add","sub","mul"].includes(op);let N=0;const alloc=m=>range(m).map(i=>N+i).map((i,j)=>{if(j===m-1)N+=m;return i});
 const a=alloc(n),b=two?alloc(n):null,t=alloc(n),start=N,g=[];
 const copy=(a,b)=>{ok(a.length===b.length,"copy shape");for(let i=0;i<a.length;i++)g.push([a[i],b[i]])};
 const load=(a,v)=>{for(let i=0;i<a.length;i++)if(bit(v,i))g.push([a[i]])};
 let kind=op;
 if(op==="scale")kind=k===0n?"zero":k===1n?"copy":k===p-1n?"neg":"scale";
 if(op==="offset"&&k===0n)kind="copy";
 if(kind==="zero"||kind==="copy"){
  if(kind==="copy")copy(a,t);
 }else{
  const w=kind==="mul"||kind==="square"?2*n:kind==="scale"?Math.max(n,bits((p-1n)*k)):n+1;
  const v=alloc(w),K=alloc(w),Q=alloc(w-n+1),carry=alloc(1)[0],cs=alloc(1)[0];
  let B=b;
  if(kind==="square"){B=alloc(n);copy(a,B)}
  if(["mul","square","scale"].includes(kind)){
   const pad=K.slice(0,w-n),shifts=kind==="scale"?bits(k):n;
   for(let j=0;j<shifts;j++){
    if(kind==="scale"&&!bit(k,j))continue;
    const r=ripple(pad.slice(0,j).concat(a,pad.slice(j)),v,carry);
    g.push(...(kind==="scale"?r:controlled(r,B[j],cs)));
   }
  }else if(kind==="add"){copy(b,v.slice(0,n));g.push(...ripple(a.concat(K[0]),v,carry))}
  else if(kind==="sub"){copy(a,v.slice(0,n));load(K,p);g.push(...ripple(K,v,carry));load(K,p);g.push(...rev(ripple(b.concat(K[0]),v,carry)))}
  else if(kind==="neg"){load(v,p);g.push(...rev(ripple(a.concat(K[0]),v,carry)))}
  else if(kind==="offset"){copy(a,v.slice(0,n));load(K,k);g.push(...ripple(K,v,carry));load(K,k)}
  else throw Error(kind);
  for(let j=w-n;j>=0;j--){
   const c=mod(-(p<<BigInt(j)),1n<<BigInt(w));load(K,c);
   g.push(...ripple(K,v,carry,Q[j]),...rev(ripple(K,v,carry)),...controlled(ripple(K,v,carry),Q[j],cs));load(K,c);
  }
  const work=g.slice();copy(v.slice(0,n),t);for(let j=work.length-1;j>=0;j--)g.push(work[j]);
 }
 ok(g.every(x=>new Set(x).size===x.length&&x.length<=3&&x.every(i=>i>=0&&i<N)),"native kernel");
 const counts=[0,0,0];for(const x of g)counts[x.length-1]++;
 const z={g,counts,n,scratch:N-start,inputs:two?2:1,N};kernels.set(id,z);return z;
}

// Exact structural resource count for the identical native kernel.
// Avoid expanding quadratic gate lists in resource-only mode.
const countCache=new Map();
function pc(v){let k=0;for(v=BigInt(v);v;v&=v-1n)k++;return k}
function countKernel(op,p,k=0n){
 p=BigInt(p);k=mod(BigInt(k),p);
 const id=[op,p,k].join(":");if(countCache.has(id))return countCache.get(id);
 const n=bits(p),two=["add","sub","mul"].includes(op);let kind=op;
 if(op==="scale")kind=k===0n?"zero":k===1n?"copy":k===p-1n?"neg":"scale";
 if(op==="offset"&&k===0n)kind="copy";
 let counts=[0,0,0],scratch=0;
 if(kind==="zero"||kind==="copy"){if(kind==="copy")counts[1]=n}
 else{
  const w=kind==="mul"||kind==="square"?2*n:kind==="scale"?Math.max(n,bits((p-1n)*k)):n+1;
  scratch=2*w+(w-n+1)+2+(kind==="square"?n:0);
  let x=0,y=0,z=0;
  if(kind==="mul"||kind==="square"){if(kind==="square")y+=n;z+=10*w*n}
  else if(kind==="scale"){y+=4*w*pc(k);z+=2*w*pc(k)}
  else if(kind==="add"){y+=n+4*w;z+=2*w}
  else if(kind==="sub"){x+=2*pc(p);y+=n+8*w;z+=4*w}
  else if(kind==="neg"){x+=pc(p);y+=4*w;z+=2*w}
  else if(kind==="offset"){x+=2*pc(k);y+=n+4*w;z+=2*w}
  else throw Error(kind);
  for(let j=w-n;j>=0;j--){
   x+=2*pc(mod(-(p<<BigInt(j)),1n<<BigInt(w)));y+=8*w+1;z+=14*w;
  }
  counts=[2*x,2*y+n,2*z];
 }
 const out={n,inputs:two?2:1,counts,scratch,N:(two?3:2)*n+scratch,ticks:sum(counts)};
 countCache.set(id,out);return out;
}
function verifyCountKernel(){
 let checks=0;
 for(const p of [3n,5n,7n,11n,19n,31n,61n,127n,251n]){
  for(const op of ["add","sub","mul","square","neg","copy","scale","offset"]){
   for(const k of (["scale","offset"].includes(op)?[0n,1n,2n,3n,p-1n,p/2n]:[0n])){
    const a=kernel(op,p,k),b=countKernel(op,p,k);
    ok(equal(a.counts,b.counts)&&a.scratch===b.scratch&&a.N===b.N&&a.g.length===b.ticks,"structural count "+[op,p,k]);checks++;
   }
  }
 }return checks;
}

class Circuit{
 constructor(N){this.N=N;this.ones=(1n<<BigInt(N))-1n;this.val=[];this.live=new Set();this.peak=0;this.count=[0,0,0,0];this.volume=0n;this.calls={};this.allocations=0;this.releases=0}
 allocate(n,label=""){
  const a=[];for(let i=0;i<this.val.length&&a.length<n;i++)if(!this.live.has(i))a.push(i);
  while(a.length<n){a.push(this.val.length);this.val.push(0n)}
  for(const i of a){ok(this.val[i]===0n&&!this.live.has(i),"allocate dirty "+label);this.live.add(i)}
  this.allocations+=n;this.peak=Math.max(this.peak,this.live.size);return a;
 }
 free(a){for(const i of a){ok(this.live.has(i)&&this.val[i]===0n,"release dirty "+i);this.live.delete(i)}this.releases+=a.length}
 write(a,vs){ok(vs.length===this.N,"input columns");for(let j=0;j<a.length;j++){let v=0n;for(let i=0;i<vs.length;i++)if(bit(vs[i],j))v|=1n<<BigInt(i);this.val[a[j]]=v}}
 read(a){return range(this.N).map(i=>sum(a.map((w,j)=>Number((this.val[w]>>BigInt(i))&1n)*2**j)))}
 gate(...a){
  ok(a.length<=3&&a.length>=1&&new Set(a).size===a.length&&a.every(i=>this.live.has(i)),"live gate");
  this.count[a.length-1]++;this.volume+=BigInt(this.live.size);
  if(this.N){let v=this.ones;for(let j=0;j<a.length-1;j++)v&=this.val[a[j]];this.val[a.at(-1)]^=v}
 }
 phase(a){ok(this.live.has(a),"phase live");this.count[3]++;this.volume+=BigInt(this.live.size);this.ph=(this.ph??0n)^this.val[a]}
 copy(a,b){ok(a.length===b.length,"copy widths");for(let j=0;j<a.length;j++)this.gate(a[j],b[j])}
 load(a,v){for(let j=0;j<a.length;j++)if(bit(v,j))this.gate(a[j])}
 swap(a,b){ok(a.length===b.length,"swap");for(let j=0;j<a.length;j++){this.gate(a[j],b[j]);this.gate(b[j],a[j]);this.gate(a[j],b[j])}}
 oracle(op,p,inputs,target,k=0n){
  const K=this.N?kernel(op,p,k):countKernel(op,p,k);ok(inputs.length===K.inputs&&inputs.every(a=>a.length===K.n)&&target.length===K.n,"oracle attach");
  const s=this.allocate(K.scratch,"field work"),m=inputs.flat().concat(target,s);
  ok(new Set(m).size===m.length&&m.length===K.N&&m.every(i=>this.live.has(i)),"oracle disjoint");
  for(let i=0;i<3;i++)this.count[i]+=K.counts[i];this.volume+=BigInt(sum(K.counts))*BigInt(this.live.size);this.calls[op]=(this.calls[op]??0)+1;
  if(this.N){const v=this.val,ones=this.ones;for(const a of K.g){const i=m[a.at(-1)];v[i]^=a.length===1?ones:a.length===2?v[m[a[0]]]:v[m[a[0]]]&v[m[a[1]]]}}
  this.free(s);
 }
 eq(a,v,t){
  const neg=a.filter((_,i)=>!bit(v,i));for(const i of neg)this.gate(i);
  if(a.length<=2)this.gate(...a,t);else{
   const s=this.allocate(a.length-2,"equality scratch");this.gate(a[0],a[1],s[0]);
   for(let j=1;j<s.length;j++)this.gate(s[j-1],a[j+1],s[j]);
   this.gate(s.at(-1),a.at(-1),t);
   for(let j=s.length-1;j>=1;j--)this.gate(s[j-1],a[j+1],s[j]);this.gate(a[0],a[1],s[0]);this.free(s);
  }for(const i of neg)this.gate(i)
 }
 result(){ok([...this.count,sum(this.count),this.allocations,this.releases].every(Number.isSafeInteger),"resource integer overflow");return {peak:this.peak,ticks:sum(this.count),volume:this.volume<=BigInt(Number.MAX_SAFE_INTEGER)?Number(this.volume):this.volume.toString(),counts:Object.fromEntries(["X","CX","CCX","Z"].map((x,i)=>[x,this.count[i]])),field_calls:{...this.calls},allocations:this.allocations,releases:this.releases,live:this.live.size}}
}
function field(c,p,op,a,b,t){
 if(op==="mul"&&equal(a,b))c.oracle("square",p,[a],t);
 else c.oracle(op,p,[a,b],t);
}

// Resource-only clean bridge: identical recursion tree, evaluated by
// composing count and relative-live-volume summaries rather than emitting
// exponentially many repeated calls to the same subinterval.
function resourceBridge(c,p,seq){
 const n=bits(p),memo=new Map();
 function rec(l,r){
  const id=l+":"+r;if(memo.has(id))return memo.get(id);
  let o;
  if(r-l===1){
   const op=seq[l],K=countKernel(op,p);
   o={counts:K.counts.slice(),ticks:K.ticks,extra:K.scratch*K.ticks,peak:K.scratch,alloc:K.scratch,calls:{[op]:1}};
  }else{
   const m=(l+r)>>1,A=rec(l,m),B=rec(m,r),counts=A.counts.map((x,i)=>2*x+B.counts[i]),ticks=sum(counts),calls={};
   for(const k of new Set(Object.keys(A.calls).concat(Object.keys(B.calls))))calls[k]=2*(A.calls[k]??0)+(B.calls[k]??0);
   o={counts,ticks,extra:2*A.extra+B.extra+n*ticks,peak:n+Math.max(A.peak,B.peak),alloc:n+2*A.alloc+B.alloc,calls};
  }
  ok([o.ticks,o.extra,o.alloc,...o.counts].every(Number.isSafeInteger),"bridge resource overflow");
  memo.set(id,o);return o;
 }
 const z=rec(0,seq.length);
 for(let i=0;i<3;i++)c.count[i]+=z.counts[i];
 c.volume+=BigInt(z.ticks)*BigInt(c.live.size)+BigInt(z.extra);c.peak=Math.max(c.peak,c.live.size+z.peak);
 c.allocations+=z.alloc;c.releases+=z.alloc;
 for(const [k,v] of Object.entries(z.calls))c.calls[k]=(c.calls[k]??0)+v;
}
function verifyResourceBridge(){
 let checks=0;
 for(const p of [7n,11n,31n,127n,65535n])for(const e of [2n,3n,p-2n,(p+1n)/4n]){
  const n=bits(p),a=new Circuit(0),b=new Circuit(0);b.slowBridge=true;
  const aa=a.allocate(n),ao=a.allocate(n),ba=b.allocate(n),bo=b.allocate(n);
  power(a,p,aa,e,ao,"bridge");power(b,p,ba,e,bo,"bridge");
  const x=a.result(),y=b.result();
  const {field_calls:cx,...rx}=x,{field_calls:cy,...ry}=y;
  ok(equal(rx,ry)&&Object.keys({...cx,...cy}).every(k=>(cx[k]??0)===(cy[k]??0)),"bridge resource equivalence");checks++;
 }return checks;
}

function power(c,p,base,e,out,mode){
 const n=bits(p);e=BigInt(e);if(!e){c.load(out,1n);return}
 const seq=[];for(const b of e.toString(2).slice(1)){seq.push("square");if(b==="1")seq.push("mul")}
 if(!seq.length){c.copy(base,out);return}
 if(mode==="bridge"&&!c.N&&!c.slowBridge){resourceBridge(c,p,seq);return}
 const step=(j,from,to)=>seq[j]==="square"?c.oracle("square",p,[from],to):field(c,p,"mul",from,base,to);
 if(mode==="history"){
  const z=[base];for(let j=0;j<seq.length;j++){const t=c.allocate(n,"power history");step(j,z.at(-1),t);z.push(t)}
  c.copy(z.at(-1),out);for(let j=seq.length-1;j>=0;j--){step(j,z[j],z[j+1]);c.free(z[j+1])}
 }else{
  ok(mode==="bridge","power mode");
  const rec=(l,r,a,b)=>{if(r-l===1){step(l,a,b);return}const m=(l+r)>>1,t=c.allocate(n,"power bridge");rec(l,m,a,t);rec(m,r,t,b);rec(l,m,a,t);c.free(t)};
  rec(0,seq.length,base,out)
 }
}
// RCB updates from the pinned CFS-style source, including exact prescribed cleanup.
// Each update is individually invertible; point output is fresh or erased by inverse.
function rcbSchedule(a,b,p){
 const g=[],B=mod(3n*b,p);
 const e=(kind,t,args,k=1n,sign=1,output=false)=>g.push({kind,t,args,k,sign,output});
 const m=(t,x,y,output=false)=>e("xor_mul",t,[x,y],1n,1,output);
 const A=(t,x,s=1)=>e("add",t,[x],1n,s);
 const S=(t,x,k,s=1)=>e("scale_add",t,[x],k,s);
 const XS=(t,x,k)=>e("xor_scale",t,[x],k);
 const MA=(t,x,y,s=1)=>e("mul_add",t,[x,y],1n,s,true);
 const sp=(t,x,y,z,w)=>{A(x,y);A(z,w);m(t,x,z);A(z,w,-1);A(x,y,-1)};
 m("t0","X1","X2");m("t7","Y1","Y2");m("t1","Z1","Z2");
 sp("t2","X1","Y1","X2","Y2");A("t2","t0",-1);A("t2","t7",-1);
 sp("t3","X1","Z1","X2","Z2");A("t3","t0",-1);A("t3","t1",-1);
 sp("t4","Y1","Z1","Y2","Z2");A("t4","t7",-1);A("t4","t1",-1);
 XS("t6","t3",a);S("t6","t1",B);e("xor_sub","t5",["t7","t6"]);A("t6","t7");
 m("Y3","t5","t6",true);m("X3","t5","t2",true);A("t5","t6");S("t5","t7",2n,-1);
 m("t7","Y1","Y2");XS("t7","t3",B);XS("t5","t0",3n);
 S("t5","t1",a);S("t0","t1",a,-1);S("t7","t0",a);
 MA("Y3","t5","t7");MA("X3","t4","t7",-1);m("Z3","t4","t6",true);MA("Z3","t2","t5");
 const inverse=u=>({...u,sign:u.kind.startsWith("xor_")?u.sign:-u.sign});
 return g.concat(rev(g.filter(x=>!x.output)).map(inverse));
}
function iadd(c,p,source,target,sub=false){
 const t=c.allocate(bits(p),"inplace result");
 c.oracle(sub?"sub":"add",p,sub?[target,source]:[source,target],t);
 c.swap(t,target);
 c.oracle(sub?"add":"sub",p,sub?[source,target]:[target,source],t);
 c.free(t);
}
function sadd(c,p,source,target,k,sub){
 k=mod(k,p);if(k===0n)return;
 if(k===1n||k===p-1n){iadd(c,p,source,target,k===p-1n?!sub:sub);return}
 const t=c.allocate(bits(p),"scale-add product");c.oracle("scale",p,[source],t,k);iadd(c,p,t,target,sub);c.oracle("scale",p,[source],t,k);c.free(t)
}
function madd(c,p,a,b,target,sub){
 const t=c.allocate(bits(p),"multiply-add product");field(c,p,"mul",a,b,t);iadd(c,p,t,target,sub);field(c,p,"mul",a,b,t);c.free(t)
}
function rcb(c,curve,P,Q,T,inverse=false){
 const {p,a,b}=curve,n=bits(p),tmp=range(8).map(()=>c.allocate(n,"RCB temporary"));
 const env=Object.fromEntries(["X1","Y1","Z1","X2","Y2","Z2","X3","Y3","Z3",...range(8).map(i=>"t"+i)].map((x,i)=>[x,P.concat(Q,T,tmp)[i]]));
 let g=rcbSchedule(a,b,p);
 if(inverse)g=rev(g).map(u=>({...u,sign:u.kind.startsWith("xor_")?u.sign:-u.sign}));
 for(const u of g){const [x,y]=u.args.map(k=>env[k]),t=env[u.t],sub=u.sign<0;
  if(u.kind==="xor_mul")field(c,p,"mul",x,y,t);
  else if(u.kind==="xor_scale")c.oracle("scale",p,[x],t,u.k);
  else if(u.kind==="xor_sub")c.oracle("sub",p,[x,y],t);
  else if(u.kind==="add")iadd(c,p,x,t,sub);
  else if(u.kind==="scale_add")sadd(c,p,x,t,u.k,sub);
  else if(u.kind==="mul_add")madd(c,p,x,y,t,sub);
  else throw Error(u.kind);
 }for(const t of rev(tmp))c.free(t)
}
function select(c,curve,Q,ctrl,regs){
 const x=Q===null?[0n,1n,0n]:[BigInt(Q[0]),BigInt(Q[1]),1n],o=[0n,1n,0n];
 for(let i=0;i<3;i++){c.load(regs[i],o[i]);for(let j=0;j<regs[i].length;j++)if(bit(o[i]^x[i],j))c.gate(ctrl,regs[i][j])}
}
// Compute compressed point e=(x, chi(y)==-1), sentinel x=p, sign=0.
// Decode XOR into arbitrary projective triple target. All operations clean.
// On a valid finite point, sqrt(rhs)=rhs^((p+1)/4) has positive Legendre
// sign, so choosing its negative requires only the encoded sign bit.
function decode(c,curve,E,T,kind,mode){
 const {p,a,b}=curve,n=bits(p),X=E.slice(0,n),flag=c.allocate(1,"infinity")[0];
 if(kind==="affine"){
  const Y=E.slice(n);c.eq(X.concat(Y),0n,flag);c.copy(X,T[0]);c.copy(Y,T[1]);c.gate(flag,T[1][0]);
  c.gate(T[2][0]);c.gate(flag,T[2][0]);c.eq(X.concat(Y),0n,flag);c.free([flag]);return
 }
 const sign=E[n];c.eq(X,p,flag);
 const xf=c.allocate(n,"canonical x field");c.copy(X,xf);for(let i=0;i<n;i++)if(bit(p,i))c.gate(flag,xf[i]);
 const sq=c.allocate(n),cub=c.allocate(n),ax=c.allocate(n),u=c.allocate(n),rhs=c.allocate(n),root=c.allocate(n),neg=c.allocate(n);
 c.oracle("square",p,[xf],sq);field(c,p,"mul",sq,xf,cub);c.oracle("scale",p,[xf],ax,a);
 field(c,p,"add",cub,ax,u);c.oracle("offset",p,[u],rhs,b);
 power(c,p,rhs,(p+1n)/4n,root,mode);c.oracle("neg",p,[root],neg);
 c.copy(xf,T[0]);c.gate(T[2][0]);c.gate(flag,T[2][0]);c.gate(flag,T[1][0]);
 // Select signed root, suppress it at infinity. Extra flags remain clean.
 const t=c.allocate(1,"sign and finite")[0];
 c.gate(flag);c.gate(flag,sign,t);
 for(let i=0;i<n;i++){c.gate(flag,root[i],T[1][i]);c.gate(t,root[i],T[1][i]);c.gate(t,neg[i],T[1][i])}
 c.gate(flag,sign,t);c.gate(flag);c.free([t]);
 c.oracle("neg",p,[root],neg);c.free(neg);power(c,p,rhs,(p+1n)/4n,root,mode);c.free(root);
 c.oracle("offset",p,[u],rhs,b);c.free(rhs);field(c,p,"add",cub,ax,u);c.free(u);
 c.oracle("scale",p,[xf],ax,a);c.free(ax);field(c,p,"mul",sq,xf,cub);c.free(cub);c.oracle("square",p,[xf],sq);c.free(sq);
 for(let i=0;i<n;i++)if(bit(p,i))c.gate(flag,xf[i]);c.copy(X,xf);c.free(xf);c.eq(X,p,flag);c.free([flag]);
}
function encode(c,curve,T,E,kind,mode){
 const {p}=curve,n=bits(p),[X,Y,Z]=T,zi=c.allocate(n,"inverse Z"),x=c.allocate(n,"affine x");
 power(c,p,Z,p-2n,zi,mode);field(c,p,"mul",X,zi,x);c.copy(x,E.slice(0,n));field(c,p,"mul",X,zi,x);c.free(x);
 if(kind==="affine"){const y=c.allocate(n,"affine y");field(c,p,"mul",Y,zi,y);c.copy(y,E.slice(n));field(c,p,"mul",Y,zi,y);c.free(y)}
 power(c,p,Z,p-2n,zi,mode);c.free(zi);
 if(kind==="compressed"){
  const f=c.allocate(1,"infinity")[0];c.eq(Z,0n,f);for(let j=0;j<n;j++)if(bit(p,j))c.gate(f,E[j]);c.eq(Z,0n,f);c.free([f]);
  const yz=c.allocate(n,"projective character input"),chi=c.allocate(n,"Euler character");
  field(c,p,"mul",Y,Z,yz);power(c,p,yz,(p-1n)/2n,chi,mode);c.gate(chi.at(-1),E[n]);power(c,p,yz,(p-1n)/2n,chi,mode);c.free(chi);field(c,p,"mul",Y,Z,yz);c.free(yz)
 }
}
function translateXor(c,curve,Q,ctrl,E,F,kind,mode){
 const n=bits(curve.p),P=range(3).map(()=>c.allocate(n,"decoded source")),T=range(3).map(()=>c.allocate(n,"raw target")),S=range(3).map(()=>c.allocate(n,"selected public point"));
 decode(c,curve,E,P,kind,mode);select(c,curve,Q,ctrl,S);rcb(c,curve,P,S,T);encode(c,curve,T,F,kind,mode);
 rcb(c,curve,P,S,T,true);select(c,curve,Q,ctrl,S);for(const r of rev(S))c.free(r);for(const r of rev(T))c.free(r);
 decode(c,curve,E,P,kind,mode);for(const r of rev(P))c.free(r)
}
function minus(Q,p){return Q===null?null:[BigInt(Q[0]),mod(-BigInt(Q[1]),p)]}
function translate(c,curve,Q,ctrl,E,kind,mode){
 const T=c.allocate(E.length,"new canonical point");translateXor(c,curve,Q,ctrl,E,T,kind,mode);c.swap(E,T);translateXor(c,curve,minus(Q,curve.p),ctrl,E,T,kind,mode);c.free(T)
}
function pow(a,e,p){let r=1n;for(a=mod(BigInt(a),p),e=BigInt(e);e;e>>=1n){if(e&1n)r=r*a%p;a=a*a%p}return r}
function affineBig(c,P,Q){
 const {p,a}=c;if(P===null)return Q===null?null:Q.map(BigInt);if(Q===null)return P.map(BigInt);
 const [x,y]=P.map(BigInt),[u,v]=Q.map(BigInt);
 if(x===u&&mod(y+v,p)===0n)return null;
 const s=x===u?mod((3n*x*x+a)*pow(2n*y,p-2n,p),p):mod((v-y)*pow(u-x,p-2n,p),p),r=mod(s*s-x-u,p);
 return [r,mod(s*(x-r)-y,p)]
}
function affine(c,P,Q){const t=affineBig(c,P,Q);if(t===null)return null;const z=t.map(Number);ok(z.every(Number.isSafeInteger),"toy affine only");return z}
function scalar(c,P,n){let r=null;for(let i=0;i<n;i++)r=affine(c,r,P);return r}
function points(c){const p=Number(c.p),r=[null];for(let x=0;x<p;x++)for(let y=0;y<p;y++)if(mod(BigInt(y*y-x*x*x)-c.a*BigInt(x)-c.b,c.p)===0n)r.push([x,y]);return r}
function codeBig(c,P,kind){const n=BigInt(bits(c.p));
 if(kind==="affine")return P===null?0n:BigInt(P[0])+(BigInt(P[1])<<n);
 return P===null?c.p:BigInt(P[0])+((pow(P[1],(c.p-1n)/2n,c.p)===c.p-1n?1n:0n)<<n)
}
function code(c,P,kind){const v=Number(codeBig(c,P,kind));ok(Number.isSafeInteger(v),"toy code only");return v}
const curves=[{p:7n,a:1n,b:6n,q:11,P:[1,1]},{p:7n,a:0n,b:3n,q:13,P:[1,2]},{p:11n,a:2n,b:4n,q:17,P:[0,2]}];
function verifyField(){
 let checks=0;
 for(const p of [3n,7n,11n])for(const op of ["add","sub","mul","square","scale","offset","neg","copy"]){
  const n=bits(p),arity=["add","sub","mul"].includes(op)?2:1,k=3n%p,N=Number(p)**arity*3,c=new Circuit(N),a=c.allocate(n),b=arity===2?c.allocate(n):null,t=c.allocate(n),xs=[],ys=[],ts=[],expect=[];
  for(let x=0;x<Number(p);x++)for(let y=0;y<(b?Number(p):1);y++)for(let z of [0,1,2**n-1]){
   const v=op==="add"?x+y:op==="sub"?x-y:op==="mul"?x*y:op==="square"?x*x:op==="scale"?x*Number(k):op==="offset"?x+Number(k):op==="neg"?-x:x;
   xs.push(x);ys.push(y);ts.push(z);expect.push(z^Number(mod(BigInt(v),p)))
  }c.write(a,xs);if(b)c.write(b,ys);c.write(t,ts);c.oracle(op,p,b?[a,b]:[a],t,k);
  ok(equal(c.read(a),xs)&&(!b||equal(c.read(b),ys))&&equal(c.read(t),expect),"field fixture");checks+=N
 }return checks;
}
function translateTests(){
 let total=0,roundtrip=0,arbitrary=0;const rows=[];
 for(const curve of curves)for(const kind of ["affine","compressed"])for(const mode of ["history","bridge"]){
  const n=bits(curve.p),w=kind==="affine"?2*n:n+1,P=points(curve),Q=scalar(curve,curve.P,3);ok(P.length===curve.q,"full group");
  const xs=P.flatMap(x=>[x,x]),bs=P.flatMap(()=>[0,1]),start=xs.map(x=>code(curve,x,kind)),expected=xs.map((x,i)=>code(curve,affine(curve,x,bs[i]?Q:null),kind));
  const c=new Circuit(xs.length),E=c.allocate(w),b=c.allocate(1);c.write(E,start);c.write(b,bs);
  translate(c,curve,Q,b[0],E,kind,mode);ok(equal(c.read(E),expected)&&equal(c.read(b),bs),"controlled translation");total+=xs.length;const one=c.result();
  translate(c,curve,minus(Q,curve.p),b[0],E,kind,mode);ok(equal(c.read(E),start)&&equal(c.read(b),bs),"inverse translation");roundtrip+=xs.length;
  if(kind==="compressed"&&mode==="bridge"){
   const T=c.allocate(w),old=range(xs.length).map(i=>(i*7+3)%(2**w));c.write(T,old);translateXor(c,curve,Q,b[0],E,T,kind,mode);
   ok(equal(c.read(E),start)&&equal(c.read(T),old.map((v,i)=>v^expected[i]))&&equal(c.read(b),bs),"arbitrary XOR target");arbitrary+=xs.length;
  }
  rows.push({p:Number(curve.p),q:curve.q,kind,mode,point_width:w,checks:xs.length,one})
 }return {total,roundtrip,arbitrary,rows}
}
// Original phase contract: preserve both scalar inputs through all
// controlled translations, apply the Legendre sign, then undo the path.

// Guarded affine public translation. Complete on the promised canonical
// odd-order subgroup, including O, Q, -Q, and control=0.
// All generic-path arithmetic is total even on exceptional valid inputs.
function dagXor(c,p,nodes,inputs,keep,output,mode){
 const by=new Map(nodes.map((x,i)=>[x[0],i])),last=new Map(nodes.map(x=>[x[0],-1]));
 for(let i=0;i<nodes.length;i++)for(const a of nodes[i][2])if(last.has(a))last.set(a,i);
 const live=new Set(),plan=[];
 for(let i=0;i<nodes.length;i++){
  const k=nodes[i][0];plan.push([i,true]);live.add(k);
  for(let j=i;j>=0;j--){
   const [k,,args]=nodes[j];
   if(!live.has(k)||keep.includes(k)||last.get(k)>i)continue;
   if(args.every(a=>!by.has(a)||live.has(a))){plan.push([j,false]);live.delete(k)}
  }
 }
 ok(keep.every(x=>live.has(x)||!by.has(x)),"dag outputs retained");
 const env={...inputs};
 function step([j,compute]){
  const [k,op,args,v]=nodes[j];
  if(compute){ok(!env[k],"DAG double allocation");env[k]=c.allocate(bits(p),"DAG "+k)}
  const a=args.map(x=>env[x]);ok(a.every(Boolean),"DAG operands");
  if(op==="power")power(c,p,a[0],v,env[k],mode);
  else if(op==="mul")field(c,p,op,a[0],a[1],env[k]);
  else c.oracle(op,p,a,env[k],v??0n);
  if(!compute){c.free(env[k]);delete env[k]}
 }
 for(const s of plan)step(s);output(env);
 for(const [j,b] of rev(plan))step([j,!b]);
 ok(Object.keys(env).length===Object.keys(inputs).length,"DAG clean");
}
function andFlag(c,terms,t){
 const neg=terms.filter(x=>!x[1]).map(x=>x[0]),a=terms.map(x=>x[0]);
 for(const w of neg)c.gate(w);
 if(a.length<=2)c.gate(...a,t);
 else{
  const s=c.allocate(a.length-2,"and scratch");c.gate(a[0],a[1],s[0]);
  for(let j=1;j<s.length;j++)c.gate(s[j-1],a[j+1],s[j]);
  c.gate(s.at(-1),a.at(-1),t);
  for(let j=s.length-1;j>=1;j--)c.gate(s[j-1],a[j+1],s[j]);c.gate(a[0],a[1],s[0]);c.free(s)
 }for(const w of neg)c.gate(w)
}
function decodeXY(c,curve,E,X,Y,mode){
 const {p,a,b}=curve,n=bits(p),input=E.slice(0,n),inf=c.allocate(1)[0];
 c.eq(input,p,inf);const x=c.allocate(n,"safe x");c.copy(input,x);
 for(let i=0;i<n;i++)if(bit(p,i))c.gate(inf,x[i]);
 c.copy(x,X);
 const nodes=[
  ["sq","square",["x"]],["cub","mul",["sq","x"]],["ax","scale",["x"],a],
  ["u","add",["cub","ax"]],["rhs","offset",["u"],b],
  ["root","power",["rhs"],(p+1n)/4n],["neg","neg",["root"]]
 ];
 dagXor(c,p,nodes,{x},["root","neg"],env=>{
  const t=c.allocate(1)[0];andFlag(c,[[inf,0],[E[n],1]],t);
  c.gate(inf);
  for(let j=0;j<n;j++){c.gate(inf,env.root[j],Y[j]);c.gate(t,env.root[j],Y[j]);c.gate(t,env.neg[j],Y[j])}
  c.gate(inf);andFlag(c,[[inf,0],[E[n],1]],t);c.free([t])
 },mode);
 for(let i=0;i<n;i++)if(bit(p,i))c.gate(inf,x[i]);c.copy(input,x);c.free(x);c.eq(input,p,inf);c.free([inf])
}
function affineXor(c,curve,Q,b,E,T,kind,mode){
 const {p}=curve,n=bits(p);if(Q===null){c.copy(E,T);return}
 const inf=c.allocate(1)[0],sx=c.allocate(1)[0],same=c.allocate(1)[0];
 const einf=kind==="compressed"?E.slice(0,n):E;
 const vinf=kind==="compressed"?p:0n;
 c.eq(einf,vinf,inf);c.eq(E.slice(0,n),BigInt(Q[0]),sx);c.eq(E,codeBig(curve,Q,kind),same);
 const selectors=[
  [[[b,0]],null],
  [[[b,1],[inf,1]],Q],
  [[[b,1],[same,1]],affineBig(curve,Q,Q)],
  [[[b,1],[inf,0],[sx,1],[same,0]],null]
 ];
 // b=0: XOR input code. The other cases XOR public constants.
 c.gate(b);for(let i=0;i<E.length;i++)c.gate(b,E[i],T[i]);c.gate(b);
 for(const [terms,P] of selectors.slice(1)){
  const t=c.allocate(1)[0];andFlag(c,terms,t);const v=codeBig(curve,P,kind);
  for(let i=0;i<E.length;i++)if(bit(v,i))c.gate(t,T[i]);andFlag(c,terms,t);c.free([t])
 }
 // generic affine formula, suppressed on all exceptional branches.
 const generic=c.allocate(1)[0],terms=[[b,1],[inf,0],[sx,0]];andFlag(c,terms,generic);
 const X=kind==="compressed"?c.allocate(n,"decoded x"):E.slice(0,n),
       Y=kind==="compressed"?c.allocate(n,"decoded y"):E.slice(n);
 if(kind==="compressed")decodeXY(c,curve,E,X,Y,mode);
 const nodes=[
  ["dx","offset",["X"],-BigInt(Q[0])],["dy","offset",["Y"],-BigInt(Q[1])],
  ["zi","power",["dx"],p-2n],["m","mul",["dy","zi"]],
  ["m2","square",["m"]],["u","sub",["m2","X"]],["x","offset",["u"],-BigInt(Q[0])],
  ["delta","sub",["X","x"]],["v","mul",["m","delta"]],["y","sub",["v","Y"]]
 ];
 if(kind==="compressed")nodes.push(["sign","power",["y"],(p-1n)/2n]);
 dagXor(c,p,nodes,{X,Y},kind==="compressed"?["x","sign"]:["x","y"],env=>{
  for(let i=0;i<n;i++)c.gate(generic,env.x[i],T[i]);
  if(kind==="compressed")c.gate(generic,env.sign.at(-1),T[n]);
  else for(let i=0;i<n;i++)c.gate(generic,env.y[i],T[n+i]);
 },mode);
 if(kind==="compressed"){decodeXY(c,curve,E,X,Y,mode);c.free(Y);c.free(X)}
 andFlag(c,terms,generic);c.free([generic]);
 c.eq(E,codeBig(curve,Q,kind),same);c.eq(E.slice(0,n),BigInt(Q[0]),sx);c.eq(einf,vinf,inf);c.free([same,sx,inf])
}
function affineTranslate(c,curve,Q,b,E,kind,mode){
 const T=c.allocate(E.length,"new canonical point");affineXor(c,curve,Q,b,E,T,kind,mode);c.swap(E,T);
 affineXor(c,curve,minus(Q,curve.p),b,E,T,kind,mode);c.free(T)
}
function guardedTests(){
 let all=0,roundtrip=0,arbitrary=0,negation=0;const rows=[];
 for(const curve of curves){
  const n=bits(curve.p),pts=points(curve);ok(pts.length===curve.q,"curve group");
  for(const Q of pts.slice(1))for(const kind of ["affine","compressed"]){
   const w=kind==="affine"?2*n:n+1,xs=pts.flatMap(x=>[x,x]),bs=pts.flatMap(()=>[0,1]),start=xs.map(x=>code(curve,x,kind));
   const want=xs.map((x,i)=>code(curve,affine(curve,x,bs[i]?Q:null),kind));
   const c=new Circuit(xs.length),E=c.allocate(w),b=c.allocate(1);c.write(E,start);c.write(b,bs);
   affineTranslate(c,curve,Q,b[0],E,kind,"bridge");
   ok(equal(c.read(E),want)&&equal(c.read(b),bs),"guarded forward");all+=xs.length;
   const one=c.result();affineTranslate(c,curve,minus(Q,curve.p),b[0],E,kind,"bridge");
   ok(equal(c.read(E),start)&&equal(c.read(b),bs),"guarded roundtrip");roundtrip+=xs.length;
   if(kind==="compressed"){
    const T=c.allocate(w),old=range(xs.length).map(i=>(i*7+3)%(2**w));c.write(T,old);affineXor(c,curve,Q,b[0],E,T,kind,"bridge");
    ok(equal(c.read(E),start)&&equal(c.read(T),old.map((v,i)=>v^want[i]))&&equal(c.read(b),bs),"guarded XOR arbitrary");arbitrary+=xs.length;
   }
   rows.push({p:Number(curve.p),q:curve.q,Q,kind,point_width:w,checks:xs.length,one})
  }
  for(const x of pts.filter(x=>x!==null)){const [a,b]=x;const r=pow(mod(BigInt(a*a*a)+curve.a*BigInt(a)+curve.b,curve.p),(curve.p+1n)/4n,curve.p);
   ok(pow(r,(curve.p-1n)/2n,curve.p)===1n&&(r===BigInt(b)||r===mod(-BigInt(b),curve.p)),"positive sqrt branch");negation++
  }
 }return {all,roundtrip,arbitrary,positive_root_checks:negation,rows};
}

function fullPhase(mode,kind="compressed",method="rcb"){
 const step=method==="rcb"?translate:affineTranslate;
 const curve=curves[2],n=bits(curve.p),w=kind==="affine"?2*n:n+1,ns=5,N=1024,Q=[8,9],xs=range(N);
 const c=new Circuit(N),A=c.allocate(ns,"scalar A"),B=c.allocate(ns,"scalar B"),E=c.allocate(w,"point");
 c.write(A,xs.map(i=>i&31));c.write(B,xs.map(i=>i>>5));
 const pub=[],ctrl=A.concat(B);
 for(const a of [curve.P,Q]){let x=a;for(let i=0;i<ns;i++){pub.push(x);x=affine(curve,x,x)}}
 // Special first-step: prepare either O or P in the canonical register.
 const init=()=>{const o=BigInt(code(curve,null,kind)),p=BigInt(code(curve,pub[0],kind));c.load(E,o);for(let j=0;j<w;j++)if(bit(o^p,j))c.gate(ctrl[0],E[j])};
 init();const boundaries=[c.live.size];let expected=xs.map(i=>i&1?pub[0]:null);
 for(let i=1;i<pub.length;i++){
  step(c,curve,pub[i],ctrl[i],E,kind,mode);expected=expected.map((x,k)=>bit(k,i)?affine(curve,x,pub[i]):x);
  ok(equal(c.read(E),expected.map(x=>code(curve,x,kind))),"complete path boundary "+i);boundaries.push(c.live.size);
 }
 if(kind==="compressed")c.phase(E[n]);else{
  const chi=c.allocate(n,"affine Euler character");power(c,curve.p,E.slice(n),(curve.p-1n)/2n,chi,mode);c.phase(chi.at(-1));power(c,curve.p,E.slice(n),(curve.p-1n)/2n,chi,mode);c.free(chi)
 }
 for(let i=pub.length-1;i>=1;i--)step(c,curve,minus(pub[i],curve.p),ctrl[i],E,kind,mode);
 init();c.free(E);
 const a=xs.map(i=>i&31),b=xs.map(i=>i>>5),ph=xs.map(i=>Number((c.ph>>BigInt(i))&1n));
 const direct=xs.map(i=>affine(curve,scalar(curve,curve.P,a[i]),scalar(curve,Q,b[i])));
 const want=direct.map(P=>Number(P!==null&&pow(P[1],5n,curve.p)===curve.p-1n));
 ok(equal(c.read(A),a)&&equal(c.read(B),b)&&equal(ph,want)&&c.live.size===10,"whole phase cleanup");
 return {mode,kind,method,all_padded_inputs:N,valid_inputs:289,public_addends:pub,boundary_live_wires:boundaries,retained_point_width:w,...c.result()}
}
function resourcePower(){
 const rows=[];
 // Explicit wider exponent-chain replay in resource mode. Primality is
 // not required for these syntactic resource shapes, and not asserted.
 for(const n of [4,8,16,32,64]){
  const p=(1n<<BigInt(n))-1n,e=p-2n;
  for(const mode of ["history","bridge"]){const c=new Circuit(0),a=c.allocate(n),t=c.allocate(n);power(c,p,a,e,t,mode);rows.push({n,mode,chain_squares:n-1,chain_multiplies:e.toString(2).slice(1).split("").filter(x=>x==="1").length,...c.result()})}
 }return rows
}

// Resource-only standard curve parameter fixture. No point table or unknown
// scalar relation enters the compiler. Large gate streams are not executed.
function largeResource(){
 const c={p:0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn,a:0n,b:7n},
 G=[0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n,0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n];
 const q=0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
 const on=P=>P===null||mod(P[1]*P[1]-P[0]*P[0]*P[0]-c.b,c.p)===0n;
 ok(on(G)&&c.p%4n===3n,"large curve parameters");
 let g=G,r=null;for(let k=q;k;k>>=1n){if(k&1n)r=affineBig(c,r,g);g=affineBig(c,g,g)}
 ok(r===null,"declared order annihilates generator");
 const Q=affineBig(c,affineBig(c,G,G),G);
 const pub=[G,affineBig(c,G,G),Q];ok(pub.every(on),"public addends");
 const rows=[];
 for(const kind of ["affine","compressed"]){
  const n=bits(c.p),w=kind==="affine"?2*n:n+1;
  // Price a single public translation with all 512 scalar bits live.
  // Full resource-only 512-step schedule is optional, not a gate replay.
  const C=new Circuit(0),ctrl=C.allocate(512),E=C.allocate(w);
  affineTranslate(C,c,pub[1],ctrl[1],E,kind,"bridge");
  rows.push({kind,scalar_wires:512,point_wires:w,public_addend_index:1,...C.result()});
 }
 return {curve:"secp256k1",field_bits:256,scalar_bits:256,public_points_checked:pub.length,fixture_relation:"Q=3G for resource test only",scope:"exact one-translation resource count; no full large oracle or native gate execution",rows};
}

function run(which="all"){
 if(which==="field")return {field_checks:verifyField(),kernel_count_checks:verifyCountKernel(),bridge_count_checks:verifyResourceBridge()};
 if(which==="translations")return translateTests();
 if(which==="phase")return fullPhase("bridge");
 if(which==="guarded")return guardedTests();
 if(which==="guarded_phase")return fullPhase("bridge","compressed","guarded");
 if(which==="guarded_affine_phase")return fullPhase("bridge","affine","guarded");
 if(which==="power")return resourcePower();
 if(which==="large")return largeResource();
 return {status:"PASS",field_checks:verifyField(),kernel_count_checks:verifyCountKernel(),bridge_count_checks:verifyResourceBridge(),translations:translateTests(),phase:fullPhase("bridge"),guarded:guardedTests(),guarded_phase:fullPhase("bridge","compressed","guarded"),guarded_affine_phase:fullPhase("bridge","affine","guarded"),power_resource_shapes:resourcePower(),large_resource:largeResource(),qpu_seconds:0}
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(process.argv[2]||"all"),null,2));
