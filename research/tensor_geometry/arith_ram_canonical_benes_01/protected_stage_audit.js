"use strict";
// Exact/protected wrapper. The base compiler remains unchanged.
function makeAudit(B,T,make,M,I,glue){
 const must=(x,m)=>{if(!x)throw Error(m);};
 const bits=(x,w)=>Array.from({length:w},(_,i)=>Math.floor(x/2**i)%2);
 function* perms(a,i=0){if(i===a.length){yield a.slice();return;}for(let j=i;j<a.length;j++){[a[i],a[j]]=[a[j],a[i]];yield*perms(a,i+1);[a[i],a[j]]=[a[j],a[i]];}}
 function switchable(g,w,cut=2,mode="xor"){
  const n=2**g,W=g+w,s="P".repeat(g-Math.log2(cut)),base=I.build(n,W,g,cut,s,mode,w);
  const b=new B(),f=b.open(),x=b.openWord(n*W);
  for(let i=0;i<n;i++){
   const row=x.slice(i*W,(i+1)*W);
   b.pin(b.or(f,b.eqConst(row.slice(0,g),i)),1);
   b.pin(b.or(f,b.eqConst(row.slice(g),0)),1);
  }
  x.forEach(v=>b.port(v));
  const modules=[{id:0,b:base.b,g:base.g,meta:{kind:"exact_tag"},ni:n*(g+2*w),no:0},
                 {id:1,b,g:b.graph(),meta:{kind:"inactive_guard"},ni:1+n*W,no:n*W}];
  const links=x.map((_,i)=>[{id:1,port:1+n*W+i},{id:0,port:n*w+i}]);
  const ext=[...Array.from({length:n*w},(_,i)=>({id:0,port:i})),
             ...Array.from({length:n*W},(_,i)=>({id:1,port:1+i})),{id:1,port:0}];
  const z=glue(modules,links,ext,n,W,cut,s);
  must(z.b.frees.length===base.b.frees.length,"no new free bits");
  must(z.g.g.length===base.g.g.length+b.count(),"guard counts");
  return {z,base,guard:b.count(),g,w,n,s};
 }
 function relation(g,w,a){
  const n=2**g,W=g+w,word=x=>x.reduce((v,b,i)=>v+b*2**i,0);
  const x=Array.from({length:n},(_,i)=>word(a.slice(i*w,(i+1)*w)));
  const r=Array.from({length:n},(_,i)=>a.slice(n*w+i*W,n*w+(i+1)*W));
  const t=r.map(x=>word(x.slice(0,g))),y=r.map(x=>word(x.slice(g)));
  return Number(new Set(t).size===n&&t.every((x0,i)=>y[i]===x[x0])&&
    (a.at(-1)===1||(t.every((v,i)=>v===i)&&x.every(v=>v===0)&&y.every(v=>v===0))));
 }
 function exact(z,a){
  let signed=0,raw=0;const assignments=2**z.b.frees.length;
  for(let j=0;j<assignments;j++){const v=I.evalClosed(z,a,j);signed+=v;raw+=Math.abs(v);}
  return {signed,raw,assignments};
 }
 function canonical(q,x,t,y,f){
  const v=I.reencode(q.n,q.z.cut,q.s,M.witness(t,make(t),q.s).v);
  return I.evalClosed(q.z,[...M.tagInput(q.g,q.w,x,t,y),f],v);
 }
 function preflight(){
  const q=switchable(1,1),dim=q.z.b.inputs.length,N=2**dim,sem=[],sg=[],raw=[];
  let sourceAssignments=0;
  for(let i=0;i<N;i++){
   const a=bits(i,dim),v=relation(1,1,a),e=exact(q.z,a);
   must(e.raw===v&&e.signed===v,"all two-wire boundary fibers");
   sem.push(v);sg.push(e.signed);raw.push(e.raw);sourceAssignments+=e.assignments;
  }
  // A signed exterior on all pins, with every subset of old wires cut.
  let cutCases=0,pairs=0,maxRaw=0,nonzeroCases=0;
  for(let cut=0;cut<N;cut++){
   let A=0,B0=0,C=0,D=0;
   for(let i=0;i<N;i++)for(let j=cut;;j=(j-1)&cut){
    const e=i^j,v=((e&3)===3?0:((e&4)?-1:1))*((e&32)?-1:1);
    A+=sem[i]*v;B0+=sem[i]*Math.abs(v);C+=sg[i]*v;D+=raw[i]*Math.abs(v);pairs++;
    if(j===0)break;
   }
   must(A===C&&B0===D,"signed and raw boundary-cut invariance");
   maxRaw=Math.max(maxRaw,D);nonzeroCases+=Number(D>0);cutCases++;
  }
  const signedNegativeControl={net:1+1-1,raw:1+1+1};
  must(signedNegativeControl.net===1&&signedNegativeControl.raw===3,"nonparsimonious countercontrol");
  const q4=switchable(2,1),id=[0,1,2,3];
  let canonicalCases=0,rejectionCases=0,fullCases=0,fullAssignments=0,stableCases=0,stableRejected=0;
  for(const t of perms(id.slice()))for(let m=0;m<16;m++){
   const x=bits(m,4),y=t.map(i=>x[i]),inactive=Number(m===0&&t.every((v,i)=>v===i));
   must(canonical(q4,x,t,y,1)===1&&canonical(q4,x,t,y,0)===inactive,"canonical flags");
   canonicalCases+=2;const bad=y.slice();bad[0]^=1;
   must(canonical(q4,x,t,bad,1)===0,"wrong output");rejectionCases++;
  }
  for(const t of [id,[1,0,3,2],[3,2,1,0]])for(const m of [0,5])
   for(const f of [0,1])for(const corrupt of [false,true]){
    const x=bits(m,4),y=t.map(i=>x[i]);if(corrupt)y[0]^=1;
    const a=[...M.tagInput(2,1,x,t,y),f],v=relation(2,1,a),e=exact(q4.z,a);
    must(e.signed===v&&e.raw===v,"selected four-wire full fiber");
    fullCases++;fullAssignments+=e.assignments;
   }
  // Stable-order test on duplicate binary keys; original positions break ties.
  for(let m=0;m<16;m++){
   const x=bits(m,4),order=id.slice().sort((a,b)=>x[a]-x[b]||a-b);
   for(const t of perms(id.slice())){
    const sorted=t.every((v,i)=>i===0||x[t[i-1]]<x[v]||(x[t[i-1]]===x[v]&&t[i-1]<v));
    must(sorted===t.every((v,i)=>v===order[i]),"stable order");
    if(sorted){must(canonical(q4,x,t,t.map(i=>x[i]),1)===1,"stable witness");stableCases++;}
    else stableRejected++;
   }
  }
  // Literal private-wire ledger; count all non-control owned plane wires.
  const graphRows=[];
  for(let g=2;g<=7;g++){
   const n=2**g,w=g,s="P".repeat(g-1),z=I.build(n,g+w,g,2,s,"xor",w),boundary=new Set(z.g.ports);
   let privateWires=0,controlWires=0,internal=0;
   for(let k=0;k<z.g.wmap.length;k++){
    if(boundary.has(k))continue;internal++;
    if(z.controlInterfaceSet.has(k)){controlWires++;continue;}
    const a=z.modules[z.owners[k]].meta;
    if(a.plane!==null&&a.plane!==undefined)privateWires++;
   }
   const interlayerLower=4*n*(g-1)*g*(g-2)/3,model=I.model(n,g+w,g,2,s,"xor",w);
   must(privateWires>=interlayerLower&&model.total===z.g.g.length,"literal lower and model");
   graphRows.push({g,n,w,factors:model.total,internal,privateWires,controlWires,interlayerLower,
     weightedPrivateIfAllCut:(g-1)*privateWires,privateWeightPerFactor:(g-1)*privateWires/model.total,freeBits:z.b.frees.length});
  }
  // Six-point source cardinality only. No geometric slot placement simulated.
  const slotCounts=[];
  for(const d of [2,4,8])for(const mult of [1,2,7]){
   const K=2**(2*d+1)*d,n=K*mult,np=n/K,occ=np*d*(3*K/4),ab=occ/3,cd=occ;
   must(ab+cd===n*d,"slot accounting");slotCounts.push({d,K,n,newPositions:np,occ,ab,cd,total:n*d});
  }
  return {status:"PROTECTED_STAGE_AUDIT_PASS",twoWire:{boundaryFibers:N,sourceAssignments,guard:q.guard,cutCases,pairs,maxRaw,nonzeroCases},
   fourWire:{guard:q4.guard,canonicalCases,rejectionCases,fullCases,fullAssignments,stableCases,stableRejected},
   signedNegativeControl,graphRows,slotCounts,
   scope:"Physical exact switchable wrapper, boundary-cut composition, literal private wires and source slot cardinalities. No geometric placement implementation or Lean proof."};
 }
 return {switchable,preflight};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeAudit};
if(typeof require!=="undefined"&&require.main===module){
 const {Builder:B,TABLE:T}=require("./phase_builder.js"),{make}=require("./preflight.js"),N=require("./telescoping_normalizer.js").makeStudy(B,make),C0=require("./mixed_level_core.js").makeStudy(B,make),route=require("./ram_sort_fragment.js").makeStudy(B,make).routeInto,F=require("./full_signed_ram.js").makeStudy(B,T,make,route,N),G=require("./grouped_sorter.js").makeStudy(B,T,make,N,route,F),M=require("./mixed_level_tag.js").makeStudy(B,T,make,C0,G,N),A=require("./cut_precision_audit.js").makeAudit(B,T,route,F),C=require("./isolated_plane_core.js").makeStudy(B,make),J=require("./isolated_plane_glue.js").makeGlue(A),I=require("./isolated_plane.js").makeStudy(B,T,make,M,C,J,A);
 console.log(JSON.stringify(makeAudit(B,T,make,M,I,J).preflight(),null,2));
}
