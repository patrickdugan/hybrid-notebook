'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=fs.mkdtempSync(path.join(process.argv[2],'atd-controls-'));
const cache=require('../arith_tensor_dynamics_21/cache.cjs');
const context=require('../arith_tensor_dynamics_21/interval.cjs');
const atoms=cache(100000,37,dir,context);
const rows=[...atoms.stream()],lookup=new Map(rows.map(z=>[z.n,z]));
assert.equal(rows.length,lookup.size);
const primes=new Uint8Array(100001),known=new Set();
for(let p=2;p<primes.length;p++)if(!primes[p]){
 for(let n=2*p;n<primes.length;n+=p)primes[n]=1;
 for(let n=p,m=1;n<primes.length;n*=p,m++){
  const row=lookup.get(n);assert(row&&row.p===p&&row.m===m);
  known.add(n);
 }
}
assert.equal(rows.length,known.size);
assert.equal(cache(100000,37,dir,context).root,atoms.root);
const prefix=cache(65535,37,dir,context);
assert.deepEqual([...prefix.stream()],rows.filter(a=>a.n<65536));
const marker=fs.readdirSync(dir).find(x=>x.endsWith('-0.sha256'));
const id=fs.readFileSync(path.join(dir,marker),'utf8').trim();
fs.appendFileSync(path.join(dir,id+'.json'),' ');
assert.throws(()=>cache(100000,37,dir,context),/corrupted cache/);
assert.throws(()=>require('../arith_tensor_dynamics_21/coefficients.cjs')(2,512,32,1n,dir),/range/);
assert.throws(()=>context(41));
assert.throws(()=>context(32).plan(127));
const run=require('../arith_tensor_dynamics_21/run.cjs');
assert.throws(()=>run(3,512,1,dir,48),/mesh/);
assert.throws(()=>run(3,512,24,dir,16),/accuracy/);
const tiny=path.join(dir,'small');
const basic=run(3,512,1,tiny,16);
assert.equal(basic.digits,32);
assert.deepEqual(run(3,512,1,tiny,16),basic);
const coefficients=require('../arith_tensor_dynamics_21/coefficients.cjs');
assert.throws(()=>coefficients(3,512,32,1n,tiny),/increase lattice precision/);
const precise=coefficients(3,512,37,10n**13n,tiny);
assert(precise.blocked.degree>basic.blocked.degree);
const old=cache.load(tiny,basic.coefficients);
for(const [k,[lo,hi]] of precise.coeff.entries()){
 const [a,b]=old.coeff[k].map(BigInt);
 assert(lo<=b*100000n&&hi>=a*100000n);
}
