"use strict";
function nat(x){if(!Number.isSafeInteger(x)||x<0)throw Error("invalid nat literal");return String(x)}
function integer(x){if(!Number.isSafeInteger(x))throw Error("invalid int literal");return x<0?"("+x+")":String(x)}
function g(gate){return "."+gate[0]+" "+gate.slice(1).map(nat).join(" ")}
const gs=c=>"["+c.map(g).join(", ")+"]",p=x=>"⟨"+[x.x,x.z,x.k].map(nat).join(", ")+"⟩",ps=a=>"["+a.map(p).join(", ")+"]";
function generate(x){
 if(!["EQUIVALENT_CANDIDATE","COUNTEREXAMPLE_CANDIDATE"].includes(x.status))throw Error("no certificate for unsupported input");
 const n=nat(x.n);
 let s="import SignedBridge\nopen HybridClifford\nset_option maxRecDepth 100000\nset_option maxHeartbeats 0\nnamespace Certificate\n";
 s+="def original : List Gate := "+gs(x.original)+"\ndef rewritten : List Gate := "+gs(x.rewritten)+"\ndef imagesA : List Pauli := "+ps(x.originalImages)+"\ndef imagesB : List Pauli := "+ps(x.rewrittenImages)+"\n";
 s+="theorem original_tableau : signature "+n+" original = imagesA := by decide +kernel\n";
 s+="theorem rewritten_tableau : signature "+n+" rewritten = imagesB := by decide +kernel\n";
 s+="theorem original_signed_matrix : checkImages "+n+" original imagesA = true := by decide +kernel\n";
 s+="theorem rewritten_signed_matrix : checkImages "+n+" rewritten imagesB = true := by decide +kernel\n";
 const names=["original_tableau","rewritten_tableau","original_signed_matrix","rewritten_signed_matrix"];
 if(x.status==="EQUIVALENT_CANDIDATE"){
  s+="theorem signed_equal : imagesA = imagesB := by decide +kernel\n";
  s+="theorem global_phase : globalPhaseCheck "+n+" original rewritten "+nat(x.pivot.column)+" "+nat(x.pivot.row)+" = true := by decide +kernel\n";
  names.push("signed_equal","global_phase");
 }else{
  const w=x.witness,q=w.generatorIndex%n,g=w.generatorIndex<n?{x:1<<q,z:0,k:0}:{x:0,z:1<<q,k:0};
  s+="def prep : List Gate := "+gs(w.preparation)+"\n";
  s+="theorem signed_different : imagesA ≠ imagesB := by decide +kernel\n";
  s+="theorem distinguishing_input : witnessCheck "+n+" original rewritten prep "+p(g)+" "+integer(w.originalExpectation)+" "+integer(w.rewrittenExpectation)+" = true := by decide +kernel\n";
  names.push("signed_different","distinguishing_input");
 }
 return s+names.map(x=>"#print axioms "+x).join("\n")+"\nend Certificate\n";
}
module.exports={generate};
