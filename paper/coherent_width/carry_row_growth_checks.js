"use strict";
// Independent exact integer verifier. Node >=18, no dependencies.
// This checks the proposed witnesses, not the modular search used to find them.
const check=(x,m)=>{if(!x)throw Error(m)};
const parity=n=>{let p=0;for(;n;n&=n-1)p^=1;return p};
const H=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>BigInt(parity(i&j)?-1:1)));
const B=[0,1].map(c=>[0,1].map(d=>{
  const M=Array.from({length:4},()=>Array(4).fill(0n));
  for(let x=0;x<2;x++)for(let y=0;y<2;y++){
    const s=x+y+c;
    if((s>>1)===d)for(let j=0;j<4;j++)M[x+2*(s&1)][j]+=H[x+2*y][j];
  }return M;
}));
const mv=(M,v)=>M.map(r=>r.reduce((s,x,i)=>s+x*v[i],0n));
function apply(c,d,L,v){
  for(let j=0;j<L;j++)v=mv(B[(c>>j)&1][(d>>j)&1],v);
  return v;
}
function value(w,d){
  let n=1n;for(let j=0;j<w.length;j++)n*=BigInt(w[j]==="A"?(((d>>j)&1)?-1:1):((d>>j)&1));return n;
}
function verify(data){
  const expected=[["A"],["A"],["ABBAA"],["ABBBAAA","AABBBAA","ABBBBAA"]];
  check(data.length===4,"four lifts");
  let entries=0,products=0;
  const blocks=[];
  for(let k=0;k<data.length;k++){
    const {length:L,source,terms,witnesses}=data[k],D=1<<L;
    check(JSON.stringify(terms)===JSON.stringify(expected[k])&&terms.every(w=>w.length===L),"expected terms");
    const basis=k===0?[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]:[[1,0,0,0],[0,0,0,1]];
    check(JSON.stringify(source)===JSON.stringify(basis),"source basis");
    check(witnesses.length===2&&witnesses[0].target===0&&witnesses[1].target===3,"target plane");
    for(const w of witnesses){
      check(w.scale>0&&Number.isSafeInteger(w.scale),"nonzero scale");
      const seen=new Set();
      for(const [i,a] of w.coeff){
        check(Number.isSafeInteger(i)&&i>=0&&i<D*source.length&&!seen.has(i)&&Number.isSafeInteger(a),"integer coefficient");seen.add(i);
      }
      for(let d=0;d<D;d++){
        let sum=Array(4).fill(0n);
        for(const [i,a] of w.coeff){
          const v=apply(Math.floor(i/source.length),d,L,source[i%source.length].map(BigInt));
          sum=sum.map((x,j)=>x+BigInt(a)*v[j]);products++;
        }
        const ell=terms.reduce((s,t)=>s+value(t,d),0n);
        for(let j=0;j<4;j++){
          check(sum[j]===(j===w.target?BigInt(w.scale)*ell:0n),"exact block lift");entries++;
        }
      }
    }
    blocks.push({length:L,terms,target_plane_rank:2,scales:witnesses.map(w=>w.scale),nonzero_coefficients:witnesses.map(w=>w.coeff.length)});
  }
  // Leading words of the three loop covectors form an unambiguous code.
  const code=expected.slice(1).map(t=>t.slice().sort()[0]);
  check(JSON.stringify(code)===JSON.stringify(["A","ABBAA","AABBBAA"]),"leading code");
  const counts=[1n];let words=[new Set([""])];
  for(let n=1;n<=64;n++){
    counts.push(code.reduce((s,w)=>s+(n>=w.length?counts[n-w.length]:0n),0n));
    // A small independent enumeration is only a regression, not the proof.
    if(n<=23){
      const next=new Set();let expectedCount=0;
      for(const w of code)if(n>=w.length){
        expectedCount+=words[n-w.length].size;
        for(const p of words[n-w.length]){
          const s=w+p;
          check(!next.has(s),"unambiguous concatenation");
          next.add(s);
        }
      }
      check(BigInt(next.size)===counts[n]&&next.size===expectedCount,"recurrence");
      words.push(next);
    }
  }
  const q=1000000n,a=1397035n,b=1397036n;
  const poly=x=>x**7n-q*x**6n-q**5n*x**2n-q**7n;
  check(poly(a)<0n&&poly(b)>0n,"rational root bracket");
  const selected=[1,5,6,8,10,16,32,64].map(L=>({depth:L,quotient_rank_lower:String(counts[L-1])}));
  return {status:"PASS_EXACT_ONEWAY_ROW_GROWTH",parent:"81731cfe27bd81e2a52f9e2b5d14c815c3365d5d",blocks,
    exact_scalar_equations:entries,physical_word_products:products,leading_code:code,
    unique_code_enumerated_through:23,root_bracket:["1.397035","1.397036"],selected,qpu_seconds:0,native_compilations:0};
}
if(typeof module!=="undefined"&&require.main===module){
  const data=JSON.parse(require("fs").readFileSync(require("path").join(__dirname,"carry_row_growth_witnesses.json"),"utf8"));
  console.log(JSON.stringify(verify(data),null,2));
}
