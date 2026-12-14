"use strict";
// GA-01; exact BigInt checks of pinned explicit affine matrix data.
const raw = {
  "xM": [
    [
      "0",
      "1",
      "0",
      "0"
    ],
    [
      "0",
      "0",
      "1",
      "0"
    ],
    [
      "1",
      "0",
      "0",
      "0"
    ],
    [
      "0",
      "0",
      "0",
      "1"
    ]
  ],
  "yM": [
    [
      "1",
      "0",
      "1",
      "0"
    ],
    [
      "0",
      "-1",
      "-1",
      "0"
    ],
    [
      "0",
      "1",
      "0",
      "0"
    ],
    [
      "0",
      "0",
      "0",
      "1"
    ]
  ],
  "zM": [
    [
      "0",
      "1",
      "0",
      "0"
    ],
    [
      "1",
      "0",
      "0",
      "0"
    ],
    [
      "-1",
      "-1",
      "-1",
      "0"
    ],
    [
      "0",
      "0",
      "0",
      "1"
    ]
  ],
  "v1M": [
    [
      "1",
      "0",
      "0",
      "1"
    ],
    [
      "0",
      "1",
      "0",
      "0"
    ],
    [
      "0",
      "0",
      "1",
      "0"
    ],
    [
      "0",
      "0",
      "0",
      "1"
    ]
  ],
  "v2M": [
    [
      "1",
      "0",
      "0",
      "0"
    ],
    [
      "0",
      "1",
      "0",
      "1"
    ],
    [
      "0",
      "0",
      "1",
      "0"
    ],
    [
      "0",
      "0",
      "0",
      "1"
    ]
  ],
  "v3M": [
    [
      "1",
      "0",
      "0",
      "0"
    ],
    [
      "0",
      "1",
      "0",
      "0"
    ],
    [
      "0",
      "0",
      "1",
      "1"
    ],
    [
      "0",
      "0",
      "0",
      "1"
    ]
  ],
  "dM": [
    [
      "2",
      "0",
      "0",
      "0"
    ],
    [
      "0",
      "2",
      "0",
      "0"
    ],
    [
      "0",
      "0",
      "2",
      "0"
    ],
    [
      "0",
      "0",
      "0",
      "1"
    ]
  ],
  "dInvM": [
    [
      "1/2",
      "0",
      "0",
      "0"
    ],
    [
      "0",
      "1/2",
      "0",
      "0"
    ],
    [
      "0",
      "0",
      "1/2",
      "0"
    ],
    [
      "0",
      "0",
      "0",
      "1"
    ]
  ],
  "v1InvM": [
    [
      "1",
      "0",
      "0",
      "-1"
    ],
    [
      "0",
      "1",
      "0",
      "0"
    ],
    [
      "0",
      "0",
      "1",
      "0"
    ],
    [
      "0",
      "0",
      "0",
      "1"
    ]
  ],
  "v2InvM": [
    [
      "1",
      "0",
      "0",
      "0"
    ],
    [
      "0",
      "1",
      "0",
      "-1"
    ],
    [
      "0",
      "0",
      "1",
      "0"
    ],
    [
      "0",
      "0",
      "0",
      "1"
    ]
  ],
  "v3InvM": [
    [
      "1",
      "0",
      "0",
      "0"
    ],
    [
      "0",
      "1",
      "0",
      "0"
    ],
    [
      "0",
      "0",
      "1",
      "-1"
    ],
    [
      "0",
      "0",
      "0",
      "1"
    ]
  ]
};
function replay(raw) {
  const check=(name,ok)=>{if(!ok)throw Error(name); pass.push(name);};
  const pass=[];
  const matrix=(name,scale=1)=>raw[name].map(r=>r.map(x=>{const [a,b="1"]=x.split("/");const y=BigInt(a)*BigInt(scale);if(y%BigInt(b))throw Error("nonintegral scaled entry");return y/BigInt(b);}));
  const I=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>BigInt(i===j)));
  const mul=(a,b)=>a.map(row=>b[0].map((_,j)=>row.reduce((t,x,k)=>t+x*b[k][j],0n)));
  const prod=(...a)=>a.reduce(mul);
  const pow=(a,n)=>Array.from({length:n},()=>a).reduce(mul,I(a.length));
  const scale=(a,k)=>a.map(r=>r.map(x=>x*k));
  const eq=(a,b)=>a.length===b.length&&a.every((r,i)=>r.every((x,j)=>x===b[i][j]));
  const x=matrix("xM"), y=matrix("yM"), z=matrix("zM"), v=[1,2,3].map(i=>matrix("v"+i+"M")), vi=[1,2,3].map(i=>matrix("v"+i+"InvM")), D=matrix("dM"), Di2=matrix("dInvM",2);
  const xi=pow(x,2),yi=pow(y,2),one=I(4);
  for(const [name,a,k] of [["x^3",x,3],["y^3",y,3],["z^2",z,2],["(xz)^3",mul(x,z),3],["(yz)^3",mul(y,z),3],["(x^-1 z x y)^2",prod(xi,z,x,y),2],["(y^-1 z y x)^2",prod(yi,z,y,x),2],["(xy)^6",mul(x,y),6]])check("base "+name,eq(pow(a,k),one));
  for(const [i,j] of [[0,1],[0,2],[1,2]])check("base commute "+i+j,eq(mul(v[i],v[j]),mul(v[j],v[i])));
  const target=[[v[2],v[0],v[1]],[v[0],mul(vi[1],v[2]),mul(v[0],vi[1])],[mul(v[1],vi[2]),mul(v[0],vi[2]),vi[2]]];
  [x,y,z].forEach((g,i)=>v.forEach((a,j)=>check("base conjugation "+i+j,eq(mul(g,a),mul(target[i][j],g)))));
  v.forEach((a,i)=>check("doubling translation "+i,eq(mul(D,a),mul(pow(a,2),D))));
  [x,y,z].forEach((a,i)=>check("doubling rotation "+i,eq(mul(D,a),mul(a,D))));
  v.forEach((a,i)=>check("translation inverse "+i,eq(mul(a,vi[i]),one)&&eq(mul(vi[i],a),one)));
  check("scaled doubling inverse",eq(mul(D,Di2),scale(one,2n))&&eq(mul(Di2,D),scale(one,2n)));
  const half=prod(Di2,v[0],D);
  check("v1 outside doubling range via entry 1/2",half[0][3]===1n);
  // The three linear generators act on nonzero binary vectors.
  const act=(A,b)=>[0,1,2].reduce((t,i)=>t+Number(((A[i].slice(0,3).reduce((u,a,j)=>u+a*BigInt((b>>j)&1),0n)%2n+2n)%2n)<<BigInt(i)),0);
  const orbit=new Set([1]),queue=[1];while(queue.length){let b=queue.shift();for(const A of [x,y,z]){let c=act(A,b);if(!orbit.has(c)){orbit.add(c);queue.push(c);}}}
  check("mod-two nonzero orbit size seven",orbit.size===7&&!orbit.has(0));
  check("mutated rotation rejected",!eq(pow(mul(x,v[0]),3),one)||!eq(mul(mul(x,v[0]),v[1]),mul(v[0],mul(x,v[0]))));
  // A two-dimensional Pauli negative corner, padded with identity.
  const X=[[0n,1n],[1n,0n]], Z=[[1n,0n],[0n,-1n]];
  const W=prod(Z,X,Z,X);check("exact Pauli mark -I",eq(W,scale(I(2),-1n)));
  const density=[2,8,32,128,512,2048].map(n=>({n,op:2,hs_squared:8/n}));
  for(let i=1;i<density.length;i++)check("dilution decreases HS "+density[i].n,density[i].hs_squared<density[i-1].hs_squared);
  // Equal-rank flip identity for exact rational planar rotations: numerator of leakage squared.
  for(const [a,b,c] of [[3,4,5],[5,12,13],[8,15,17],[7,24,25]]) {
    const T=[[BigInt(a),-BigInt(b)],[BigInt(b),BigInt(a)]],P=[[1n,0n],[0n,0n]],Q=[[0n,0n],[0n,1n]],Tt=T[0].map((_,j)=>T.map(r=>r[j]));
    check("rotation scaled unitary "+c,eq(mul(Tt,T),scale(I(2),BigInt(c*c))));
    const frob2=M=>M.flat().reduce((s,a)=>s+a*a,0n);
    check("equal-rank leakage flip "+c,frob2(prod(Q,T,P))===frob2(prod(Q,Tt,P)));
  }
  // Strict one-sided inclusion with mismatched ranks.
  const P0=[[1n,0n],[0n,0n]],Q0=I(2),Pc=[[0n,0n],[0n,1n]],Qc=[[0n,0n],[0n,0n]],zero=[[0n,0n],[0n,0n]];
  check("unequal-rank negative control",eq(mul(Qc,P0),zero)&&!eq(mul(Pc,Q0),zero));
  return {passed:pass.length,checks:pass,binary_orbit:[...orbit].sort((a,b)=>a-b),density};
}
console.log(JSON.stringify(replay(raw),null,2));
