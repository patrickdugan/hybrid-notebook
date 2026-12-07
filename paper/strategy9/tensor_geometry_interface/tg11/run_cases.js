#!/usr/bin/env node
'use strict';
// Load the frozen recovery solver unchanged; restrict the roster before calling run.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const file=path.join(__dirname,'recovery.js');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);
m._compile(fs.readFileSync(file,'utf8')+'\nmodule.exports={run,G};\n',file);
const {run,G}=m.exports;
const d=Number(process.argv[2]),reps=Number(process.argv[3]),ids=process.argv.slice(4).map(Number);
const cases=G[2].cases.filter(c=>c.d===d&&ids.includes(c.id));
if(cases.length!==ids.length||!ids.length)throw Error('invalid case selection');
G[2].cases=cases;
console.log(JSON.stringify(run(d,reps)));
