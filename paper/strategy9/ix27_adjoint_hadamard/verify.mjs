import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
function compare(a,b,path){
 if(typeof a==='number'){assert(typeof b==='number'&&Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-9+1e-10*Math.abs(a),path);return;}
 if(a!==null&&typeof a==='object'){assert(b!==null&&typeof b==='object',path);assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),path);for(const k of Object.keys(a))compare(a[k],b[k],path+'.'+k);return;}
 assert.equal(a,b,path);
}
for(const [i,name] of [[2,'adjoint_results.json'],[3,'event_results.json']])compare(read(new URL(name,import.meta.url)),read(process.argv[i]),name);
console.log('IX-27 archived replay: PASS');
