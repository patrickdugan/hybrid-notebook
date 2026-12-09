// Independent arithmetic replay of the frozen uniform-448 pilot.
// Node.js, standard library only; takes the nine_second_pilot directory from source commit ebd39732b7a7f5dca4d64fd760919ba80f154dc3.
// No network or IBM calls. Git blob identity is checked on every source byte.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const sourceCommit="ebd39732b7a7f5dca4d64fd760919ba80f154dc3";
const pins={
  "uniform_448_execution/counts.json": "904360f3d061ff10d9ee33ec1cc337c4df9367eb",
  "uniform_448_execution/analysis.json": "473171d1465dac0a5f2c24c706f8d32d800dce48",
  "uniform_448_execution/execution.json": "28163a5c65fbdf9aacc9d2dd98917cc29b173af3",
  "uniform_448_receipts/packet.json": "3f9562477e9ea342f4a5e75cc632a81c4a530e12",
  "uniform_448_execution/submission-resources.json": "1f051f58c993ad83f78a956613299e5de4a48fac"
};
function audit([counts,analysis,ex,packet,res]){
    const check=(v,m)=>{if(!v)throw Error(m)}, near=(a,b)=>Math.abs(a-b)<1e-12;
    const ideal=Array.from({length:16},(_,y)=>{let a=[0,0,0],b=[0,0,0];for(let x=0;x<16;x++){const t=-2*Math.PI*x*y/16;a[x%3]+=Math.cos(t);b[x%3]+=Math.sin(t)}return a.reduce((s,v,i)=>s+v*v+b[i]*b[i],0)/256});
    const acc=[5,6,10,11],half=Math.sqrt(Math.log(32/.05)/(2*448)),rows=[],controls=[],contrasts=[];
    check(packet.roster.length===16&&new Set(packet.roster.map(x=>x.id)).size===16,"roster");
    check(Object.keys(counts).length===16&&Object.keys(analysis.rows).length===16,"count keys");
    let checks=0;
    for(const {id,shots} of packet.roster){
        check(shots===448&&counts[id]&&analysis.rows[id],"denominator");
        check(Object.entries(counts[id]).every(([k,v])=>/^[01]{4}$/.test(k)&&Number.isInteger(v)&&v>=0),"histogram values");
        const h=Array.from({length:16},(_,i)=>counts[id][i.toString(2).padStart(4,"0")]??0);
        check(h.reduce((a,b)=>a+b,0)===448,"total "+id);
        const ar=analysis.rows[id];check(h.every((v,i)=>v===ar.counts[i]),"bin equality");checks+=16;
        const alg=/^a[4567]$/.test(id),target=alg?null:id.startsWith("p")?Number(id.slice(-1)):id.endsWith("_3")?15:0;
        const k=alg?acc.reduce((s,i)=>s+h[i],0):h[target],p=k/448,lower=Math.max(0,p-half),upper=Math.min(1,p+half);
        check(ar.shots===448&&ar.success_count===k&&near(p,ar.raw_rate)&&near(lower,ar.simultaneous_95_interval[0])&&near(upper,ar.simultaneous_95_interval[1]),"rate "+id);
        if(alg){const tv=h.reduce((s,v,i)=>s+Math.abs(v/448-ideal[i]),0)/2;check(near(tv,ar.tv_to_ideal),"TV");const w=packet.physical_fingerprints[id].physical_layout.length,cz=res.circuits.find(c=>c.id===id).counts.cz;check(w===Number(id[1])&&cz===({4:103,5:140,6:129,7:169})[w],"resource");rows.push({id,w,cz,n:448,k,p,lower,upper,tv})}
        else controls.push({id,k,n:448,p,lower,upper});
    }
    for(const [key,c] of Object.entries(analysis.contrasts)){const [a,b]=key.split("-").map(k=>analysis.rows[k]);check(near(a.raw_rate-b.raw_rate,c.difference)&&near(a.simultaneous_95_interval[0]-b.simultaneous_95_interval[1],c.simultaneous_rectangle_interval[0])&&near(a.simultaneous_95_interval[1]-b.simultaneous_95_interval[0],c.simultaneous_rectangle_interval[1]),"contrast "+key);contrasts.push({id:key,difference:c.difference,interval:c.simultaneous_rectangle_interval})}
    check(contrasts.length===6&&rows.length===4&&controls.length===12,"complete results");
    check(ex.total_shots===7168&&ex.actual_billed_qpu_seconds===4&&ex.remaining_account_seconds===5&&ex.one_guarded_submission===true&&ex.provider_fingerprints_verified===true&&ex.provider_parameters_equal_submitted===true&&ex.pubs_with_scheduler_timing===16,"execution receipt");
    rows.sort((a,b)=>a.w-b.w);controls.sort((a,b)=>a.id.localeCompare(b.id));contrasts.sort((a,b)=>a.id.localeCompare(b.id));
    const p=Object.fromEntries(rows.map(x=>[x.w,x.p]));
    return {scope:"independent raw-count and arithmetic readback of immutable receipts; no provider or new hardware execution",histogram_bins_checked:checks,rate_checks:16,contrast_checks:6,tv_checks:4,ideal_acceptance:acc.reduce((s,i)=>s+ideal[i],0),halfwidth:half,rows,controls,contrasts,controls_point_gt90:controls.filter(x=>x.p>.9).length,controls_simultaneous_lower_gt90:controls.filter(x=>x.lower>.9).length,factorial_descriptive:{encoding_coherent:p[6]-p[7],encoding_recycled:p[4]-p[5],recycling_full:p[5]-p[7],recycling_encoded:p[4]-p[6],interaction:p[4]-p[5]-p[6]+p[7]},algorithm_shots:1792,control_shots:5376,total_shots:7168,billed_qpu_s:4,remaining_reported_s:5,expanded_selected_campaign_if_included:{jobs:8,shots:72704,billed_qpu_s:36},confirmatory_claim:false,new_qpu_spent_s:0}
}
const dir=process.argv[2]; if(!dir)throw Error('Usage: node pilot_addendum_audit.mjs /path/to/pinned/nine_second_pilot');
const inputs=Object.entries(pins).map(([p,want])=>{const b=fs.readFileSync(path.join(dir,p));const h=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(h!==want)throw Error('source pin mismatch: '+p);return JSON.parse(b.toString('utf8'));});
console.log(JSON.stringify({source_commit:sourceCommit,source_blob_pins:pins,...audit(inputs)},null,2));
