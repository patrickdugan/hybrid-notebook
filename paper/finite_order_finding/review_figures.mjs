import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
const colors={ink:"#203449",muted:"#536778",grid:"#dce4ea",teal:"#167c71",blue:"#256989",amber:"#aa643b",gray:"#7e8d9c"};
const e=s=>String(s).replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const sum=a=>a.reduce((s,x)=>s+x,0),bits=(i,n)=>i.toString(2).padStart(n,"0");
const text=(x,y,s,attr="")=>'<text x="'+x+'" y="'+y+'" '+attr+'>'+e(s)+'</text>';
const line=(x,y,X,Y,c=colors.grid,w=1,attr="")=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" '+attr+'/>';
const svg=(W,H,title,content)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><title>'+e(title)+'</title><rect width="'+W+'" height="'+H+'" fill="white"/><g font-family="Arial,Helvetica,sans-serif" fill="'+colors.ink+'">'+content+'</g></svg>\n';
function make(I){
 const bins=[5,6,10,11],b31=[6,7,13,19,25,26];
 const rate=(data,k,family,label,c)=>{const n=2048,a=sum([1,2].map(j=>sum(bins.map(b=>data["j"+j+"_"+k][bits(b,4)]??0)))),p=a/n,h=Math.sqrt(Math.log(2*family/.05)/(2*n));return {label,p,lo:p-h,hi:p+h,c}};
 const rows=[rate(I.shorCounts,"generic_exact",3,"Generic synthesis",colors.gray),rate(I.shorCounts,"structured_exact",3,"Structured synthesis",colors.teal),...[
 ["coherent4","Coherent baseline"],["block3","Block 3 (6 sites)"],["block2","Block 2 (5 sites)"],["recycle1","Recycle 1 (4 sites)"]].map(([k,l])=>rate(I.d4Counts,k,7,l,colors.blue))];
 const a=I.final10Analysis.raw.selected,b=I.periodConfirm.new_recovery;
 const final=[{label:"Feasibility",p:a.recovery,lo:a.interval[0],hi:a.interval[1],c:colors.amber},{label:"Confirmation",p:b.rate,lo:b.interval[0],hi:b.interval[1],c:colors.amber}];
 let g="";const X=x=>260+x*800;
 function panel(label,rs,top,u,ideal){
  const end=top+38*(rs.length-1);
  g+=text(24,top-29,label,'font-size="19" font-weight="bold"');
  for(let i=0;i<=6;i++){const x=X(i/8);g+=line(x,top-16,x,end+18);g+=text(x,end+35,(12.5*i).toString(),'font-size="13" text-anchor="middle" fill="'+colors.muted+'"')}
  g+=line(X(u),top-17,X(u),end+20,colors.gray,2,'stroke-dasharray="6 4"')+line(X(ideal),top-17,X(ideal),end+20,colors.teal,2,'stroke-dasharray="2 4"');
  rs.forEach((v,i)=>{const y=top+38*i;g+=text(24,y+5,v.label,'font-size="16"')+line(X(v.lo),y,X(v.hi),y,v.c,2.7)+line(X(v.lo),y-5,X(v.lo),y+5,v.c,2)+line(X(v.hi),y-5,X(v.hi),y+5,v.c,2)+'<circle cx="'+X(v.p)+'" cy="'+y+'" r="5.5" fill="'+v.c+'"/>'+text(X(v.hi)+10,y+5,(100*v.p).toFixed(2)+"%",'font-size="14"')});
 }
 panel("A. N = 7 | synthesis and recycling",rows,65,.25,.57676775);
 panel("B. N = 31 | ten-wire circuit",final,378,.1875,.6849552150719301);
 g+=text(560,482,"Accepted-order recovery (%)",'font-size="16" font-weight="bold" text-anchor="middle"');
 g+=line(210,511,251,511,colors.gray,2,'stroke-dasharray="6 4"')+text(262,516,"Uniform output",'font-size="14"')+line(427,511,468,511,colors.teal,2,'stroke-dasharray="2 4"')+text(480,516,"Ideal reference",'font-size="14"')+line(640,511,681,511,colors.blue,3)+text(693,516,"95% interval",'font-size="14"');
 const recovery=svg(940,536,"Order-finding recovery",g);
 const ideal=Array.from({length:32},(_,y)=>{let p=0;for(let r=0;r<5;r++){let re=0,im=0;for(let x=r;x<32;x+=5){const a=2*Math.PI*x*y/32;re+=Math.cos(a);im+=Math.sin(a)}p+=(re*re+im*im)/1024}return p});
 const hist=[["A. Ideal finite Fourier marginal","Accepted mass 68.50%",ideal,colors.teal],["B. Initial feasibility | 1,024 shots","Accepted 20.51%; TV 0.62636",Array.from({length:32},(_,y)=>(I.final10Counts.selected[bits(y,5)]??0)/1024),colors.blue],["C. Fresh confirmation | 4,096 shots","Accepted 18.21%; TV 0.67421",Array.from({length:32},(_,y)=>(I.periodConfirmCounts.selected[bits(y,5)]??0)/4096),colors.amber]];
 const L=76,R=907,w=(R-L)/32,scale=130/.22;let h="";
 hist.forEach(([label,sub,p,c],j)=>{const y=24+j*195,bot=y+159;h+=text(25,y,label,'font-size="17" font-weight="bold"')+text(R,y,sub,'font-size="13" text-anchor="end" fill="'+colors.muted+'"');
 for(const i of b31)h+='<rect x="'+(L+i*w)+'" y="'+(bot-130)+'" width="'+w+'" height="130" fill="#eef4f4"/><circle cx="'+(L+(i+.5)*w)+'" cy="'+(bot-139)+'" r="3.4" fill="'+colors.teal+'"/>';
 for(const v of [0,.05,.1,.15,.2])h+=line(L,bot-v*scale,R,bot-v*scale)+text(L-9,bot-v*scale+4,(100*v).toFixed(0),'font-size="12" text-anchor="end" fill="'+colors.muted+'"');
 p.forEach((v,i)=>{h+='<rect x="'+(L+i*w+2)+'" y="'+(bot-v*scale)+'" width="'+(w-4)+'" height="'+(v*scale)+'" fill="'+c+'"/>'});
 h+=line(L,bot-scale/32,R,bot-scale/32,colors.gray,1.4,'stroke-dasharray="5 3"');
 for(const i of [0,4,8,12,16,20,24,28,31])h+=text(L+(i+.5)*w,bot+17,i,'font-size="12" text-anchor="middle" fill="'+colors.muted+'"');
 });
 h+=text(18,306,"Probability (%)",'font-size="13" font-weight="bold" transform="rotate(-90 18 306)" text-anchor="middle"')+text(490,609,"Five-bit counting-register outcome (integer)",'font-size="15" font-weight="bold" text-anchor="middle"')+'<circle cx="285" cy="634" r="4" fill="'+colors.teal+'"/>'+text(296,639,"Accepted bins",'font-size="14"')+line(492,634,532,634,colors.gray,2,'stroke-dasharray="5 3"')+text(542,639,"Uniform 1/32",'font-size="14"');
 return {"recovery.svg":recovery,"ten_wire_histograms.svg":svg(940,653,"Ten-wire output distributions",h)};
}
const stableSVG=s=>s.replace(/(=")(-?\d+\.\d+)(?=")/g,(_,prefix,value)=>prefix+Number(value).toFixed(6));
const here=new URL("./",import.meta.url);
const manifest=JSON.parse(readFileSync(new URL("sources.json",here),"utf8")),I={};
for(const k of ["shorCounts","d4Counts","final10Counts","final10Analysis","periodConfirmCounts","periodConfirm"]){const s=manifest.inputs[k],b=readFileSync(new URL("../../"+s.path,here));const h=createHash("sha1").update(Buffer.concat([Buffer.from("blob "+b.length),Buffer.from([0])])).update(b).digest("hex");if(h!==s.git_blob)throw Error("figure source changed "+k);I[k]=JSON.parse(b.toString("utf8"))}
mkdirSync(new URL("figures/",here),{recursive:true});
for(const [name,raw] of Object.entries(make(I))){const content=stableSVG(raw);const p=new URL("figures/"+name,here);if(process.argv.includes("--check")){if(readFileSync(p,"utf8")!==content)throw Error("figure replay "+name)}else writeFileSync(p,content)}
console.log(JSON.stringify({figures:2,source_blobs:6,deterministic:true,new_qpu_seconds:0}));
