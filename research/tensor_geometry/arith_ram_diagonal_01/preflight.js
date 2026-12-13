"use strict";
// Tiny signed RAM, fixed 8-bit words, four words per instruction.
// Generator and verifier share instruction semantics; verifier's memory
// consistency check is separate from the generator's chronological memory.
function preflight(){
  const M=256, eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const ok=(v,s)=>{if(!v)throw Error(s);};
  const word=x=>Number.isInteger(x)&&x>=0&&x<M;
  const clone=x=>JSON.parse(JSON.stringify(x));
  const init=(p,d={})=>{
    ok(p.length>0&&p.length%4===0&&p.length<M&&p.every(word),"program");
    const m=Array(M).fill(0);p.forEach((v,i)=>m[i]=v);
    for(const [a,v] of Object.entries(d)){ok(word(+a)&&+a>=p.length&&word(v),"input");m[+a]=v;}
    return m;
  };
  const start=()=>({pc:0,halt:false,sign:0});
  // Opcodes: halt, set, restricted guess, indirect load/store, add, jz, jump, sign.
  function step(s,g,b,L){
    ok(word(g),"guess");
    if(s.halt){ok(g===0,"pad guess");return {...s};}
    ok(Number.isInteger(s.pc)&&s.pc>=0&&s.pc*4+3<L,"pc");
    const [op,a,c,d]=[0,1,2,3].map(i=>b.r(s.pc*4+i));
    if(op!==2)ok(g===0,"unused guess");
    const n={pc:s.pc+1,halt:false,sign:0},halt=sign=>({pc:s.pc,halt:true,sign});
    switch(op){
      case 0:ok(a<=2&&c===0&&d===0,"halt args");return halt([0,1,-1][a]);
      case 1:ok(d===0,"set args");b.w(a,c);break;
      case 2:ok(c<=8&&g<2**c&&d===0,"guess width");b.w(a,g);break;
      case 3:ok(d===0,"load args");b.w(a,b.r(b.r(c)));break;
      case 4:ok(d===0,"store args");{const dst=b.r(a),v=b.r(c);b.w(dst,v);}break;
      case 5:b.w(a,(b.r(c)+b.r(d))%M);break;
      case 6:ok(d===0,"jz args");if(b.r(a)===0)n.pc=c;break;
      case 7:ok(c===0&&d===0,"jump args");n.pc=a;break;
      case 8:ok(c===0&&d===0,"sign args");return halt(b.r(a)===0?1:-1);
      default:throw Error("opcode");
    }return n;
  }
  function run(p,cap,gs={},d={}){
    const m=init(p,d),trace=[];let t=0,s=start();
    for(let i=0;i<cap;i++){
      const rows=[],g=gs[i]??0;
      const b={r(a){ok(word(a),"read");const v=m[a];rows.push({a,t:t++,k:"r",before:v,after:v});return v;},
        w(a,v){ok(word(a)&&a>=p.length&&word(v),"write");rows.push({a,t:t++,k:"w",before:m[a],after:v});m[a]=v;}};
      const n=step(s,g,b,p.length);trace.push({s,g,rows,n});s=n;
    }return trace;
  }
  function sort(rows){
    let n=1;while(n<rows.length)n*=2;const a=clone(rows);
    while(a.length<n)a.push({a:M,t:a.length,k:"pad",before:0,after:0});
    const gt=(x,y)=>x.a>y.a||(x.a===y.a&&x.t>y.t);let count=0;
    for(let k=2;k<=n;k*=2)for(let j=k/2;j>=1;j/=2)for(let i=0;i<n;i++){
      const l=i^j;if(l<=i)continue;count++;
      if((i&k)===0?gt(a[i],a[l]):gt(a[l],a[i]))[a[i],a[l]]=[a[l],a[i]];
    }return {rows:a.slice(0,rows.length),count,n};
  }
  function sorted(m,rows){
    const a=sort(rows).rows;
    return a.every((x,i)=>x.before===(i&&a[i-1].a===x.a?a[i-1].after:m[x.a])&&(x.k!=="r"||x.before===x.after));
  }
  function chronological(m,rows){
    m=m.slice();for(const x of rows){if(m[x.a]!==x.before||(x.k==="r"&&x.before!==x.after))return false;m[x.a]=x.after;}return true;
  }
  function verify(p,cap,trace,d={}){
    try{
      const m=init(p,d),all=[];let s=start(),t=0;
      ok(Array.isArray(trace)&&trace.length===cap,"cap");
      for(const q of trace){
        ok(eq(q.s,s)&&Array.isArray(q.rows),"state");let i=0;
        function take(k,a,v){
          const x=q.rows[i++];ok(x&&word(a)&&x.a===a&&x.t===t++&&x.k===k&&word(x.before)&&word(x.after),"access");
          ok(k==="r"?x.before===x.after:a>=p.length&&x.after===v,"value");all.push(x);return x.before;
        }
        const n=step(s,q.g,{r:a=>take("r",a),w:(a,v)=>take("w",a,v)},p.length);
        ok(i===q.rows.length&&eq(n,q.n),"transition");s=n;
      }
      ok(sorted(m,all),"memory");
      return {valid:true,sign:s.halt?s.sign:0,accesses:all.length,comparators:sort(all).count};
    }catch(e){return {valid:false,sign:0,reason:e.message};}
  }
  const p=[[2,64,2,0],[1,65,80,0],[4,65,64,0],[1,64,0,0],[3,66,65,0],[8,66,0,0]].flat(),cap=8;
  const traces=[0,1,2,3].map(g=>run(p,cap,{0:g})),res=traces.map(t=>verify(p,cap,t));
  const tests=[];function test(n,f){ok(f(),n);tests.push(n);}
  test("four valid paths",()=>res.every(r=>r.valid)&&new Set(traces.map(t=>JSON.stringify(t))).size===4);
  test("signed count -2",()=>eq(res.map(r=>r.sign),[1,-1,-1,-1]));
  test("deterministic replay",()=>traces.every((t,g)=>eq(t,run(p,cap,{0:g}))));
  test("independent memory oracle",()=>traces.every(t=>chronological(init(p),t.flatMap(s=>s.rows))));
  function tamper(n,f){const t=clone(traces[1]);f(t);test(n,()=>!verify(p,cap,t).valid);}
  tamper("stale read",t=>{const x=t[4].rows.find(r=>r.a===80);x.before=x.after=0;});
  tamper("initializer substitution",t=>{t[0].rows[0].before=t[0].rows[0].after=1;});
  tamper("write substitution",t=>{t[2].rows.find(r=>r.k==="w").after=0;});
  tamper("timestamp substitution",t=>{t[2].rows[0].t++;});
  tamper("extra access",t=>t[2].rows.push({...t[2].rows[0]}));
  tamper("missing access",t=>t[2].rows.pop());
  tamper("unused guess",t=>{t[1].g=1;});
  tamper("padding guess",t=>{t[7].g=1;});
  tamper("padding access",t=>t[7].rows.push({...t[0].rows[0]}));
  tamper("terminal sign",t=>{t[5].n.sign=1;});
  tamper("guess range",t=>{t[0].g=4;});
  const value=(code,c,g={})=>{const r=verify(code,c,run(code,c,g));ok(r.valid,"valid execution");return r.sign;};
  test("cap exhaustion",()=>value(p,3,{0:1})===0);
  test("explicit reject",()=>value([0,0,0,0],2)===0);
  test("bounded loop",()=>value([7,0,0,0],4)===0);
  test("branch",()=>[0,1].every(g=>value([[2,64,1,0],[6,64,3,0],[0,2,0,0],[0,1,0,0]].flat(),5,{0:g})===(g===0?1:-1)));
  test("modular add",()=>value([[1,64,255,0],[1,65,1,0],[5,66,64,65],[8,66,0,0]].flat(),5)===1);
  let sortCases=0,controls=0;
  test("bitonic schedule and native sort",()=>{
    for(let n=0;n<=65;n++){const a=Array.from({length:n},(_,i)=>({a:(i*17+n*13)%11,t:i,k:"r",before:0,after:0})).reverse();
      const b=sort(a),l=Math.log2(b.n);if(!eq(b.rows,a.slice().sort((x,y)=>x.a-y.a||x.t-y.t))||b.count!==b.n*l*(l+1)/4)return false;sortCases++;}
    return true;
  });
  const rows=traces[1].flatMap(q=>q.rows);
  test("sorted/chronological tamper agreement",()=>{for(let i=0;i<rows.length;i++){
    const r=clone(rows);r[i].before=(r[i].before+1)%M;if(sorted(init(p),r)||chronological(init(p),r))return false;controls++;}return true;});
  const self=[[1,64,0,0],[3,65,64,0],[8,65,0,0]].flat(),copy=bytes=>bytes.map((v,a)=>({a,v}));
  const copyCheck=(bytes,rows)=>eq(copy(bytes),rows);
  test("self initializer copy",()=>copyCheck(self,copy(self)));
  test("substituted self initializer",()=>{const r=copy(self);r[0].v=0;return !copyCheck(self,r);});
  test("program reads its own instruction",()=>value(self,4)===-1);
  // One-rail selector toy; repeated descriptors remain distinct.
  const desc=[{id:0,pin:0,sign:1},{id:1,pin:0,sign:1},{id:2,pin:1,sign:-1}];
  const F=Array.from({length:2},(_,x)=>Array.from({length:2},(_,y)=>desc.reduce((s,d)=>s+(x===d.pin&&y===d.pin?d.sign:0),0)));
  const Z=Array.from({length:2},(_,x)=>Array.from({length:2},(_,y)=>{
    let s=0;for(const d of [{id:"I"},...desc]){if(d.id==="I"){if(x===y)s++;}else if(x===d.pin&&y===d.pin)s+=d.sign;}return s;
  }));
  test("descriptor multiplicity",()=>eq(F,[[2,0],[0,-1]]));
  test("selector identity",()=>eq(Z.map((r,i)=>r.map((v,j)=>v-F[i][j])),[[1,0],[0,1]]));
  return {status:"FINITE_PREFLIGHT_PASS",word_bits:8,step_cap:cap,guess_bits:2,signed_count:res.reduce((s,r)=>s+r.sign,0),paths:res,sorting_cases:sortCases,memory_tamper_controls:controls,F,Z,tests_passed:tests.length,tests,scope:"Finite toy; shared instruction semantics; no tensor compiler, spectral acceleration, Lean or complexity separation."};
}
if(typeof module!=="undefined"&&module.exports)module.exports={preflight};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(preflight(),null,2));
