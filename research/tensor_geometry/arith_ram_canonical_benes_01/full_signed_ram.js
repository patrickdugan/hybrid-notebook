"use strict";
// Full bounded signed RAM compiler, porting the pinned Python G2 step
// relation, ROM, seven slots, padding and sorted-memory consistency.
// Only the sort block changes between the matched arms.
function makeStudy(Builder,TABLE,wordMake,routeInto,normalizer){
 TABLE.SIGN_2BIT=[0,1,-1,0];
 const must=(v,m)=>{if(!v)throw Error(m);};
 const bits=(v,w)=>Array.from({length:w},(_,i)=>Math.floor(v/2**i)%2);
 const int=a=>a.reduce((s,v,i)=>s+v*2**i,0);
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const clone=x=>JSON.parse(JSON.stringify(x));
 const imply=(b,a,c)=>b.emit("IMPLIES",[a,c]);
 const weq=(b,a,c)=>a.forEach((x,i)=>b.eq(x,c[i]));
 const wor=(b,a)=>a.reduce((s,x)=>b.or(s,x),b.con(0));
 function add(b,a,c,sub=false){
   let carry=b.con(sub?1:0),out=[];
   for(let i=0;i<a.length;i++){
     const z=sub?b.not(c[i]):c[i],s=b.xor(a[i],z);out.push(b.xor(s,carry));
     if(i+1<a.length)carry=b.or(b.and(a[i],z),b.and(s,carry));
   }return out;
 }
 function lookup(b,idx,table){
   let cur=table;for(const s of idx){const next=[];for(let j=0;j<cur.length;j+=2)next.push(b.mux(s,cur[j],cur[j+1]));cur=next;}return cur[0];
 }
 function bitonic(b,rows,K,mode){
   const a=rows.slice(),n=a.length;
   for(let k=2;k<=n;k*=2)for(let j=k/2;j>=1;j/=2)for(let i=0;i<n;i++){
     const l=i^j;if(l<=i)continue;
     const x=a[i],y=a[l],s=(i&k)===0?b.gt(x.slice(0,K),y.slice(0,K)):b.gt(y.slice(0,K),x.slice(0,K));
     [a[i],a[l]]=b.swap(s,x,y,mode);
   }return a;
 }
 function layout(s,input){
   const W=s.W,M=2**W,p=s.program,cap=s.cap;
   must(Number.isInteger(W)&&W>=4&&W<=6&&Number.isInteger(cap)&&cap>=1&&cap<=32,"finite width/cap");
   must(p.length>0&&p.length%4===0&&p.length<M&&p.every(x=>Number.isInteger(x)&&x>=0&&x<M),"program");
   const open=s.open||[],ro=s.ro||{},fixed=s.fixed||{},addr=[...Object.keys(ro).map(Number),...open];
   must(new Set(open).size===open.length&&addr.every(x=>Number.isInteger(x)&&x>=p.length&&x<M),"ROM addresses");
   const roEnd=Math.max(p.length,...addr.map(x=>x+1)),mem=Array(M).fill(0);
   for(let i=0;i<p.length;i++)mem[i]=p[i];
   for(const [a,v] of Object.entries(ro)){must(Number.isInteger(v)&&v>=0&&v<M,"ro word");mem[+a]=v;}
   for(const [a,v] of Object.entries(fixed)){must(Number.isInteger(+a)&&+a>=roEnd&&+a<M&&Number.isInteger(v)&&v>=0&&v<M,"fixed word");mem[+a]=v;}
   if(input!==null)for(const a of open){must(Number.isInteger(input[a])&&input[a]>=0&&input[a]<M,"open word");mem[a]=input[a];}
   return {W,M,p,cap,open,roEnd,mem};
 }
 function compile(s,arm,cut=2,aux="none"){
   const {W,M,p,cap,open,roEnd,mem}=layout(s,null),b=new Builder(),C=(x)=>b.conWord(x,W),zero=C(0),one=C(1),two=C(2),three=C(3);
   const init=mem.map(v=>C(v));for(const a of open)init[a]=b.openWord(W);
   let n=1;while(n<7*cap)n*=2;const tb=Math.log2(n),K=tb+W+1,R=K+1+2*W;
   let pc=C(0),halted=b.con(0),pos=b.con(0),neg=b.con(0);
   const records=[],checkTags={read_only:[],opcode:[],shift:[],guess_width:[],pc:[]};let slot=0;
   const tagged=(name,a,c)=>{checkTags[name].push(b.g.length);imply(b,a,c);};
   function push(pad,addr,write,bef,aft){
     const key=[...b.conWord(slot++,tb),...b.mux(pad,addr,zero),pad];
     const pay=[b.anb(write,pad),...b.mux(pad,bef,zero),...b.mux(pad,aft,zero)];
     records.push([...key,...pay]);
   }
   for(let step=0;step<cap;step++){
     const active=b.not(halted),g=b.freeWord(W);
     tagged("pc",active,b.gt(C(p.length/4),pc));
     const base=[b.con(0),b.con(0),...pc.slice(0,W-2)],faddrs=[base,add(b,base,one),add(b,base,two),add(b,base,three)],fetch=[];
     for(const a of faddrs){
       const f=b.freeWord(W);weq(b,f,b.mux(halted,lookup(b,a,init),zero));push(halted,a,b.con(0),f,f);fetch.push(f);
     }
     const [op,a,d,c]=fetch,fl=Array.from({length:15},(_,i)=>b.and(active,b.eqConst(op,i)));
     const [H,SET,G,LOAD,STORE,ADD,JZ,JUMP,SIGN,SUB,XOR,AND,SHL,SHR,LT]=fl;
     tagged("opcode",active,wor(b,fl));
     const d0=b.eqConst(d,0),c0=b.eqConst(c,0);
     imply(b,H,b.and(b.gt(three,a),b.and(d0,c0)));
     for(const f of [SET,LOAD,STORE,JZ])imply(b,f,c0);
     for(const f of [JUMP,SIGN])imply(b,f,b.and(d0,c0));
     tagged("guess_width",G,b.and(b.gt(C(W+1),d),c0));
     for(let k=0;k<W;k++){const allowed=b.and(G,b.gt(d,C(k)));imply(b,b.not(allowed),b.not(g[k]));}
     const cLtW=b.gt(C(W),c);tagged("shift",SHL,cLtW);tagged("shift",SHR,cLtW);
     const r1a=b.or(STORE,b.or(JZ,SIGN)),r1b=wor(b,[LOAD,ADD,SUB,XOR,AND,SHL,SHR,LT]),use1=b.or(r1a,r1b);
     const a1=b.mux(r1a,d,a),v1=b.freeWord(W),pad1=b.not(use1);
     v1.forEach(x=>imply(b,pad1,b.not(x)));push(pad1,a1,b.con(0),v1,v1);
     const r2c=wor(b,[ADD,SUB,XOR,AND,LT]),use2=b.or(LOAD,b.or(STORE,r2c));
     const a2=b.mux(LOAD,b.mux(STORE,c,d),v1),v2=b.freeWord(W),pad2=b.not(use2);
     v2.forEach(x=>imply(b,pad2,b.not(x)));push(pad2,a2,b.con(0),v2,v2);
     const rAdd=add(b,v1,v2),rSub=add(b,v1,v2,true),rXor=v1.map((x,i)=>b.xor(x,v2[i])),rAnd=v1.map((x,i)=>b.and(x,v2[i]));
     const left=Array.from({length:M},(_,sh)=>sh<W?[...Array(sh).fill(b.con(0)),...v1.slice(0,W-sh)]:zero);
     const right=Array.from({length:M},(_,sh)=>sh<W?[...v1.slice(sh),...Array(sh).fill(b.con(0))]:zero);
     const rShl=lookup(b,c,left),rShr=lookup(b,c,right),rLt=[b.gt(v2,v1),...Array(W-1).fill(b.con(0))];
     const useW=wor(b,[SET,G,LOAD,STORE,ADD,SUB,XOR,AND,SHL,SHR,LT]),aw=b.mux(STORE,a,v1);
     let val=zero;for(const [f,x] of [[SET,d],[G,g],[LOAD,v2],[STORE,v2],[ADD,rAdd],[SUB,rSub],[XOR,rXor],[AND,rAnd],[SHL,rShl],[SHR,rShr],[LT,rLt]])val=b.mux(f,val,x);
     const before=b.freeWord(W),padW=b.not(useW);before.forEach(x=>imply(b,padW,b.not(x)));push(padW,aw,b.con(1),before,val);
     const pcInc=add(b,pc,one),r1z=b.eqConst(v1,0),take=b.and(JZ,r1z),stay=b.or(halted,b.or(H,SIGN));
     pc=b.mux(JUMP,b.mux(take,b.mux(stay,pcInc,pc),d),a);
     halted=b.or(halted,b.or(H,SIGN));
     const hp=b.and(H,b.eqConst(a,1)),hn=b.and(H,b.eqConst(a,2)),sp=b.and(SIGN,r1z),sn=b.and(SIGN,b.not(r1z));
     pos=b.or(pos,b.or(hp,sp));neg=b.or(neg,b.or(hn,sn));
   }
   while(slot<n)push(b.con(1),zero,b.con(0),zero,zero);
   const traceBits=b.frees.length,prefix=b.g.length,firstSortSignal=b.d.length;
   let sorted=arm==="telescope"?routeInto(b,records,cut,"xor"):bitonic(b,records,K,arm==="parent_mux"?"mux":"xor");
   if(arm==="telescope")for(let i=1;i<n;i++)b.pin(b.gt(sorted[i].slice(0,K),sorted[i-1].slice(0,K)),1);
   const routingBits=b.frees.length-traceBits,afterSort=b.g.length;
   const roWord=C(roEnd);
   for(let i=0;i<n;i++){
     const row=sorted[i],ai=row.slice(tb,tb+W),real=b.not(row[tb+W]),wi=row[K],bef=row.slice(K+1,K+1+W),aft=row.slice(K+1+W);
     // Parent W-bit ro_end is exact for all pinned fixtures. Handle an
     // all-read-only address space explicitly rather than wrapping M to 0.
     const addrLt=roEnd===M?b.con(1):b.gt(roWord,ai);
     tagged("read_only",b.and(real,wi),b.not(addrLt));imply(b,b.and(real,b.not(wi)),b.wordEq(bef,aft));
     const initial=lookup(b,ai,init);
     if(i===0)imply(b,real,b.wordEq(bef,initial));
     else{
       const prev=sorted[i-1],same=b.wordEq(ai,prev.slice(tb,tb+W)),expected=b.mux(same,initial,prev.slice(K+1+W));
       imply(b,real,b.wordEq(bef,expected));
     }
   }
   b.emit("SIGN_2BIT",[pos,neg]);
   if(aux!=="none"){
     const x=b.free();
     if(aux==="pinned")b.pin(x,0);else if(aux==="asymmetric")imply(b,b.not(pos),b.not(x));
   }
   const graph=b.graph();
   must(traceBits===8*W*cap&&b.inputs.length===open.length*W,"source layout");
   return {b,graph,records,sorted,traceBits,routingBits,prefix,firstSortSignal,afterSort,n,W,K,R,tb,arm,cut,aux,checkTags,
     stats:{gates:graph.g.length,wires:graph.wmap.length,open_pins:graph.ports.length,trace_free_bits:traceBits,routing_free_bits:routingBits,total_free_bits:b.frees.length,padded_slots:n,record_bits:R,key_bits:K}};
 }
 // Independent operational semantics; trace-source words are emitted in
 // the parent G2 order g, four fetches, r1, r2, write-before.
 // DFS enumerates every legal program guess path, not tensor auxiliaries.
 function enumerate(s,input,{allowIllegalWrite=false}={}){
   const {W,M,p,cap,roEnd,mem}=layout(s,input),out=[];
   function dfs(step,pc,halt,sign,m,words,legal=true){
     if(step===cap){out.push({legal,sign:halt?sign:0,words});return;}
     if(halt){dfs(step+1,pc,true,sign,m,[...words,...Array(8).fill(0)],legal);return;}
     if(pc<0||pc>=p.length/4)return;
     const f=m.slice(4*pc,4*pc+4),[op,a,b,c]=f;
     if(op>14||op===0&&(a>2||b||c)||[1,2,3,4,6].includes(op)&&c||[7,8].includes(op)&&(b||c)||op===2&&b>W||[12,13].includes(op)&&c>=W)return;
     for(let g=0;g<(op===2?2**b:1);g++){
       const t=m.slice();let x=0,y=0,wb=0,pc1=pc+1,h=false,sg=0,dst=null,val=0;
       switch(op){
         case 0:h=true;sg=[0,1,-1][a];pc1=pc;break;
         case 1:dst=a;val=b;break;
         case 2:dst=a;val=g;break;
         case 3:x=t[b];y=t[x];dst=a;val=y;break;
         case 4:x=t[a];y=t[b];dst=x;val=y;break;
         case 5:x=t[b];y=t[c];dst=a;val=(x+y)%M;break;
         case 6:x=t[a];if(x===0)pc1=b;break;
         case 7:pc1=a;break;
         case 8:x=t[a];h=true;sg=x===0?1:-1;pc1=pc;break;
         case 9:x=t[b];y=t[c];dst=a;val=(x-y+M)%M;break;
         case 10:x=t[b];y=t[c];dst=a;val=x^y;break;
         case 11:x=t[b];y=t[c];dst=a;val=x&y;break;
         case 12:x=t[b];dst=a;val=(x*2**c)%M;break;
         case 13:x=t[b];dst=a;val=Math.floor(x/2**c);break;
         case 14:x=t[b];y=t[c];dst=a;val=x<y?1:0;break;
       }
       let ok=legal;
       if(dst!==null){
         wb=t[dst];if(dst<roEnd){if(!allowIllegalWrite)continue;ok=false;}
         t[dst]=val;
       }
       dfs(step+1,pc1,h,sg,t,[...words,g,...f,x,y,wb],ok);
     }
   }dfs(0,0,false,0,mem,[]);return out;
 }
 function inbits(s,input){return (s.open||[]).flatMap(a=>bits(input[a],s.W));}
 function traceBits(z,words){return words.flatMap(x=>bits(x,z.W));}
 // Evaluate the deterministic chronological prefix, ignoring assertions.
 // This supplies actual keys for even malformed source assignments.
 function prefixValues(z,input,trace){
   const v=Array(z.firstSortSignal).fill(-1);
   z.b.inputs.forEach((x,i)=>v[x]=input[i]);z.b.frees.slice(0,z.traceBits).forEach((x,i)=>v[x]=trace[i]);
   for(let i=0;i<z.prefix;i++){const g=z.b.g[i];if(!g.gen)continue;
     const out=g.a.at(-1);let k=0;for(let j=0;j<g.a.length-1;j++){must(v[g.a[j]]>=0,"prefix input");k|=v[g.a[j]]<<j;}
     const t=TABLE[g.kind],q=t[k]===1?0:1;must(t[k+(q<<(g.a.length-1))]===1,"prefix generator");v[out]=q;
   }return z.records.map(row=>row.map(x=>v[x]));
 }
 function desired(z,input,trace){
   const rows=prefixValues(z,input,trace),idx=Array.from({length:z.n},(_,i)=>i);
   const keys=rows.map(a=>int(a.slice(0,z.K)));must(new Set(keys).size===z.n,"timestamp uniqueness");
   idx.sort((i,j)=>keys[i]-keys[j]);const p=Array(z.n);idx.forEach((i,j)=>p[i]=j);return {p,rows};
 }
 function evalCanonical(z,s,input,words,choice=()=>[0,0],aux=[]){
   const x=inbits(s,input),t=traceBits(z,words);let rv=[];
   if(z.arm==="telescope"){
     const {p}=desired(z,x,t),c=wordMake(p),w=normalizer.witness(p,c,z.cut,"tel",choice);rv=w.v;
     must(rv.length===z.routingBits,"sort source layout");
   }
   return z.b.evaluate(x,[...t,...rv,...aux],z.graph);
 }
 // Exhaustively enumerate only switch vectors realizing p, and only
 // label assignments satisfying the local component predicates. All
 // other routing assignments have zero weight by the strict key pins,
 // equality of transported labels, and local range/orientation checks.
 function* support(p,cut){
   if(p.length<=cut){yield {v:normalizer.witness(p,wordMake(p),cut,"tel",()=>[0,0]).v,w:1};return;}
   const h=p.length/2,w=Math.log2(h);
   must(h<=8,"support enum bounded");
   for(let a=0;a<2**h;a++){
     const P=[],Q=[],last=Array(h),sw=bits(a,h);
     for(let i=0;i<h;i++){const t=p[2*i+sw[i]],u=p[2*i+1-sw[i]];P.push(t>>1);Q.push(u>>1);last[t>>1]=t&1;}
     if(new Set(P).size!==h||new Set(Q).size!==h)continue;
     const inv=Array(h),roots=Array(h).fill(-1),mins=[];Q.forEach((q,i)=>inv[q]=i);
     for(let i=0;i<h;i++)if(roots[i]===-1){mins.push(i);let j=i;do{roots[j]=i;j=inv[P[j]];}while(j!==i);}
     const choices=Array(h).fill(0);
     function* labels(k,z){
       if(k===mins.length){const head=[];for(let i=0;i<h;i++)head.push(sw[i],...bits(choices[roots[i]],w));yield {head,w:z};return;}
       const m=mins[k];for(let r=0;r<=m;r++)if(r<m||sw[m]===m%2){choices[m]=r;yield*labels(k+1,z*(r%2?-1:1));}
     }
     for(const l of labels(0,1))for(const x of support(P,cut))for(const y of support(Q,cut))yield {v:[...l.head,...x.v,...y.v,...last],w:l.w*x.w*y.w};
   }
 }
 function capOneExact(s,input){
   const z=compile(s,"telescope",2),x=inbits(s,input),f=s.program.slice(0,4);
   must(s.cap===1&&[0,8].includes(f[0]),"cap one exact scope");
   // The ROM equality and unused-source pins force g, fetches, r2 and
   // write-before. SIGN's r1 is the only remaining original source word.
   const vals=f[0]===8?Array.from({length:2**s.W},(_,i)=>i):[0];
   let total=0,pos=0,neg=0,zero=0,supportCount=0,routeCases=[];
   for(const val of vals){
     const t=traceBits(z,[0,...f,val,0,0]),{p}=desired(z,x,t);
     let mass=0,weight=0,count=0;
     for(const v of support(p,2)){
       const q=z.b.evaluate(x,[...t,...v.v],z.graph);
       total+=q;weight+=v.w;mass+=Math.abs(q);count++;supportCount++;
       if(q===1)pos++;if(q===-1)neg++;if(q===0)zero++;
     }
     must(weight===1,"support projection");
     routeCases.push({r1:val,support_assignments:count,nonzero_mass:mass});
   }
   const expected=enumerate(s,input).reduce((a,x)=>a+x.sign,0);must(total===expected,"exact cap one");
   return {name:s.name,input,exact_contraction:total,expected,original_source_candidates:vals.length,support_assignments:supportCount,positive:pos,negative:neg,zero,routeCases,gates:z.stats.gates,
     exhaustive_scope:"All nonzero-capable free-source assignments after proven ROM/pad/routing support restrictions; exact physical tensor evaluation."};
 }
 function preflight(fixture){
   const rows=[],mutations=[];let sourceChecks=0,counts=0,gateMatch=0,wordMatches=0,cancelCases=0;
   for(const s of fixture.specs){
     const arms={parent_mux:compile(s,"parent_mux"),bitonic_xor:compile(s,"bitonic_xor"),signed:compile(s,"telescope",2),hybrid:compile(s,"telescope",Math.min(16,2**Math.ceil(Math.log2(7*s.cap))))};
     const hist={};for(const g of arms.parent_mux.graph.g)hist[g.kind]=(hist[g.kind]||0)+1;
     const kinds=Object.keys(s.parent.gate_counts),histMatch=kinds.length===Object.keys(hist).length&&kinds.every(k=>hist[k]===s.parent.gate_counts[k]);
     const matched=arms.parent_mux.stats.gates===s.parent.num_gates&&arms.parent_mux.stats.wires===s.parent.num_wires;
     must(matched&&histMatch,"exact pinned parent structural calibration "+s.name);
     // Do not quietly treat a gate-count difference as a semantic mismatch.
     if(matched)gateMatch++;
     const evals=[];
     for(const {input,expected} of s.cases){
       const paths=enumerate(s,input),want=paths.reduce((a,x)=>a+x.sign,0);must(want===expected,"pinned G2 result "+s.name);wordMatches++;
       const totals={};for(const [k,z] of Object.entries(arms)){
         let sum=0;
         for(const p of paths){const q=evalCanonical(z,s,input,p.words);must(q===p.sign,"literal canonical path "+s.name+":"+k);sum+=q;sourceChecks++;}
         must(sum===expected,"canonical-section sum");totals[k]=sum;
       }
       // The signed fiber sum follows the separately proved pointwise
       // sorter identity. The numbers above evaluate canonical-section
       // representatives, not a generic full-network contraction.
       counts++;
       if(paths.some(x=>x.sign>0)&&paths.some(x=>x.sign<0)&&want===0)cancelCases++;
       // Actual illegal code writes must be rejected, even though the
       // interpreter omits them from legal paths.
       for(const q of enumerate(s,input,{allowIllegalWrite:true}).filter(q=>!q.legal)){
         for(const [k,z] of Object.entries(arms)){must(evalCanonical(z,s,input,q.words)===0,"illegal write");mutations.push({program:s.name,arm:k,kind:"read_only_write"});}
       }
       const p=paths.find(q=>q.sign!==0);
       if(p&&evals.length===0){
         const edits=[{i:0,kind:"unused_guess"},{i:1,kind:"fetch"}];
         // First instruction may GUESS. Flip a disallowed upper guess bit,
         // which every fixture excludes, including non-GUESS steps.
         for(const e of edits){const w=p.words.slice();w[e.i]^=e.i===0?8:1;
           for(const [k,z] of Object.entries(arms)){must(evalCanonical(z,s,input,w)===0,"source mutation "+s.name+":"+e.kind);mutations.push({program:s.name,arm:k,kind:e.kind});}}
       }
       evals.push({input,expected,legal_paths:paths.length,signs:paths.map(x=>x.sign),canonical_section_totals:totals});
     }
     rows.push({name:s.name,cap:s.cap,gate_count_matches_parent:matched,gate_histogram_matches_parent:histMatch,pinned_parent:{gates:s.parent.num_gates,wires:s.parent.num_wires},arms:Object.fromEntries(Object.entries(arms).map(([k,z])=>[k,z.stats])),evals});
   }
   // Add explicit stale-read, stale-before and post-halt padding
   // mutations using a path with a real write and a later dependent read.
   const s={name:"set_sign_padding",program:[1,13,5,0,8,13,0,0],W:4,cap:3,open:[],ro:{},fixed:{}},z=compile(s,"telescope",4),p=enumerate(s,{})[0];
   must(evalCanonical(z,s,{},p.words)===-1,"extra path");
   for(const [i,kind] of [[7,"wrong_write_before"],[8+5,"stale_read"],[16+1,"post_halt_fetch"],[16+5,"post_halt_read"],[16,"post_halt_guess"]]){
     const a=p.words.slice();a[i]^=1;must(evalCanonical(z,s,{},a)===0,"extra mutation "+kind);mutations.push({program:s.name,arm:"signed",kind});
   }
   // Explicit invalid opcode, bad jump, cap exhaustion, all-address ROM
   // (ro_end=M) and invalid argument checks in the actual circuit.
   const bad=[
     {name:"illegal_opcode",program:[15,0,0,0],words:[0,15,0,0,0,0,0,0]},
     {name:"invalid_halt",program:[0,3,0,0],words:[0,0,3,0,0,0,0,0]},
     {name:"invalid_shift",program:[12,13,12,4],words:[0,12,13,12,4,0,0,0]},
     {name:"illegal_guess_width",program:[2,13,5,0],words:[0,2,13,5,0,0,0,0]},
     {name:"all_rom_write",program:[1,15,1,0],ro:{15:0},words:[0,1,15,1,0,0,0,0]}
   ];
   for(const q of bad){const s={...q,W:4,cap:1,open:[],ro:q.ro||{},fixed:{}},z=compile(s,"telescope",2);
     must(evalCanonical(z,s,{},q.words)===0,"bad program "+q.name);mutations.push({program:q.name,arm:"signed",kind:"invalid_program"});}
   const exact=[
     capOneExact({name:"halt_positive",program:[0,1,0,0],W:4,cap:1,open:[],ro:{},fixed:{}},{}),
     capOneExact({name:"sign_reads_code",program:[8,0,0,0],W:4,cap:1,open:[],ro:{},fixed:{}},{})
   ];
   // Controlled multiplicity: exact signed compiler still exposes the
   // distinction between free and pinned auxiliary variables.
   const sp=fixture.specs.find(s=>s.name==="guess2_sub_cmplt_cancel"),inp={12:2},paths=enumerate(sp,inp),aux={};
   for(const kind of ["none","free","pinned","asymmetric"]){
     const z=compile(sp,"telescope",4,kind);let sum=0;
     for(const p of paths){for(const bit of kind==="none"?[null]:[0,1])sum+=evalCanonical(z,sp,inp,p.words,()=>[0,0],bit===null?[]:[bit]);}
     aux[kind]=sum;
   }must(eq(aux,{none:0,free:0,pinned:0,asymmetric:2}),"asymmetric multiplicity");
   return {status:"FULL_SIGNED_RAM_PORT_PASS",programs:rows.length,pinned_program_input_matches:wordMatches,parent_gate_and_wire_exact_matches:gateMatch,canonical_section_program_input_checks:counts,physical_canonical_path_controls:sourceChecks,zero_cancellation_cases:cancelCases,rows,mutations,complete_cap_one_contractions:exact,aux,
    scope:"Full finite JS port of pinned Python G2 compiler; parent Python not modified or executed here. Exact support-pruned full physical contractions for two cap-one programs. Larger corpus counts use exhaustive legal guess paths and canonical physical representatives plus the pointwise sorter theorem; no generic full tensor contraction claimed."};
 }
 return {compile,enumerate,desired,evalCanonical,preflight,support,inbits,traceBits};
}
if(typeof module!=="undefined"&&module.exports)module.exports={makeStudy};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){
 const fs=require("fs"),{Builder,TABLE}=require("./phase_builder.js"),{make}=require("./preflight.js"),n=require("./telescoping_normalizer.js").makeStudy(Builder,make),route=require("./ram_sort_fragment.js").makeStudy(Builder,make).routeInto;
 console.log(JSON.stringify(makeStudy(Builder,TABLE,make,route,n).preflight(JSON.parse(fs.readFileSync(__dirname+"/RAM_G2_FIXTURE.json","utf8"))),null,2));
}
