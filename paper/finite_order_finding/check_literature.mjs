import {readFileSync} from "node:fs";
const here=new URL("./",import.meta.url),read=n=>readFileSync(new URL(n,here),"utf8");
const ck=(x,m)=>{if(!x)throw Error(m)};
const b=JSON.parse(read("literature.json")),R=b.references;
const p=read("MANUSCRIPT.md"),sections=p.split("\n## References\n");
ck(sections.length===2,"reference section");
ck(R.length===43&&new Set(R.map(r=>r.key)).size===R.length,"unique roster");
const refs=sections[1].trim().split("\n").filter(l=>/^\d+\. /.test(l));
ck(refs.length===R.length,"display reference count");
const bib=read("references.bib"),used=new Set();
for(const x of sections[0].matchAll(/\[(\d+(?:\s*,\s*\d+)*)\]/g))for(const n of x[1].split(","))used.add(Number(n.trim()));
for(let i=0;i<R.length;i++){
 const r=R[i];ck(r.number===i+1&&r.year<=2026&&r.status&&r.relation,"record schema");
 ck(refs[i].startsWith(r.number+". ")&&refs[i].includes(r.title)&&refs[i].includes("("+r.url+")"),"reference mismatch "+r.key);
 ck(bib.includes("@"+r.type+"{"+r.key+",")&&bib.includes(r.url),"BibTeX mismatch "+r.key);
 ck(used.has(r.number),"uncited reference "+r.number);
 if(r.author==="{OpenAI}")ck(r.url.includes(b.openai_math_snapshot)&&r.source.includes(b.openai_math_snapshot)&&/^[0-9a-f]{40}$/.test(r.readme_git_blob),"OpenAI source pin");
}
ck([...used].every(n=>n>=1&&n<=R.length),"undefined citation");
ck([...used].every((n,i)=>n===i+1),"references not in first-appearance order");
console.log(JSON.stringify({citation_audit:true,references:R.length,new_references:R.length-10,references_2026:R.filter(r=>r.year===2026&&r.author!=="{IBM Quantum}").length,openai_pinned_references:R.filter(r=>r.author==="{OpenAI}").length,all_in_text:true,network_requests:0}));
