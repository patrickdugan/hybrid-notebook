"use strict";
const C=require("./core"),K=require("./certificate"),fs=require("node:fs"),path=require("node:path"),f=require("./fixtures.json"),r=require("./discovery-receipt.json");
const results=f.map(x=>{const a=C.analyze(x);if(a.status!==x.expect)throw Error("fixture "+x.id);return {id:x.id,...a,...(x.source?{source:x.source}:{})}});
if(JSON.stringify(results)!==JSON.stringify(r.fixtures))throw Error("discovery replay");
const d=results.find(x=>x.id==="dropped-z");if(d.witness.observable!=="X"||d.witness.originalExpectation!==-1||d.witness.rewrittenExpectation!==1||d.witness.inputProductStateQ0First[0].axis!=="X")throw Error("dropped Z");
let rng=0x2172a3c5;const random=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return rng>>>0};let audits=0,randomChecks=0;
for(let n=1;n<=4;n++)for(let t=0;t<24;t++){const ops=["h","s","sdg","x","y","z",...(n>1?["cx","cz","swap"]:[])],a=[];for(let j=0;j<12;j++){const op=ops[random()%ops.length],q=random()%n;a.push(["cx","cz","swap"].includes(op)?[op,q,(q+1+random()%(n-1))%n]:[op,q])}const z=C.normalize(n,a);audits+=C.checkImages(n,z,C.signature(n,z));const b=[...a,["h",0],["h",0]];if(C.analyze({n,original:a,rewritten:b}).status!=="EQUIVALENT_CANDIDATE")throw Error("random cancellation");randomChecks++}
if(audits!==r.randomAudit.signedMatrixColumnChecks||randomChecks!==r.randomAudit.circuits)throw Error("random audit");
for(const x of results.filter(x=>x.status!=="UNSUPPORTED"))if(K.generate(x)!==fs.readFileSync(path.join(__dirname,"fixtures",x.id+".lean"),"utf8"))throw Error("certificate replay "+x.id);
console.log(JSON.stringify({fixtures:results.length,randomCircuits:randomChecks,signedMatrixColumnChecks:audits}));
