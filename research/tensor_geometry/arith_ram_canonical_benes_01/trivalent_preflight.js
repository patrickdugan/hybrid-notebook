"use strict";
// Literal trivalent compilation and compositional gate ledger, independently
// ported from the parent TrivalentBuilder's primitive tables and COPY3 rule.
// Ports expose logical signals; external stubs are counted in fan-out.
const TABLE={
 CONST0:[1,0],CONST1:[0,1],ONE:[1,1],SIGN_BIT:[1,-1],
 EQ2:[1,0,0,1],NOT:[0,1,1,0],COPY3:[1,0,0,0,0,0,0,1],
 AND:[1,1,1,0,0,0,0,1],OR:[1,0,0,0,0,1,1,1],
 XOR:[1,0,0,1,0,1,1,0],XNOR:[0,1,1,0,1,0,0,1],
 AND_NOT_B:[1,0,1,1,0,1,0,0],IMPLIES:[1,0,1,1],NAND_ASSERT:[1,1,1,0]
};
function must(x,s){if(!x)throw Error(s);}
class Builder{
 constructor(){this.d=[];this.g=[];this.ports=[];this.inputs=[];this.frees=[];this.c=[];}
 sig(){this.d.push(0);return this.d.length-1;}
 emit(kind,a,gen=false){must(TABLE[kind].length===2**a.length,"arity");a.forEach(x=>this.d[x]++);this.g.push({kind,a,gen});}
 port(x){this.d[x]++;this.ports.push(x);return x;}
 open(){const x=this.sig();this.inputs.push(x);return this.port(x);}
 openWord(w){return Array.from({length:w},()=>this.open());}
 free(){const x=this.sig();this.frees.push(x);this.emit("ONE",[x]);return x;}
 freeWord(w){return Array.from({length:w},()=>this.free());}
 con(x){if(this.c[x]===undefined){const a=this.sig();this.c[x]=a;this.emit("CONST"+x,[a],true);}return this.c[x];}
 conWord(v,w){return Array.from({length:w},(_,i)=>this.con((v>>i)&1));}
 op(k,...a){const x=this.sig();this.emit(k,[...a,x],true);return x;}
 not(a){return this.op("NOT",a);}
 and(a,b){return this.op("AND",a,b);}
 or(a,b){return this.op("OR",a,b);}
 xor(a,b){return this.op("XOR",a,b);}
 xnor(a,b){return this.op("XNOR",a,b);}
 anb(a,b){return this.op("AND_NOT_B",a,b);}
 eq(a,b){this.emit("EQ2",[a,b]);}
 pin(a,x){this.emit("CONST"+x,[a]);}
 nand(a,b){this.emit("NAND_ASSERT",[a,b]);}
 wordEq(a,b){let q=this.xnor(a[0],b[0]);for(let i=1;i<a.length;i++)q=this.and(q,this.xnor(a[i],b[i]));return q;}
 eqConst(a,v){const t=a.map((x,i)=>(v>>i)&1?x:this.not(x));return t.slice(1).reduce((s,x)=>this.and(s,x),t[0]);}
 gt(a,b){let q=this.anb(a[0],b[0]);for(let i=1;i<a.length;i++)q=this.or(this.anb(a[i],b[i]),this.and(this.xnor(a[i],b[i]),q));return q;}
 mux(s,a,b){const ns=this.not(s);return a.map((x,i)=>this.or(this.and(ns,x),this.and(s,b[i])));}
 swap(s,a,b,mode){
   if(mode==="mux")return [this.mux(s,a,b),this.mux(s,b,a)];
   const x=[],y=[];for(let i=0;i<a.length;i++){const t=this.and(s,this.xor(a[i],b[i]));x.push(this.xor(a[i],t));y.push(this.xor(b[i],t));}return [x,y];
 }
 inc(a){let c=this.con(1);const z=[];for(let i=0;i<a.length;i++){z.push(this.xor(a[i],c));if(i+1<a.length)c=this.and(a[i],c);}return z;}
 count(){let copy=0,one=0;for(const d of this.d){if(d>2)copy+=d-2;if(d===1)one++;}return this.g.length+copy+one;}
 // Construct physical degree-2 wires, degree-1 open ports, and COPY3 trees.
 graph(){
   const endpoints=this.d.map(()=>[]),mapped=this.g.map(g=>({kind:g.kind,a:Array(g.a.length).fill(-1)})),p=Array(this.ports.length),wmap=[];
   this.g.forEach((g,i)=>g.a.forEach((s,j)=>endpoints[s].push([i,j])));
   this.ports.forEach((s,i)=>endpoints[s].push([-1,i]));
   const wire=s=>{wmap.push(s);return wmap.length-1;};
   const set=([i,j],w)=>{if(i===-1)p[j]=w;else mapped[i].a[j]=w;};
   endpoints.forEach((ep,s)=>{
     if(!ep.length)return;
     if(ep.length===1){const w=wire(s);set(ep[0],w);mapped.push({kind:"ONE",a:[w]});return;}
     if(ep.length===2){const w=wire(s);ep.forEach(e=>set(e,w));return;}
     const q=ep.map(e=>{const w=wire(s);set(e,w);return w;});
     let j=0;while(q.length-j>3){const w=wire(s);mapped.push({kind:"COPY3",a:[q[j++],q[j++],w]});q.push(w);}
     mapped.push({kind:"COPY3",a:q.slice(j)});
   });
   const deg=Array(wmap.length).fill(0);
   for(const g of mapped){must(g.a.length<=3&&TABLE[g.kind].length===2**g.a.length,"physical arity");for(const w of g.a){must(w>=0&&w<deg.length,"physical wire");deg[w]++;}}
   for(const w of p)deg[w]++;
   must(deg.every(x=>x===2)&&mapped.length===this.count(),"physical graph count");
   return {g:mapped,wmap,ports:p};
 }
 // Conditional exact contraction: enumerate the free sources, propagate
 // deterministic Boolean outputs, then multiply every physical tensor entry.
 // COPY3 trees uniquely force the physical edges from their logical sources.
 evaluate(input,mask,graph){
   must(input.length===this.inputs.length,"inputs");const v=Array(this.d.length).fill(-1);
   this.inputs.forEach((x,i)=>v[x]=input[i]);this.frees.forEach((x,i)=>v[x]=typeof mask==="number"?Math.floor(mask/2**i)%2:mask[i]);
   for(const g of this.g)if(g.gen){const a=g.a,output=a[a.length-1];let k=0;for(let i=0;i<a.length-1;i++){must(v[a[i]]>=0,"unassigned input");k|=v[a[i]]<<i;}
     const t=TABLE[g.kind],q=t[k]===1?0:1;must(t[k+(q<<(a.length-1))]===1&&t[k+((1-q)<<(a.length-1))]===0&&v[output]===-1,"nonunique generator");v[output]=q;}
   must(v.every(x=>x===0||x===1),"unassigned signal");
   let z=1;for(const g of graph.g){let k=0;for(let i=0;i<g.a.length;i++)k|=v[graph.wmap[g.a[i]]]<<i;z*=TABLE[g.kind][k];if(z===0)return 0;}return z;
 }
}
function inputCheck(b,s,r,d,p){
 const root=b.eqConst(r,p);b.pin(b.gt(r,b.conWord(p,r.length)),0);
 b.eq(root,b.eqConst(d,0));b.nand(root,s);
}
function outputCheck(b,r,d,u,e){
 for(let i=0;i<r.length;i++)b.eq(r[i],u[i]);
 // Modular increment is sufficient because the only overflow output is
 // zero, which the root-return disjunct already accepts.
 b.pin(b.or(b.eqConst(e,0),b.wordEq(e,b.inc(d))),1);
}
function route(b,x,canon,mode){
 const n=x.length,h=n/2;if(n===2)return b.swap(b.free(),x[0],x[1],mode);
 const w=Math.log2(h),top=[],bot=[];
 for(let p=0;p<h;p++){
   const s=b.free(),[a,c]=b.swap(s,x[2*p],x[2*p+1],mode);
   if(canon){const r=b.freeWord(w),d=b.freeWord(w);inputCheck(b,s,r,d,p);a.push(...r,...d);c.push(...r,...d);}
   top.push(a);bot.push(c);
 }
 const a=route(b,top,canon,mode),c=route(b,bot,canon,mode),y=[];
 for(let q=0;q<h;q++){
   if(canon){const W=a[q].length-2*w;outputCheck(b,a[q].slice(W,W+w),a[q].slice(W+w),c[q].slice(W,W+w),c[q].slice(W+w));a[q]=a[q].slice(0,W);c[q]=c[q].slice(0,W);}
   y.push(...b.swap(b.free(),a[q],c[q],mode));
 }return y;
}
function bits(v,w){return Array.from({length:w},(_,i)=>(v>>i)&1);}
function literal(n,W,K,canon,mode,strict){
 const b=new Builder(),x=Array.from({length:n},()=>b.openWord(W)),y=route(b,x,canon,mode);
 y.flat().forEach(x=>b.port(x));
 if(strict)for(let j=1;j<n;j++)b.pin(b.gt(y[j].slice(0,K),y[j-1].slice(0,K)),1);
 return {b,y,graph:b.graph()};
}
function bitonicLiteral(n,W,K,mode,strict){
 const b=new Builder(),x=Array.from({length:n},()=>b.openWord(W));
 for(let k=2;k<=n;k*=2)for(let j=k/2;j>=1;j/=2)for(let i=0;i<n;i++){const l=i^j;if(l<=i)continue;
   const s=(i&k)===0?b.gt(x[i].slice(0,K),x[l].slice(0,K)):b.gt(x[l].slice(0,K),x[i].slice(0,K));
   [x[i],x[l]]=b.swap(s,x[i],x[l],mode);}
 x.flat().forEach(v=>b.port(v));if(strict)for(let j=1;j<n;j++)b.pin(b.gt(x[j].slice(0,K),x[j-1].slice(0,K)),1);
 return {b,graph:b.graph()};
}
const cache=new Map();
function memo(k,f){if(!cache.has(k))cache.set(k,f());return cache.get(k);}
function switchCost(W,mode){return memo("s:"+W+":"+mode,()=>{const b=new Builder(),s=b.open(),x=b.openWord(W),y=b.openWord(W);b.swap(s,x,y,mode).flat().forEach(a=>b.port(a));return b.count();});}
function casCost(W,K,mode){return memo("c:"+W+":"+K+":"+mode,()=>{const b=new Builder(),x=b.openWord(W),y=b.openWord(W),s=b.gt(x.slice(0,K),y.slice(0,K));b.swap(s,x,y,mode).flat().forEach(a=>b.port(a));return b.count();});}
function cmpCost(K){return memo("cmp:"+K,()=>{const b=new Builder(),x=b.openWord(K),y=b.openWord(K);b.pin(b.gt(x,y),1);return b.count();});}
function inputCost(w,p){const b=new Builder(),s=b.open(),r=b.freeWord(w),d=b.freeWord(w);inputCheck(b,s,r,d,p);for(const a of [...r,...d]){b.port(a);b.port(a);}return b.count();}
function outputCost(w){return memo("o:"+w,()=>{const b=new Builder();outputCheck(b,...Array.from({length:4},()=>b.openWord(w)));return b.count();});}
function inputAll(w){
 return memo("i:"+w,()=>{
   // inputCheck's gate structure is independent of p's bits: each bit
   // contributes a NOT iff p's bit is zero, plus constant fanout.
   // Sum over every fixed p rather than assuming identical costs.
   let s=0;for(let p=0;p<2**w;p++)s+=inputCost(w,p);return s;
 });
}
function routeCost(n,W,canon,mode){
 const k=Math.log2(n);let payload=W,g=0,checks=0,free=0;
 for(let l=k;l>=1;l--){
   const sw=l===1?n/2:n;
   g+=sw*switchCost(payload,mode);free+=sw;
   if(canon&&l>1){const w=l-1;
     // Each input label gadget's switch control is an extra consumer
     // of the free bit (one extra COPY3 for joining two open stubs).
     checks+=(n/2**l)*inputAll(w)+(n/2)*outputCost(w)+(n/2);
     payload+=2*w;
   }
 }
 return {switch_gates:g,free_switch_sources:free,certificate_checks_and_control_copies:checks,total:g+free+checks};
}
function sortedCost(n,K){return (n-1)*(cmpCost(K)+2*K);}
function bitonicCost(n,W,K,mode,strict){
 const k=Math.log2(n);return n*k*(k+1)/4*casCost(W,K,mode)+(strict?sortedCost(n,K):0);
}
function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
function preflight(baseline){
 let checks=0;const small=[];
 for(const mode of ["mux","xor"])for(const n of [2,4,8,16])for(const W of [Math.log2(n),Math.log2(n)+5]){
   const K=Math.log2(n);
   for(const canon of [false,true])for(const strict of [false,true]){
     const a=literal(n,W,K,canon,mode,strict);
     const estimate=routeCost(n,W,canon,mode).total+(strict?sortedCost(n,K):0);
     must(a.graph.g.length===estimate,"composition mismatch "+JSON.stringify({n,W,canon,mode,strict,literal:a.graph.g.length,estimate}));checks++;
     if(canon&&strict)small.push({n,W,mode,gates:estimate,physical_wires:a.graph.wmap.length,free_bits:a.b.frees.length});
   }
   for(const strict of [false,true]){const a=bitonicLiteral(n,W,K,mode,strict);must(a.graph.g.length===bitonicCost(n,W,K,mode,strict),"bitonic composition");checks++;}
 }
 const exact={};
 for(const mode of ["mux","xor"]){
   const cs=literal(4,2,2,true,mode,true),us=literal(4,2,2,false,mode,true);
   let canonical=0,raw=0,exhaust=0;const hist={},rows=[];
   for(const p of perms(4)){
     const inp=p.flatMap(x=>bits(x,2));let c=0,u=0;
     for(let m=0;m<2**cs.b.frees.length;m++){c+=cs.b.evaluate(inp,m,cs.graph);exhaust++;}
     for(let m=0;m<2**us.b.frees.length;m++)u+=us.b.evaluate(inp,m,us.graph);
     must(c===1&&u>=1,"tensor multiplicity");canonical+=c;raw+=u;hist[u]=(hist[u]||0)+1;rows.push({p,u});
   }
   const a=rows.find(x=>x.u===4),b=rows.find(x=>x.u===2);must(a&&b,"asymmetric multiplicity");
   // Signed sum over two executions; the sign is explicitly an extra
   // unary trivalent tensor (+1 for positive, -1 for negative).
   const signedCanon=TABLE.SIGN_BIT[0]+TABLE.SIGN_BIT[1],signedRaw=TABLE.SIGN_BIT[0]*a.u+TABLE.SIGN_BIT[1]*b.u;
   // Tied records: strict-order model must reject.
   let tied=0;for(let m=0;m<2**cs.b.frees.length;m++)tied+=cs.b.evaluate([0,0,0,0,1,0,1,1],m,cs.graph);
   must(tied===0&&signedCanon===0&&signedRaw===2,"negative control");
   exact[mode]={canonical_total:canonical,raw_total:raw,raw_histogram:hist,canonical_free_assignments:exhaust,tied_acceptances:tied,signed_cancellation:{positive_perm:a.p,negative_perm:b.p,canonical:signedCanon,raw:signedRaw}};
 }
 const model=[];
 for(const x of baseline){
   const n=x.n,W=x.record_bits,K=W-65,comps=x.comparators,sw=x.switches;
   const common=x.bitonic-comps*casCost(W,K,"mux");
   must(common>=0&&x.benes===sw*switchCost(W,"mux")+(n-1)*cmpCost(K)+common,"parent G7 calibration");
   const a={n,W,K,parent_common_model:common,parent_calibration:"exact",parent_bitonic:x.bitonic,parent_existential_benes:x.benes};
   for(const mode of ["mux","xor"]){
     const canonical=routeCost(n,W,true,mode),existential=routeCost(n,W,false,mode),order=sortedCost(n,K);
     const cb=canonical.total+order+common,eb=existential.total+order+common,bb=bitonicCost(n,W,K,mode,true)+common;
     a[mode]={canonical,existential,strict_order_gates:order,canonical_composite:cb,existential_composite:eb,bitonic_composite:bb,canonical_over_existential:cb/eb,bitonic_over_canonical:bb/cb};
   }model.push(a);
 }
 return {status:"TRIVALENT_PREFLIGHT_PASS",literal_composition_checks:checks,literal_canonical_graphs:small,exact_n4:exact,matched_g7_model:model,limitations:"Literal graph builds n<=16; exact counts composed for larger sizes. Conditional factor contraction enumerates source bits, not all physical wire assignments. Parent common RAM costs inherited, no end-to-end proof generation or Lean."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={Builder,preflight,routeCost,bitonicCost};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){const fs=require("fs");console.log(JSON.stringify(preflight(JSON.parse(fs.readFileSync(__dirname+"/G7_BASELINE.json","utf8"))),null,2));}
