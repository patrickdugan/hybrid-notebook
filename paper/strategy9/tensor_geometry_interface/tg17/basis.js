'use strict';
const {basis}=require(process.env.TG17_KERNEL||'../../ix48_lifetime_admission/kernel');
for(const d of [16,128,512]){const b=basis(d);for(let i=0;i<d;i++)console.log([d,i,b.m[i].toString(),b.r[i].toString()].join(' '));}
