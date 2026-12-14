"use strict";
// Exact mixed-sign product-null automaton and common block potential.
// Node >=18; standard library. No large temporal Gram/rank calculations.
const assert=(v,m)=>{if(!v)throw Error(m)};
const cryptoAvailable=typeof require==="function";
const V=[[1n,0n],[0n,1n],[1n,1n],[1n,-1n]];
const I=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>BigInt(i===j)));
const parity=n=>{let p=0;for(;n;n&=n-1)p^=1;return p};
const W=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>parity(i&j)?-1n:1n));
const zero=()=>Array.from({length:4},()=>Array(4).fill(0n));
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0n);
const tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
const mm=(A,B)=>A.map(r=>tr(B).map(q=>dot(r,q)));
const abs=x=>x<0n?-x:x;
function gcd(a,b){a=abs(a);b=abs(b);while(b)[a,b]=[b,a%b];return a}
function primitive(r){
 let g=r.reduce(gcd,0n);if(!g)return r;
 if(r.find(x=>x)!==undefined&&r.find(x=>x)<0n)g=-g;
 return r.map(x=>x/g);
}
function canonical(rows){
 let A=rows.filter(r=>r.some(x=>x)).map(primitive),k=0;
 for(let j=0;j<4;j++){
   let i=A.findIndex((r,i)=>i>=k&&r[j]!==0n);if(i<0)continue;
   [A[i],A[k]]=[A[k],A[i]];
   for(let i=0;i<A.length;i++)if(i!==k&&A[i][j]!==0n){
     const a=A[k][j],b=A[i][j];
     A[i]=primitive(A[i].map((x,l)=>a*x-b*A[k][l]));
   }
   k++;
 }
 return A.slice(0,k).map(primitive);
}
const key=S=>S.map(r=>r.join(",")).join(";");
const B=[1,-1].map(s=>{
 const A=[0,1].map(c=>[0,1].map(d=>{
   const T=zero();
   for(let i=0;i<4;i++){let x=i&1,y=i>>1,z=y+s*(x+c);if(((z>>1)&1)===d)T[x+2*(z&1)][i]=1n}
   return T;
 }));
 return V.map(v=>A.map(b=>mm(b[0].map((r,i)=>r.map((x,j)=>v[0]*x+v[1]*b[1][i][j])),W)));
});
function step(S,s,a){return canonical(S.flatMap(v=>B[s][a].map(M=>M.map(r=>dot(r,v)))))}
function orbit(){
 let S=[I],ids=new Map([[key(I),0]]),T=[],representatives=[""];
 for(let i=0;i<S.length;i++){
   let row=[];
   for(let s=0;s<2;s++)for(let a=0;a<4;a++){
     let R=step(S[i],s,a),k=key(R);
     if(!ids.has(k)){assert(S.length<38,"physical orbit overflow");ids.set(k,S.length);S.push(R);representatives.push(representatives[i]+(s? "-":"+")+a)}
     row.push(ids.get(k));
   }
   T.push(row);
 }
 assert(S.length===38&&ids.get("")===37,"exact physical orbit");
 const dims=Array(5).fill(0);for(const s of S){dims[s.length]++;assert(s.every(r=>r.every(x=>abs(x)<=1n)),"basis integer range")}
 assert(JSON.stringify(dims)===JSON.stringify([1,8,20,8,1]),"dimension histogram");
 // Independent raw product checks of the two homogeneous witnesses
 // and a minimal-length mixed witness supplied by the subset automaton.
 return {S,T,z:37,dims,representatives};
}
function subsetOrbit(T,z,joint){
 const Q=[[0]],D=new Map([["0",0]]),U=[];
 for(let i=0;i<Q.length;i++){
   const row=[];
   for(let s=0;s<2;s++)for(const a of joint?[[0,2,3],[1]]:[[0,1,2,3]]){
     const r=[...new Set(Q[i].flatMap(t=>a.map(b=>T[t][4*s+b])))].sort((a,b)=>a-b);
     if(r.includes(z)){row.push(-1);continue}
     const k=r.join(",");if(!D.has(k)){assert(Q.length<(joint?568:199),"subset orbit overflow");D.set(k,Q.length);Q.push(r)}
     row.push(D.get(k));
   }
   U.push(row);
 }
 assert(Q.length===(joint?568:199),"subset closure");
 return {Q,U};
}
function minimize(U){
 const n=U.length,T=U.map(r=>r.map(x=>x<0?n:x)).concat([Array(4).fill(n)]);
 let P=Array(n).fill(0).concat([1]);
 for(;;){
   const D=new Map(),Q=T.map((r,i)=>{
     let k=[P[i],...r.map(j=>P[j])].join(",");
     if(!D.has(k))D.set(k,D.size);
     return D.get(k);
   });
   if(Q.every((x,i)=>x===P[i]))break;
   P=Q;
 }
 const sink=P[n],R=Array(sink);
 for(let i=0;i<n;i++){
   const r=T[i].map(j=>P[j]);
   if(R[P[i]])assert(R[P[i]].every((x,j)=>x===r[j]),"stable partition");
   R[P[i]]=r;
 }
 assert(sink===267&&P[0]===0&&R.every(r=>r.length===4),"minimized joint automaton");
 return R;
}
function signCounts(U){
 let v=Array(U.length).fill(0n);v[0]=1n;
 const a=[];
 for(let L=1;L<=10;L++){
   const y=Array(U.length).fill(0n);
   for(let i=0;i<v.length;i++)for(let j of U[i])if(j>=0)y[j]+=v[i];
   v=y;a.push(Number(v.reduce((s,x)=>s+x,0n)));
 }
 assert(JSON.stringify(a)===JSON.stringify([2,4,8,16,32,64,64,32,16,0]),"sign-only survival counts");
 return a;
}
function witness(T,z,signs){
 let state=new Map([[0,""]]);
 for(let s of signs){
   let next=new Map();
   for(let [i,w] of state)for(let a=0;a<4;a++){
     let j=T[i][4*s+a];if(!next.has(j))next.set(j,w+a);
   }
   state=next;
 }
 return state.get(z);
}
function directNull(signs,word){
 let tests=0;
 for(let c=0;c<2**signs.length;c++){
   let P=I;
   for(let j=0;j<signs.length;j++)P=mm(B[signs[j]][Number(word[j])][(c>>j)&1],P);
   assert(P.every(r=>r.every(x=>x===0n)),"raw physical product null");tests++;
 }
 return tests;
}
// Integer candidate from bounded-block max-power iteration. Only the
// inequalities verified below enter the proof; the proposal is not trusted.
const weights=[
100000000,99283790,99680881,99786171,99411839,97848420,98383888,98101229,99163417,98852173,98614058,98114026,98171882,95910731,97608847,96058106,98431275,97070127,97511628,97499967,96718919,97184698,93825251,93875207,96038453,96013874,93825251,93159490,95969665,96659379,93825251,93548737,95241352,94792821,95146099,95139547,90930335,89587158,91097348,94338796,93348190,94417802,92897432,92013355,93563630,89044834,88644404,94187559,93376364,92830892,93068746,93061730,92224646,91205227,91827138,91020272,85089701,88369407,95361597,91214773,87718753,94179895,92224646,90858348,91220857,87479242,89073587,88939585,89247788,88703820,86127242,87093917,89996150,94202742,72340651,72105414,88974220,89339174,87552220,89052429,88873574,86206437,89616251,89939054,79225670,83732673,76600313,84071267,71023395,78094035,74687875,86172653,92437253,92480148,82937608,87769261,71631428,87552220,87093430,83448589,83406425,91769603,91372103,91860413,91214763,86602839,72892534,81672447,86602839,45979519,45979519,91722025,91981476,89173660,91642920,91345302,87344791,80764445,81487638,84679477,71062537,91020272,76961124,86172653,72182742,77780481,68507224,69617132,68684981,73813302,84679477,81530222,80262530,80523892,77154628,45979519,72229040,88695580,78374569,87337789,86602839,88076373,86352791,86127242,88527301,88908987,69979829,68507224,77780481,77903308,78480270,87337789,77712545,77712545,88636960,88181130,86973799,86181553,77992607,85895597,86010185,69949227,70773970,76622984,82476171,81276947,45979519,45979519,84071267,84679477,67792578,81530222,69979829,45802208,73303951,45802208,45802208,59114999,67679969,73895857,81530222,81276947,75774084,70166524,84984343,85324408,85710636,69944252,85497889,77712545,84924837,59174324,90353060,90787994,88933010,88289092,89218142,45802208,68901341,80532572,70156913,86763078,79517003,78094035,68188331,88878505,90787994,89489090,90372883,77318538,76056384,84679477,70742336,74851897,85282099,76403207,80636486,45979519,96258860,77780481,74183488,77992607,68507224,45979519,70322848,83155064,70360378,83155064,45802208,45802208,80532572,45979519,89173660,85391792,45979519,72892534,70360378,45979519,74851897,76600313,90787994,71148430,85710636,79990679,80532572,92637426,92871689,81530222,45802208,59214634,77712545,77780481,87093430,85489186,88695580,68495233,77712545,86172653,80532572,45802208,83155064,90787994,89173660,45802208,73813302,85906888,87093430];
function potential(R){
 const N=R.length,b=14,M=15595,w=weights.concat([0]),min=Math.min(...weights),max=Math.max(...weights);
 assert(weights.length===N&&min===45802208&&max===100000000,"pinned potential");
 // Each multiplication sums at most two successors, so all integer
 // arithmetic and the inequality RHS fit exact binary64 integers.
 assert(2**b*max<2**53&&M*max<2**53,"integer accumulator bound");
 const rows=Array.from({length:b},(_,i)=>({L:i+1,sign_words:0,max_allowed:0,min_allowed:2**(i+1),max_word:"",min_word:""}));
 let leaves=0,inequalities=0,slack=Number.MAX_SAFE_INTEGER,slackWord="",slackState=-1;
 function walk(x,y,word){
   let k=word.length;
   if(k){
     const r=rows[k-1],z=y[0];r.sign_words++;
     if(z>r.max_allowed){r.max_allowed=z;r.max_word=word}
     if(z<r.min_allowed||!r.min_word){r.min_allowed=z;r.min_word=word}
   }
   if(k===b){
     leaves++;
     for(let i=0;i<N;i++){
       const v=M*w[i]-x[i];assert(Number.isSafeInteger(v)&&v>=0,"common block potential");
       inequalities++;if(v<slack){slack=v;slackWord=word;slackState=i}
     }
     return;
   }
   for(let s=0;s<2;s++){
     const a=2*s;
     const f=R.map(r=>x[r[a]]+x[r[a+1]]).concat([0]),g=R.map(r=>y[r[a]]+y[r[a+1]]).concat([0]);
     walk(f,g,String(s)+word);
   }
 }
 walk(w,Array(N).fill(1).concat([0]),"");
 assert(leaves===16384&&inequalities===16384*267,"all block words and all states");
 const expected=[2,4,8,16,32,64,128,256,512,1021,2033,4048,8056,16049];
 assert(rows.every((r,i)=>r.max_allowed===expected[i]&&r.sign_words===2**(i+1)),"max allowed counts");
 assert(rows[9].max_allowed<=1021&&rows[6].min_allowed===127,"uniform length-ten and minimal mixed null onset");
 // 15595 < (1993/1000)^14 and prefactor < 3.
 assert(BigInt(M)*1000n**14n<1993n**14n,"base bracket");
 assert(BigInt(max)*2000n**13n<3n*BigInt(min)*1993n**13n,"prefactor bound");
 return {block_length:b,block_multiplier:M,weight_min:min,weight_max:max,weights,leaves,inequalities,minimum_integer_slack:slack,slack_word:slackWord,slack_state:slackState,rank_base:"1993/1000",prefactor:3,counts:rows};
}
function run(){
 const o=orbit(),s=subsetOrbit(o.T,o.z,false),j=subsetOrbit(o.T,o.z,true),R=minimize(j.U),p=potential(R);
 const signs7=p.counts[6].min_word.split("").map(Number);
 const signs10=p.counts[9].max_word.split("").map(Number);
 const fixtures=[signs7,signs10,Array(10).fill(0),Array(10).fill(1)].map(signs=>{
   const w=witness(o.T,o.z,signs);assert(w!==undefined,"null witness");
   return {signs:signs.join(""),word:w,raw_products:directNull(signs,w)};
 });
 return {status:"PASS_EXACT_MIXED_SIGN_KERNEL",parent:"d9009861cf2755dcd21780ebaeead48d536a043b",
   physical:{states:o.S.length,dimension_histogram:o.dims,zero:o.z,bases:o.S.map(S=>S.map(r=>r.map(Number))),transitions:o.T,representatives:o.representatives},
   sign_language:{states:s.Q.length,not_yet_null_counts:signCounts(s.U)},
   joint_language:{unminimized:j.Q.length,minimized_live:R.length,reject:R.length,transitions:R},
   potential:p,independent_null_fixtures:fixtures,qpu_seconds:0,native_compilations:0};
}
if(typeof module!=="undefined"&&require.main===module)console.log(JSON.stringify(run(),null,2));
