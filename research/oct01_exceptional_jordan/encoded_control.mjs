function encodedControl(){
  // Little-endian two-qubit data: |00>, |01>, |10> form qutrit;
  // |11> is the spectator leakage level. Real rotations have RY(2 atan t)
  // angle doubled again because a two-level rotation is cos(theta),sin(theta).
  const zeros=()=>Array(16).fill(0),eye=()=>Array.from({length:16},(_,i)=>+(i%5===0));
  const matMul=(a,b)=>{const z=zeros();for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)z[4*i+j]+=a[4*i+k]*b[4*k+j];return z;};
  const tr=a=>a[0]+a[5]+a[10]+a[15],T=a=>Array.from({length:16},(_,i)=>a[4*(i%4)+(i>>2)]),sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),scale=(a,k)=>a.map(x=>x*k);
  const norm=a=>Math.max(...a.map(Math.abs)),apply=(u,x)=>matMul(matMul(u,x),T(u)),diag=(ids)=>Array.from({length:16},(_,i)=>+(i%5===0&&ids.includes(i/5)));
  let checks=0,maxErr=0;
  function check(e,tol,msg){if(!Number.isFinite(e)||Math.abs(e)>tol)throw Error(`${msg}: ${e}`);maxErr=Math.max(maxErr,Math.abs(e));checks++;}
  const cnot=()=>Array.from({length:16},(_,i)=>{const col=i%4,row=i>>2;return +(row===(col^((col&1)?2:0)));});
  function controlledRY(target,control,state,theta){
    const a=eye(),mask=1<<target;
    for(let j=0;j<4;j++)if(!(j&mask)&&((j>>control)&1)===state){const k=j|mask,c=Math.cos(theta/2),s=Math.sin(theta/2);a[4*j+j]=c;a[4*j+k]=-s;a[4*k+j]=s;a[4*k+k]=c;}return a;
  }
  function gate(g){return g.op==="cx"?cnot():controlledRY(g.target,g.control,g.control_value,g.angle);}
  function givens(pair,t){
    const a=eye(),[i,j]=pair,c=(1-t*t)/(1+t*t),s=2*t/(1+t*t);a[4*i+i]=c;a[4*i+j]=-s;a[4*j+i]=s;a[4*j+j]=c;return a;
  }
  function gseq(pair,t){
    const angle=4*Math.atan(t);
    if(pair[0]===0&&pair[1]===1)return [{op:"cry",target:0,control:1,control_value:0,angle}];
    if(pair[0]===0&&pair[1]===2)return [{op:"cry",target:1,control:0,control_value:0,angle}];
    if(pair[0]===1&&pair[1]===2)return [{op:"cx",control:0,target:1},{op:"cry",target:0,control:1,control_value:1,angle:-angle},{op:"cx",control:0,target:1}];
    throw Error("pair");
  }
  const tvals={A:[1/3,2/5,-1/4],B:[-2/3,1/2,1/5],C:[3/4,-1/3,2/7]};
  const frames={},circuits={};
  for(const [name,[t,u,v]] of Object.entries(tvals)){
    const pairs=[[0,2],[1,2],[0,1]],params=[v,u,t];
    const seq=pairs.flatMap((p,i)=>gseq(p,params[i]));
    const U=seq.reduce((a,g)=>matMul(gate(g),a),eye());
    const ref=matMul(matMul(givens([0,1],t),givens([1,2],u)),givens([0,2],v));
    check(norm(sub(U,ref)),1e-14,"gate compilation");
    check(norm(sub(matMul(T(U),U),eye())),1e-14,"unitary");
    check(norm(sub(apply(U,diag([3])),diag([3]))),1e-14,"spectator");
    frames[name]=U;
    circuits[name]={gate_sequence:seq,inverse_gate_sequence:seq.slice().reverse().map(g=>g.op==="cx"?g:{...g,angle:-g.angle}),encoded_eigenstates:{plus:"00",zero:"01",minus:"10",leakage:"11"}};
  }
  // Actual coherent coarse-grained measurement in the encoded eigenbasis.
  // For group G, inverse frame, diagonal projector D_G, forward frame.
  // The dephasing control probabilistically resolves the members of G and
  // discards the fine record. This is a valid CP instrument.
  function instrument(label,group,x,gamma){
    const U=frames[label],z=apply(T(U),x);
    const p=apply(diag(group),z);
    let out=p;
    if(group.length>1&&gamma){let fine=zeros();for(const j of group)fine=add(fine,apply(diag([j]),z));out=add(scale(p,1-gamma),scale(fine,gamma));}
    return apply(U,out);
  }
  function filters(first,choice){
    if(first){const j=choice?2:0,w=choice?-0.5:0.5;return [{g:[j],w},{g:[0,1,2].filter(i=>i!==j),w:-w}];}
    return choice?[{g:[1],w:0},{g:[0,2],w:-1}]:[{g:[0],w:2},{g:[1],w:0},{g:[2],w:2}];
  }
  const prep=j=>apply(frames.B,diag([j]));
  let maxLeak=0;
  function run(gamma){
    let Q=0,V=0,paths=0,scored=0,maxMassErr=0;
    for(let k=0;k<64;k++){
      const [sp,s0,s1,sa,sb,ord]=Array.from({length:6},(_,i)=>k>>i&1);
      const stages=[["A",filters(true,s0)],["C",filters(false,s1)],...(ord?[["B",filters(false,sb)],["A",filters(false,sa)]]:[["A",filters(false,sa)],["B",filters(false,sb)]])];
      let mass=0,m=0,m2=0;
      function visit(x,wt,i){
        maxLeak=Math.max(maxLeak,Math.abs(x[15]));
        if(i===4){
          const z=apply(T(frames.C),x);
          for(let j=0;j<3;j++){
            const p=z[5*j],w=wt*(j===0?1:j===2?-1:0);
            if(p< -1e-13||p>1+1e-13)throw Error("probability");
            mass+=p;m+=p*w;m2+=p*w*w;paths++;scored+=+(w!==0);
          }return;
        }
        const [label,fs]=stages[i];let s=0;
        for(const f of fs){const y=instrument(label,f.g,x,gamma);s+=tr(y);visit(y,wt*f.w,i+1);}
        check(s-tr(x),2e-13,"instrument mass");
      }
      visit(prep(sp?2:0),(sp?-1:1)*(ord?-1:1),0);
      maxMassErr=Math.max(maxMassErr,Math.abs(mass-1));check(mass-1,2e-13,"setting mass");
      Q+=m;V+=m2-m*m;
    }
    check(paths-6000,0,"path count");check(scored-864,0,"score count");
    return {gamma,settings:64,paths,scored,witness:Q,variance_sum:V,max_setting_mass_error:maxMassErr};
  }
  const ideal=run(0),noisy=run(0.1);
  check(ideal.witness,1e-12,"ideal real null");check(ideal.variance_sum-91.57132213064676,1e-11,"exact oracle ideal variance");
  check(noisy.witness-0.023841119754864127,1e-12,"exact oracle noisy value");
  check(noisy.variance_sum-91.54849362240003,1e-11,"exact oracle noisy variance");
  check(maxLeak,1e-13,"no leakage into |11>");
  // Show that measuring both qutrit levels inside a retained rank-two face
  // destroys the coherent superposition, while one coarse flag preserves it.
  const v=[1/Math.sqrt(2),0,1/Math.sqrt(2),0];
  const rho=Array.from({length:16},(_,i)=>v[i>>2]*v[i%4]),inC=apply(frames.C,rho);
  const coherent=apply(T(frames.C),instrument("C",[0,2],inC,0));
  const fine=apply(T(frames.C),instrument("C",[0,2],inC,1));
  check(coherent[2]-0.5,1e-13,"coarse coherence");
  check(fine[2],1e-13,"fine dephasing");
  return {schema:"oct01-encoded-qutrit/v1",checks,max_error:maxErr,leakage_population_max:maxLeak,
    ideal,noisy,coarse_grained_control:{coherent_off_diagonal:coherent[2],fine_off_diagonal:fine[2]},
    circuits,scope:"CPU density-matrix simulation of explicit two-data-qubit Givens circuits and ideal projective instruments; coarse branch needs a coherent flag ancilla in a physical implementation. No hardware execution."};
}
console.log(JSON.stringify(encodedControl(),null,2));
