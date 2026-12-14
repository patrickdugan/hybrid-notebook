"use strict";
// Literal trivalent compilation and compositional gate ledger, independently
// ported from the parent TrivalentBuilder's primitive tables and COPY3 rule.
// Ports expose logical signals; external stubs are counted in fan-out.
const TABLE={
 CONST0:[1,0],CONST1:[0,1],ONE:[1,1],SIGN_BIT:[1,-1],
 EQ2:[1,0,0,1],NOT:[0,1,1,0],COPY3:[1,0,0,0,0,0,0,1],
 AND:[1,1,1,0,0,0,0,1],OR:[1,0,0,0,0,1,1,1],
 XOR:[1,0,0,1,0,1,1,0],XNOR:[0,1,1,0,1,0,0,1],
 AND_NOT_B:[1,0,1,1,0,1,0,0],IMPLIES:[1,0,1,1],NAND_ASSERT:[1,1,1,0],
 PHASE2:[1,1,1,-1],PHASE3:[1,1,1,1,1,1,1,-1],OR_NOT_B:[0,0,1,0,1,1,0,1]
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

if(typeof module!=="undefined"&&module.exports)module.exports={Builder,TABLE};
