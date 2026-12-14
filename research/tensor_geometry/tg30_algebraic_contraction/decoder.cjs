"use strict";
function campaign() {
  const assert=(v,m="assertion failed")=>{if(!v)throw Error(m)}, bit=i=>1n<<BigInt(i), range=n=>Array.from({length:n},(_,i)=>i);
  function pop(v){let n=0;while(v){let x=Number(v&0xffffffffn)>>>0;x=x-((x>>>1)&0x55555555);x=(x&0x33333333)+((x>>>2)&0x33333333);n+=(((((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>0)>>>24);v>>=32n}return n}
  const mod=x=>((x%4)+4)%4, phase=g=>mod(g.r-pop(g.x&g.z)), unit=()=>({x:0n,z:0n,r:0});
  const mul=(a,b)=>({x:a.x^b.x,z:a.z^b.z,r:mod(a.r+b.r+2*(pop(a.z&b.x)%2))});
  const same=(a,b)=>a.x===b.x&&a.z===b.z&&a.r===b.r, lab=(g,n)=>g.x|(g.z<<BigInt(n));
  const word=(g,n)=>[phase(g),range(n).map(i=>"IXZY"[Number(Boolean(g.x&bit(i)))+2*Number(Boolean(g.z&bit(i)))]).join("")];
  function fromWord(h,s){let x=0n,z=0n;for(let i=0;i<s.length;i++){let c="IXZY".indexOf(s[i]);assert(c>=0);if(c&1)x|=bit(i);if(c&2)z|=bit(i)}return {x,z,r:mod(h+pop(x&z))}}
  const restrict=(g,A)=>({x:g.x&A,z:g.z&A,r:pop(g.x&g.z&A)%4});
  function seed(s){let x=s>>>0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0}}
  const lead=v=>v.toString(2).length-1;
  function basis(vs){let p=new Map();for(let v of vs){while(v){let i=lead(v);if(p.has(i))v^=p.get(i);else{p.set(i,v);break}}}return [...p.values()]}
  function kernel(columns){let p=new Map(),out=[];for(let j=0;j<columns.length;j++){let v=columns[j],m=bit(j);while(v){let i=lead(v);if(!p.has(i)){p.set(i,[v,m]);break}let a=p.get(i);v^=a[0];m^=a[1]}if(!v)out.push(m)}return out}
  // Row tags record the part of a reduction contributed by the inside kernel.
  function reducer(inside,outside=[]){let p=new Map();for(let [xs,tagged] of [[inside,true],[outside,false]])for(let v of xs){let t=tagged?v:0n;while(v){let i=lead(v);if(!p.has(i)){p.set(i,[v,t]);break}let a=p.get(i);v^=a[0];t^=a[1]}}
    let rows=[...p.entries()].sort((a,b)=>b[0]-a[0]).map(([i,[v,t]])=>[bit(i),v,t]);
    return {p,reduce(v){let tag=0n;for(let [b,a,t] of rows)if(v&b){v^=a;tag^=t}return [v,tag]}}
  }
  function span(bs){let a=[0n];for(let b of bs){let k=a.length;for(let i=0;i<k;i++)a.push(a[i]^b)}return a}
  function tree(xs){if(xs.length===1)return xs[0];let j=xs.length>>1;return [tree(xs.slice(0,j)),tree(xs.slice(j))]}
  function graphCode(n,kind,rng,missing=[]){let z=range(n).map(()=>0n);for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(kind==="path"?j===i+1:kind==="complete"?true:kind==="empty"?false:Boolean(rng()&1)){z[i]|=bit(j);z[j]|=bit(i)}
    return z.flatMap((v,i)=>missing.includes(i)?[]:[{x:bit(i),z:v,r:2*Number(i%3===0)}])}
  function scramble(gs,rng,kind){let a=gs.slice();if(kind==="star"){for(let i=1;i<a.length;i++)a[i]=mul(a[0],a[i])}else if(a.length>1)for(let i=0;i<5*a.length;i++){let j=rng()%a.length,k=rng()%a.length;if(j!==k)a[j]=mul(a[j],a[k])}return a}
  function localCliff(g,H,S){let a={x:(g.x&~H)|(g.z&H),z:(g.z&~H)|(g.x&H),r:mod(g.r+2*pop(g.x&g.z&H))};return {x:a.x,z:a.z^(a.x&S),r:mod(a.r+pop(a.x&S))}}
  function prepare(gs,n,T){
    let k=gs.length,all=bit(n)-1n,cols=gs.map(g=>lab(g,n));assert(basis(cols).length===k,"dependent generators");
    for(let i=0;i<k;i++){assert((gs[i].x|gs[i].z)<=all&&phase(gs[i])%2===0,"invalid signed stabilizer");for(let j=0;j<i;j++)assert(same(mul(gs[i],gs[j]),mul(gs[j],gs[i])),"noncommuting stabilizers")}
    let nodes=[],width=0,joinWidth=0,leafWidth=0;
    function visit(t){let L=null,R=null,A;if(Number.isInteger(t)){assert(t>=0&&t<n);A=bit(t)}else{assert(Array.isArray(t)&&t.length===2);L=visit(t[0]);R=visit(t[1]);assert(!(L.A&R.A),"duplicate wire");A=L.A|R.A}
      let B=all^A,ma=A|(A<<BigInt(n)),mb=B|(B<<BigInt(n)),ka=kernel(cols.map(v=>v&mb)),kb=kernel(cols.map(v=>v&ma)),split=reducer(ka,kb);
      assert(split.p.size===ka.length+kb.length);
      let qb=range(k).filter(i=>!split.p.has(i)).map(bit),qwidth=qb.length;assert(qwidth===k-ka.length-kb.length);width=Math.max(width,qwidth);
      let delta=[];if(L){let red=reducer([...L.ka,...R.ka]);delta=basis(ka.map(v=>red.reduce(v)[0]));assert(delta.length===ka.length-L.ka.length-R.ka.length);let jw=qwidth+delta.length;assert(jw<=L.qb.length+R.qb.length&&jw<=qwidth+L.qb.length&&jw<=qwidth+R.qb.length,"join dimension bound");joinWidth=Math.max(joinWidth,jw)}else{assert(ka.length<=1,"isotropic leaf");leafWidth=Math.max(leafWidth,qwidth+ka.length)}
      let node={A,L,R,ka,kb,split,qb,delta};nodes.push(node);return node
    }
    let root=visit(T);assert(root.A===all&&root.qb.length===0&&root.ka.length===k&&nodes.length===2*n-1,"tree");
    return {gs,n,root,nodes,width,joinWidth,leafWidth}
  }
  function dist(a,b){if(a===b)return 0;return {"AB":3,"AC":4,"BC":5}[[a,b].sort().join("")]}
  function ledger(g,n,site,sites){let h=phase(g);assert(!(h%2));let k=pop(g.x|g.z),y=pop(g.x&g.z),b=pop(g.x)+y,neg=h/2;if(!k&&!neg)return [0,0,0,0,0];let w,d,flag;if(!k){w=1;d=5;flag=5}else{w=2*b+2*k-1+2*neg;d=w+4*(k-1)+6;flag=7}let ds=sites.map(s=>dist(site,s));d+=Math.max(...ds);return [w,n*d+flag,d,0,ds.reduce((a,b)=>a+b,0)]}
  const score=(v,prices)=>v.reduce((s,x,i)=>s+x*prices[i],0);
  function localCost(g,n,allowed,prices){if((g.x|g.z)&~allowed)return null;let k=pop(g.x|g.z),b=pop(g.x)+pop(g.x&g.z),d=n*prices[1]+prices[2];return prices[0]*(2*b+2*k)+d*(2*b+6*k)}
  function offset(h,k,n,site,sites,prices){let neg=h/2,w=prices[0],v=prices[1],d=n*v+prices[2],ds=sites.map(s=>dist(site,s)),notice=Math.max(...ds),comm=prices[4]*ds.reduce((a,b)=>a+b,0);return k?w*(-1+2*neg)+d*(1+2*neg+notice)+7*v+comm:neg?w+d*(5+notice)+5*v+comm:0}
  function decoder(pre,p,loc,site,sites,prices,opts={}){
    let {gs,n,root,nodes,width,joinWidth,leafWidth}=pre;assert(loc.length===n&&sites.includes(site)&&[...loc].every(s=>sites.includes(s))&&prices.length===5&&prices.every(v=>Number.isSafeInteger(v)&&v>=0));assert(phase(p)%2===0&&p.x>=0n&&p.z>=0n&&(p.x|p.z)<bit(n));assert(sites.length===new Set(sites).size&&sites.every(s=>['A','B','C'].includes(s)));assert(Number.isSafeInteger(score([6*n+1,n*(10*n+8)+7,10*n+8,0,15],prices)), 'UNSAFE_INTEGER_LEDGER');
    if(width>(opts.stateCap??10)||Math.max(joinWidth,leafWidth)>(opts.joinCap??14))return {blocked:"QUOTIENT_WIDTH_CAP",width,joinWidth,leafWidth};
    let allowed=range(n).reduce((a,i)=>loc[i]===site?a|bit(i):a,0n),memo=new Map([[0n,unit()]]),gb=range(gs.length).map(bit),tables=new Map(),qcount=0,jcount=0,leafCount=0,entries=0,peak=0,cells=0;
    function stabilizer(a){if(memo.has(a))return memo.get(a);let g=unit();for(let i=0;i<gs.length;i++)if(a&gb[i])g=mul(g,gs[i]);memo.set(a,g);return g}
    function D(node,q){let g=stabilizer(q);return restrict({x:p.x^g.x,z:p.z^g.z},node.A)}
    function W(node,q,a){let g=stabilizer(a);assert(!((g.x|g.z)&~node.A),"internal support");return mul(D(node,q),g)}
    function keep(row,h,k,c,a){let key=h*2+k,old=row.get(key);if(!old||c<old.cost||(c===old.cost&&a<old.a))row.set(key,{cost:c,a})}
    function direct(node,q){let row=new Map();for(let a of span(node.ka)){let g=W(node,q,a),c=localCost(g,n,allowed,prices);if(c!==null)keep(row,phase(g),Number(Boolean(g.x|g.z)),c,a)}return row}
    for(let node of nodes){let tab=new Map(),qs=span(node.qb);qcount+=qs.length;let nodeEntries=0;
      if(!node.L){for(let q of qs){leafCount+=2**node.ka.length;tab.set(q,direct(node,q))}}
      else{let lt=tables.get(node.L),rt=tables.get(node.R),ds=span(node.delta);for(let q of qs){let row=new Map();for(let a0 of ds){jcount++;let c=q^a0,[l,b0]=node.L.split.reduce(c),[r,c0]=node.R.split.reduce(c),lhs=W(node,q,a0),rhs=mul(W(node.L,l,b0),W(node.R,r,c0));assert(lhs.x===rhs.x&&lhs.z===rhs.z,"join labels");let shift=mod(lhs.r-rhs.r),lr=lt.get(l),rr=rt.get(r);assert(lr&&rr,"missing quotient state");for(let [lk,lv] of lr)for(let [rk,rv] of rr){let h=mod((lk>>1)+(rk>>1)+shift),k=(lk|rk)&1,a=a0^b0^c0^lv.a^rv.a;keep(row,h,k,lv.cost+rv.cost,a)}}tab.set(q,row)}}
      if(opts.checkCells){for(let [q,row] of tab){let truth=direct(node,q);assert(row.size===truth.size,"cell domain mismatch");for(let [key,v] of row){assert(truth.has(key)&&truth.get(key).cost===v.cost,"cell cost mismatch");let g=W(node,q,v.a);assert(phase(g)*2+Number(Boolean(g.x|g.z))===key&&localCost(g,n,allowed,prices)===v.cost,"cell witness");cells++}}}
      for(let row of tab.values())nodeEntries+=row.size;entries+=nodeEntries;peak=Math.max(peak,nodeEntries);tables.set(node,tab);if(node.L){tables.delete(node.L);tables.delete(node.R)}
    }
    let best=null;for(let [key,v] of tables.get(root).get(0n)){let h=mod((key>>1)+phase(p)),k=key&1;if(h%2)continue;let g=mul(p,stabilizer(v.a));assert(phase(g)===h&&Number(Boolean(g.x|g.z))===k&&!((g.x|g.z)&~allowed),"root witness");let vec=ledger(g,n,site,sites),cost=score(vec,prices);assert(cost===v.cost+offset(h,k,n,site,sites,prices),"physical ledger");if(!best||cost<best.cost)best={cost,pauli:word(g,n),ledger:vec,coefficients:v.a.toString(16)}}
    return {width,joinWidth,leafWidth,quotientStates:qcount,joinTuples:jcount,leafTuples:leafCount,totalEntries:entries,peakNodeEntries:peak,checkedCells:cells,best}
  }
  function brute(gs,p,n,loc,site,sites,prices){let min=null;for(let a of span(range(gs.length).map(bit))){let g=p;for(let i=0;i<gs.length;i++)if(a&bit(i))g=mul(g,gs[i]);if(phase(g)%2||range(n).some(i=>loc[i]!==site&&((g.x|g.z)&bit(i))))continue;let c=score(ledger(g,n,site,sites),prices);if(min===null||c<min)min=c}return min}
  let rng=seed(20261214),tests={bruteCases:0,phaseCells:0,basisInvariance:0,treeInvariance:0,explicitControls:0},sites=["A","B"],prices=[1,1,1,0,1],controls=[];
  function one(gs,p,n,loc,site,prices,T){let result=decoder(prepare(gs,n,T),p,loc,site,sites,prices,{checkCells:true,stateCap:16,joinCap:16});assert(!result.blocked);let b=brute(gs,p,n,loc,site,sites,prices);assert((result.best?.cost??null)===b,"brute optimum");tests.bruteCases++;tests.phaseCells+=result.checkedCells;return result}
  for(let n=1;n<=8;n++)for(let j=0;j<28;j++){
    let missing=range(n).filter(()=>rng()%3===0),g=graphCode(n,j%4===0?"path":"random",rng,missing),H=BigInt(rng())&(bit(n)-1n),S=BigInt(rng())&(bit(n)-1n);g=g.map(a=>localCliff(a,H,S));
    let p=fromWord(2*(rng()%2),range(n).map(()=>"IXZY"[rng()%4]).join("")),loc=range(n).map(()=>sites[rng()%2]).join(""),price=range(5).map(()=>rng()%4),site=sites[rng()%2],T=tree(range(n));
    let a=one(g,p,n,loc,site,price,T),b=one(scramble(g,rng,"random"),p,n,loc,site,price,T);
    assert((a.best?.cost??null)===(b.best?.cost??null)&&a.width===b.width&&a.joinWidth===b.joinWidth,"basis invariance");tests.basisInvariance++;
    if(j%4===0){let c=one(g,p,n,loc,site,price,tree(range(n).sort((a,b)=>(a%2)-(b%2)||a-b)));assert((a.best?.cost??null)===(c.best?.cost??null),"tree invariance");tests.treeInvariance++}
  }
  for(let [p,g,loc,site,want] of [["XZ",["ZZ"],"AB","A",null],["-ZI",["-ZZ"],"AA","A","IZ"],["-Z",["-Z"],"A","A","I"],["-I",[],"A","A","-I"],["Y",[],"A","A","Y"],["XI",["XZ"],"AA","A","IZ"]]){
    let parse=s=>fromWord(s.startsWith("-")?2:0,s.replace("-","")),r=one(g.map(parse),parse(p),loc.length,loc,site,prices,tree(range(loc.length))),w=r.best?(r.best.pauli[0]===2?"-":"")+r.best.pauli[1]:null;assert(w===want,"explicit control "+p+" "+w);tests.explicitControls++;controls.push({p,g,loc,site,result:w,cost:r.best?.cost??null})
  }
  let scaling=[],negative=[];
  function scale(n,kind,missing){let gs=graphCode(n,kind,rng,missing),q=fromWord(0,range(n).map(i=>missing.includes(i)?"Z":"I").join("")),p=q;for(let i=0;i<gs.length;i++)if(i%3!==1)p=mul(p,gs[i]);assert(phase(p)%2===0);let expected=ledger(q,n,"A",["A"]),targetCost=score(expected,prices),T=tree(range(n));
    for(let scrambleKind of ["original","star"]){let g=scrambleKind==="star"?scramble(gs,rng,"star"):gs,pre=prepare(g,n,T),r=decoder(pre,p,"A".repeat(n),"A",["A"],prices);assert(!r.blocked&&r.best&&r.best.cost===targetCost,"scale optimum");scaling.push({n,kind,missing:missing.length,generators:g.length,basis:scrambleKind,inputWeight:pop(p.x|p.z),optimumWeight:n-r.best.pauli[1].split("I").length+1,cost:r.best.cost,width:r.width,joinWidth:r.joinWidth,quotientStates:r.quotientStates,joinTuples:r.joinTuples,peakNodeEntries:r.peakNodeEntries,rootLedger:r.best.ledger,cliqueLower:scrambleKind==="star"||kind==="complete"?g.length-1:null});}
    if(kind==="path"&&n===64&&missing.length===1){let t=tree(range(n).sort((a,b)=>(a%2)-(b%2)||a-b)),pre=prepare(gs,n,t),r=decoder(pre,p,"A".repeat(n),"A",["A"],prices);assert(r.blocked==="QUOTIENT_WIDTH_CAP");negative.push({kind:"path_interleaved_tree",n,...r})}
  }
  for(let n of [32,128,256])scale(n,"path",[n>>1]);
  scale(64,"path",[32]);scale(256,"path",range(256).filter(i=>i%3===1&&i<255));scale(128,"complete",[64]);
  for(let n of [24,32]){let g=graphCode(n,"random",rng,[n>>1]),p=fromWord(0,"Z".repeat(n)),pre=prepare(g,n,tree(range(n))),r=decoder(pre,p,"A".repeat(n),"A",["A"],prices);assert(r.blocked==="QUOTIENT_WIDTH_CAP");negative.push({kind:"random_graph",n,...r})}
  return {schema:"tgb24-v1",tests,controls,scaling,negative,qpu_seconds:0}
}
const result=JSON.stringify(campaign(),null,2)+"\n";
if(process.argv.includes("--verify")) {const fs=require("node:fs"); if(fs.readFileSync(require("node:path").join(__dirname,"receipt.json"),"utf8")!==result)throw Error("receipt mismatch"); console.log("TGB24_RECEIPT_VERIFIED");} else process.stdout.write(result);
