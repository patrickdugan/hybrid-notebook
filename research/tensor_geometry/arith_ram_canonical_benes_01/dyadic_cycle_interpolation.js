"use strict";
// One scaled integer tensor, with Catalan/finite-difference coefficient
// gadgets. No externally enumerated vector of interpolation selectors.
function makeStudy(Builder){
 const must=(x,s)=>{if(!x)throw Error(s);};
 const bits=(v,w)=>Array.from({length:w},(_,i)=>Math.floor(v/2**i)%2);
 const ports=(b,x)=>x.forEach(y=>b.port(y));
 function binom(n,k){let z=1n;for(let j=1;j<=k;j++)z=z*BigInt(n-j+1)/BigInt(j);return z;}
 function coefficients(h){
   must(h>=1&&(h&(h-1))===0,"h power of two");
   const central=binom(2*h,h),D=1n<<BigInt(2*h-1),num=[];
   must(central%2n===0n,"central parity");
   num.push(central/2n);let c=1n;
   for(let q=1;q<=h;q++){
     c=c*BigInt(h-q+1)/BigInt(q);
     const z=(central/2n)*c,d=BigInt(2*q-1);
     must(z%d===0n,"dyadic numerator");
     num.push((q%2?1n:-1n)*(z/d));
   }
   return {num,D};
 }
 function catalan(k){return binom(2*k,k)/BigInt(k+1);}
 function checkCoefficients(h){
   const {num,D}=coefficients(h),a=Array(h+1).fill(0n);
   a[0]=D;
   for(let j=1;j<=h;j++){
     const w=catalan(j-1)*(1n<<BigInt(2*(h-j)));
     for(let q=0;q<=j;q++)a[q]+=(q%2?1n:-1n)*w*binom(j,q);
   }
   must(a.every((v,i)=>v===num[i]),"Newton vs Lagrange "+h);
   for(let c=0;c<=h;c++){
     let z=0n;for(let q=0;q<=h;q++)z+=num[q]*BigInt(q)**BigInt(c);
     must(z===D/(1n<<BigInt(c)),"moment "+h+":"+c);
   }
   return {h,denominator_bits:2*h-1,moments:h+1,max_numerator_bits:Math.max(...num.map(v=>(v<0n?-v:v).toString(2).length))};
 }
 // J=j-1. Count q nonempty marks in the first j slots. The unused
 // Dyck bits contribute 2^{2(h-j)} deliberately. Active pairs give a
 // Dyck path of length 2(j-1). The sign is (-1)^{q-1}.
 function increment(b,a,s){
   let c=s;const z=[];
   for(let i=0;i<a.length;i++){z.push(b.xor(a[i],c));if(i+1<a.length)c=b.and(a[i],c);}
   return z;
 }
 function walk(b,a,active,down){
   let c=active;const z=[];
   for(const x of a){z.push(b.xor(x,c));c=b.and(c,b.xor(x,down));}
   b.pin(c,0);return z;
 }
 function coefficientSequential(b,w){
   const h=2**w,J=b.freeWord(w);
   let q=b.conWord(h-1,w),any=b.con(0),balance=b.conWord(0,w+1);
   for(let i=0;i<h;i++){
     const outside=b.gt(b.conWord(i,w),J),mark=b.free();
     b.nand(outside,mark);
     q=increment(b,q,mark);any=b.or(any,mark);
     if(i>0){const active=b.not(outside);
       for(let t=0;t<2;t++)balance=walk(b,balance,active,b.free());
     }
   }
   b.pin(any,1);balance.forEach(x=>b.pin(x,0));
   b.emit("SIGN_BIT",[q[0]]);return q;
 }
 // Balanced variant: a uniquely determined thermometer prefix replaces
 // the binary J bus. Segment sums and prefix minima use local widths.
 function extend(b,x,signed){return [...x,signed?x[x.length-1]:b.con(0)];}
 function add(b,x,y){
   let c=b.con(0);const z=[];
   for(let i=0;i<x.length;i++){
     const t=b.xor(x[i],y[i]);z.push(b.xor(t,c));
     if(i+1<x.length)c=b.or(b.and(x[i],y[i]),b.and(t,c));
   }return z;
 }
 function signedMin(b,x,y){
   const a=x.slice(),c=y.slice();a[a.length-1]=b.not(a[a.length-1]);c[c.length-1]=b.not(c[c.length-1]);
   return b.mux(b.gt(a,c),x,y);
 }
 function reducePairs(a,f){
   while(a.length>1){const z=[];for(let i=0;i<a.length;i+=2)z.push(f(a[i],a[i+1]));a=z;}
   return a[0];
 }
 function coefficientBalanced(b,w){
   const h=2**w,marks=[],steps=[];let prev=b.con(1);
   for(let i=0;i<h;i++){
     const active=i===0?prev:b.free(),mark=b.free();
     if(i>0)b.emit("IMPLIES",[active,prev]);
     b.emit("IMPLIES",[mark,active]);marks.push([mark]);prev=active;
     if(i>0)for(let j=0;j<2;j++){
       const down=b.and(active,b.free());
       steps.push({sum:[active,down],min:[down,down]});
     }
   }
   const zero=b.con(0);
   for(let j=0;j<2;j++)steps.push({sum:[zero,zero],min:[zero,zero]});
   const q=reducePairs(marks,(x,y)=>add(b,extend(b,x,false),extend(b,y,false)));
   b.pin(b.eqConst(q,0),0);
   const agg=reducePairs(steps,(x,y)=>{
     const a=extend(b,x.sum,true),c=extend(b,y.sum,true);
     const m=extend(b,x.min,true),v=extend(b,y.min,true);
     return {sum:add(b,a,c),min:signedMin(b,m,add(b,a,v))};
   });
   agg.sum.forEach(x=>b.pin(x,0));agg.min.forEach(x=>b.pin(x,0));
   let c=b.con(1);const code=[];
   for(let i=0;i<w;i++){code.push(b.xor(q[i],c));if(i+1<w)c=b.and(c,b.not(q[i]));}
   b.emit("SIGN_BIT",[code[0]]);return code;
 }
 const internal=arm=>arm==="internal"||arm==="balanced"||arm==="hybrid";
 function coefficientArm(w,arm){return arm==="hybrid"?(coeffCost(w,"balanced")<coeffCost(w,"internal")?"balanced":"internal"):arm;}
 function coefficientGadget(b,w,arm){return coefficientArm(w,arm)==="balanced"?coefficientBalanced(b,w):coefficientSequential(b,w);}
 function label(b,q){const r=b.freeWord(q.length);b.pin(b.gt(r,q),0);return r;}
 function route(b,x,mode,arm,globalQ=null){
   const n=x.length,h=n/2,W=x[0].length;
   if(n===2)return b.swap(b.free(),x[0],x[1],mode);
   const w=Math.log2(h),q=internal(arm)?coefficientGadget(b,w,arm):
     arm==="node_external"?b.openWord(w):globalQ;
   const t=[],u=[];
   for(let i=0;i<h;i++){
     const [a,c]=b.swap(b.free(),x[2*i],x[2*i+1],mode),r=label(b,q);
     t.push([...a,...r]);u.push([...c,...r]);
   }
   const a=route(b,t,mode,arm,globalQ),c=route(b,u,mode,arm,globalQ),out=[];
   for(let i=0;i<h;i++){
     for(let j=W;j<a[i].length;j++)b.eq(a[i][j],c[i][j]);
     out.push(...b.swap(b.free(),a[i].slice(0,W),c[i].slice(0,W),mode));
   }
   return out;
 }
 function literal(n,W,K,mode,arm){
   const b=new Builder(),x=Array.from({length:n},()=>b.openWord(W));
   const D=n/2*(Math.log2(n)-1);
   const q=arm==="global_external"&&n>2?b.openWord(Math.ceil(Math.log2(D))):null;
   const y=route(b,x,mode,arm,q);
   ports(b,y.flat());for(let i=1;i<n;i++)b.pin(b.gt(y[i].slice(0,K),y[i-1].slice(0,K)),1);
   return {b,graph:b.graph()};
 }
 class CountBuilder extends Builder{
   constructor(){super();this.raw=0;}
   emit(kind,a){this.raw++;a.forEach(x=>this.d[x]++);}
   count(){let z=this.raw;for(const d of this.d)if(d>2)z+=d-2;else if(d===1)z++;return z;}
 }
 const cache=new Map();
 function memo(k,f){if(!cache.has(k))cache.set(k,f());return cache.get(k);}
 function swapCost(W,mode){return memo("s:"+W+":"+mode,()=>{const b=new Builder(),s=b.open(),a=b.openWord(W),c=b.openWord(W);ports(b,b.swap(s,a,c,mode).flat());return b.count();});}
 function labelCost(w){return memo("l:"+w,()=>{const b=new Builder(),q=b.openWord(w),r=label(b,q);ports(b,r);ports(b,r);return b.count();});}
 function coeffCost(w,arm){return memo("c:"+w+":"+arm,()=>{const b=new CountBuilder(),q=coefficientGadget(b,w,arm);ports(b,q);return b.count();});}
 function cmpCost(K){return memo("cmp:"+K,()=>{const b=new Builder();b.pin(b.gt(b.openWord(K),b.openWord(K)),1);return b.count();});}
 function model(n,W,K,mode,arm){
   const k=Math.log2(n),D=n/2*(k-1),B=2*D-(n/2-1);
   let P=W,g=0,check=0,coeff=0,meta=0,sel=0,labels=0,globalConsumers=0,coefficientFree=0;
   const levels=[];
   for(let l=k;l>=1;l--){
     const sw=l===1?n/2:n,nodes=n/2**l,h=2**(l-1);
     const swg=sw*(swapCost(P,mode)+1);g+=swg;
     if(l===1){levels.push({l,packet:P,swg});break;}
     const w=arm==="global_external"?Math.ceil(Math.log2(D)):l-1;
     let c=0,v=0;
     if(internal(arm)){const a=coefficientArm(w,arm);c=nodes*coeffCost(w,a);coefficientFree+=nodes*(a==="balanced"?4*h-3:w+3*h-2);}
     if(arm==="global_external")globalConsumers+=n/2;
     else v=nodes*(h-1)*w;
     v+=n/2*(labelCost(w)+w);
     coeff+=c;check+=v;meta+=n/2*(2*l-3)*w;labels+=n/2*w;sel+=nodes*w;
     levels.push({l,packet:P,w,swg,label_eq_and_fanout:v,coefficient:c});P+=w;
   }
   if(arm==="global_external"&&D>0){check+=(globalConsumers-1)*Math.ceil(Math.log2(D));sel=Math.ceil(Math.log2(D));}
   const order=(n-1)*(cmpCost(K)+2*K);
   return {total:g+check+coeff+order,switch_gates:g,label_eq_and_fanout:check,coefficient_gates:coeff,strict_order:order,
     metadata_bit_switches:meta,free_label_bits:labels,external_selector_bits:internal(arm)?0:sel,
     coefficient_free_bits:coefficientFree,
     normalization_exponent:arm==="global_external"?Math.max(0,2*D-1):B,
     cycle_degree:D,scaled_absolute_mass_log2_upper:arm==="global_external"?(D?D*(2+Math.ceil(Math.log2(D))):0):D*2+n*k*(k-1)/4,levels};
 }
 function* perms(n){const a=Array.from({length:n},(_,i)=>i);function* rec(k){if(k===n){yield a.slice();return;}for(let j=k;j<n;j++){[a[k],a[j]]=[a[j],a[k]];yield*rec(k+1);[a[k],a[j]]=[a[j],a[k]];}}yield*rec(0);}
 function cycles(p,q){const h=p.length,inv=Array(h),seen=Array(h).fill(false);q.forEach((x,i)=>inv[x]=i);let z=0;
   for(let i=0;i<h;i++)if(!seen[i]){z++;let j=i;do{seen[j]=true;j=inv[p[j]];}while(!seen[j]);}
   return z;
 }
 function* routes(n){
   if(n===2){yield {p:[0,1],c:0};yield {p:[1,0],c:0};return;}
   const h=n/2,a=[...routes(h)];
   for(const P of a)for(const Q of a){
     const c=P.c+Q.c+cycles(P.p,Q.p);
     for(let i=0;i<2**h;i++)for(let j=0;j<2**h;j++){
       const p=Array(n);
       for(let v=0;v<h;v++){
         const a=(i>>v)&1,top=P.p[v],bot=Q.p[v];
         p[2*v+a]=2*top+((j>>top)&1);
         p[2*v+1-a]=2*bot+1-((j>>bot)&1);
       }
       yield {p,c};
     }
   }
 }
 function globalCoeff(D){
   const denom=1n<<BigInt(2*D-1),num=Array(D+1).fill(0n);num[0]=denom;
   for(let j=1;j<=D;j++){const a=catalan(j-1)*(1n<<BigInt(2*(D-j)));
     for(let q=0;q<=j;q++)num[q]+=(q%2?1n:-1n)*a*binom(j,q);}
   return {num,denom};
 }
 function routeAudit(n){
   const D=n/2*(Math.log2(n)-1),map=new Map();let nr=0;
   for(const {p,c} of routes(n)){
     let key=0;for(const x of p)key=key*n+x;
     if(!map.has(key))map.set(key,Array(D+1).fill(0));
     map.get(key)[c]++;nr++;
   }
   const {num,denom}=globalCoeff(D),hist={},byDegree=Array(D+1).fill(0);let varied=0;
   const powers=Array.from({length:D+1},(_,q)=>Array.from({length:D+1},(_,c)=>BigInt(q)**BigInt(c)));
   for(const a of map.values()){
     let mass=0n;for(let c=0;c<=D;c++){mass+=BigInt(a[c])*(1n<<BigInt(D-c));byDegree[c]+=a[c];}
     must(mass===1n<<BigInt(D),"normalized switch mass");
     let interp=0n;for(let q=0;q<=D;q++){
       let v=0n;for(let c=0;c<=D;c++)v+=BigInt(a[c])*powers[q][c];
       interp+=num[q]*v;
     }
     must(interp===denom,"global interpolation");
     if(a.filter(x=>x>0).length>1)varied++;
     const raw=a.reduce((s,x)=>s+x,0);hist[raw]=(hist[raw]||0)+1;
   }
   let fact=1;for(let i=2;i<=n;i++)fact*=i;must(map.size===fact,"coverage");
   return {n,routings:nr,permutations:map.size,variable_cycle_degree_permutations:varied,routing_count_histogram:hist,degree_histogram:byDegree};
 }
 function preflight(ledger,old){
   const moments=[1,2,4,8,16,32,64].map(checkCoefficients);
   const gadgets=[];
   for(const arm of ["internal","balanced"])for(const w of [1,2]){
     const h=2**w,b=new Builder(),expect=b.openWord(w),q=coefficientGadget(b,w,arm);
     q.forEach((x,i)=>b.eq(x,expect[i]));const g=b.graph(),{num,D}=coefficients(h);
     let assignments=0;
     for(let j=1;j<=h;j++){
       let pos=0,neg=0;
       for(let m=0;m<2**b.frees.length;m++){const z=b.evaluate(bits(j-1,w),m,g);if(z===1)pos++;if(z===-1)neg++;assignments++;}
       must(BigInt(pos-neg)===num[j]&&BigInt(pos+neg)===(num[j]<0n?-num[j]:num[j]),"coefficient tensor");
     }
     const x=new Builder(),v=coefficientGadget(x,w,arm);ports(x,v);
     must(x.graph().g.length===coeffCost(w,arm),"count-only coefficient graph");
     gadgets.push({arm,h,free_bits:b.frees.length,assignments,coefficients:num.map(String),denominator:String(D),gates:coeffCost(w,arm)});
   }
   let literalChecks=0;
   for(const mode of ["mux","xor"])for(const arm of ["internal","balanced","hybrid","node_external","global_external"])for(const n of [2,4,8,16])for(const W of [Math.log2(n),Math.log2(n)+5]){
     const K=Math.log2(n),a=literal(n,W,K,mode,arm),z=model(n,W,K,mode,arm);
     must(a.graph.g.length===z.total,"literal "+JSON.stringify({n,W,mode,arm,actual:a.graph.g.length,model:z.total}));
     if(internal(arm))must(a.b.frees.length===z.coefficient_free_bits+z.free_label_bits+n*(2*Math.log2(n)-1)/2,"free sources");
     literalChecks++;
   }
   const exact4={};
   for(const arm of ["internal","balanced"])for(const mode of ["mux","xor"]){
     const a=literal(4,2,2,mode,arm);let assigns=0,pos=0,neg=0,net=0;
     const hist={};
     for(const p of perms(4)){
       const input=p.flatMap(x=>bits(x,2));let p0=0,n0=0;
       for(let m=0;m<2**a.b.frees.length;m++){const z=a.b.evaluate(input,m,a.graph);if(z===1)p0++;if(z===-1)n0++;assigns++;}
       must(p0-n0===8,"scaled tensor");
       pos+=p0;neg+=n0;net+=p0-n0;const key=p0+":"+n0;hist[key]=(hist[key]||0)+1;
     }
     let tied=0;for(let m=0;m<2**a.b.frees.length;m++)tied+=Math.abs(a.b.evaluate([0,0,0,0,1,0,1,1],m,a.graph));
     must(tied===0,"tied keys");
     must(assigns===24*2**a.b.frees.length,"assignment count");
     exact4[arm+":"+mode]={permutations:24,assignments:assigns,free_bits:a.b.frees.length,positive_terms:pos,negative_terms:neg,raw_net:net,normalization:8,positive_negative_histogram:hist,tied_nonzero:tied};
   }
   const audits=[routeAudit(4),routeAudit(8)];
   const rows=ledger.matched_g7_model.map((x,i)=>{
     const a=old.matched_g7[i],o={n:x.n,W:x.W,K:x.K,common:x.parent_common_model};
     for(const mode of ["mux","xor"]){
       const z={};for(const arm of ["internal","balanced","hybrid","node_external","global_external"]){
         const v=model(x.n,x.W,x.K,mode,arm);z[arm]={...v,composite:v.total+x.parent_common_model,ratio_bitonic:x[mode].bitonic_composite/(v.total+x.parent_common_model),ratio_previous_signed:a[mode].signed_composite/(v.total+x.parent_common_model)};
       }
       o[mode]={...z,previous_signed:a[mode].signed_composite,previous_parsimonious:x[mode].canonical_composite,bitonic:x[mode].bitonic_composite};
     }return o;
   });
   const coefficient_scaling=[];for(let w=1;w<=13;w++)coefficient_scaling.push({h:2**w,sequential:coeffCost(w,"internal"),balanced:coeffCost(w,"balanced"),hybrid_choice:coefficientArm(w,"hybrid")});
   return {status:"DYADIC_CYCLE_INTERPOLATION_PASS",moments,gadgets,coefficient_scaling,literal_composition_checks:literalChecks,exact4,all_switch_settings:audits,matched_g7:rows,
     scope:"One scaled signed integer graph; not parsimonious and not an unscaled integer replacement. Physical source enumeration at n=4, literal graph builds through n=16, larger composite gate counts. Global external q arm requires D terms and excludes invalid selector values externally. No Lean or full RAM execution."};
 }
 return {preflight,model,coefficients};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeStudy};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder}=require("./trivalent_preflight.js");
 console.log(JSON.stringify(makeStudy(Builder).preflight(JSON.parse(fs.readFileSync(__dirname+"/TRIVALENT_RECEIPT.json","utf8")),JSON.parse(fs.readFileSync(__dirname+"/SIGNED_ROOT_RECEIPT.json","utf8"))),null,2));
}
