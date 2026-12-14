"use strict";
function makeGlue(cutAudit){
 const must=(x,s)=>{if(!x)throw Error(s);};
 const count=(a,f)=>a.reduce((s,x)=>s+f(x),0);
 class DSU{constructor(n){this.a=Array.from({length:n},(_,i)=>i);}root(i){while(this.a[i]!==i){this.a[i]=this.a[this.a[i]];i=this.a[i];}return i;}join(a,b){a=this.root(a);b=this.root(b);must(a!==b,"interface loop");this.a[a]=b;}ids(){const map=new Map();return this.a.map((_,i)=>{const r=this.root(i);if(!map.has(r))map.set(r,map.size);return map.get(r);});}}
 function glue(modules,links,external,n,W,cut,schedule){
   let L=0,P=0;for(const m of modules){m.lo=L;m.po=P;L+=m.b.d.length;P+=m.g.wmap.length;}
   const l=new DSU(L),p=new DSU(P);
   const portWire=t=>{const m=modules[t.id];return m.po+m.g.ports[t.port];};
   const portSignal=t=>{const m=modules[t.id];return m.lo+m.g.wmap[m.g.ports[t.port]];};
   // Physical wires are distinct for port incidences, including duplicate
   // logical outputs. Logical signals can already be joined by an earlier
   // interface, so allow idempotent logical unions.
   for(const [a,b] of links){p.join(portWire(a),portWire(b));const x=portSignal(a),y=portSignal(b);if(l.root(x)!==l.root(y))l.join(x,y);}
   const li=l.ids(),pi=p.ids(),wmap=Array(pi.reduce((a,b)=>Math.max(a,b),-1)+1).fill(-1),owners=Array(wmap.length).fill(null);
   const raw=[],physicalRaw=[],extra=[],frees=[],ins=external.map(x=>li[portSignal(x)]),ext=external.map(x=>pi[portWire(x)]);
   for(const m of modules){
     m.b.frees.forEach(x=>frees.push(li[m.lo+x]));
     for(let j=0;j<m.g.wmap.length;j++){const v=pi[m.po+j],s=li[m.lo+m.g.wmap[j]];must(wmap[v]===-1||wmap[v]===s,"logical glue");wmap[v]=s;if(owners[v]===null)owners[v]=m.id;}
     m.b.g.forEach((x,i)=>{
       raw.push({kind:x.kind,a:x.a.map(v=>li[m.lo+v]),gen:x.gen});
       const q=m.g.g[i];physicalRaw.push({kind:q.kind,a:q.a.map(v=>pi[m.po+v])});
     });
     for(const q of m.g.g.slice(m.b.g.length))extra.push({kind:q.kind,a:q.a.map(v=>pi[m.po+v])});
   }
   // Interface cuts are owned by the receiving module.
   for(const [a,b] of links)owners[pi[portWire(a)]]=b.id;
   const g={g:[...physicalRaw,...extra],wmap,ports:ext},b={g:raw,d:Array(li.reduce((a,b)=>Math.max(a,b),-1)+1).fill(0),inputs:ins,ports:ins.slice(),frees};
   const degree=Array(wmap.length).fill(0);for(const q of g.g)for(const v of q.a)degree[v]++;for(const v of ext)degree[v]++;
   must(degree.every(x=>x===2)&&wmap.every(x=>x>=0),"physical gluing degree");
   must(g.g.length===count(modules,m=>m.g.g.length)&&g.wmap.length===P-links.length,"physical counts");
   const oriented=cutAudit.orient(b,g);
   const controlInterfaces=links.filter(([a])=>modules[a.id].meta.kind==="master").map(([a])=>pi[portWire(a)]);
   const controlInterfaceSet=new Set(controlInterfaces);
   must(controlInterfaces.length===controlInterfaceSet.size,"distinct control ports");
   return {b,g,oriented,owners,modules,links:links.length,n,W,cut,schedule,controlInterfaces,controlInterfaceSet};
 }
 return glue;
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeGlue};
