"use strict";
const {cases,modes,solve}=require('./batch');
const {ok}=require('./kernel');
const s=cases[Number(process.argv[2])];ok(s,'case');const a=solve(s,'forward'),arms=[];let checks=0;
for(const m of modes.slice(1)){
 const z=solve(s,m);ok(z.rows.length===a.rows.length,'row count');
 for(let i=0;i<a.rows.length;i++){const [v,r,D]=a.rows[i],[w,t,E]=z.rows[i];ok(v===w&&D===E&&t>=r&&200n*t<=D,'paired exact interval');if(m==='orbit'||m==='proportional')ok(t===r,'exact forward radius');checks+=m==='orbit'||m==='proportional'?5:4}
 if(!s.shape.startsWith('fixed')){const E=Math.floor(s.E/2),p=solve({...s,E},m);ok(JSON.stringify(p.prefix)===JSON.stringify(z.prefix.slice(0,E)),'prefix nonanticipation');checks++}
 arms.push({mode:m,...z.metrics,prefix:z.prefix.map(x=>({epoch:x.epoch,queries:x.queries,counts:x.counts}))});
}
console.log(JSON.stringify({case:s,queries:a.rows.length,checks,forward:a.metrics,arms}));
