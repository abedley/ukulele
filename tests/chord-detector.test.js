// Unit test for the chord detector. Extracts the /*DSP*/ ... /*END DSP*/ block from index.html,
// synthesizes ukulele strums for every chord shape and checks each is recognized with no false positives.
// Run: node tests/chord-detector.test.js
const fs=require("fs"),path=require("path");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const dsp=html.slice(html.indexOf("/*DSP*/"),html.indexOf("/*END DSP*/"));
const D=new Function(dsp+";return{chroma,scoreAll,bestOf,accepts,CIDX}")();
const SH={C:[0,0,0,3],C7:[0,0,0,1],F:[2,0,1,0],G:[0,2,3,2],G7:[0,2,1,2],Am:[2,0,0,0],Dm:[2,2,1,0],Em:[0,4,3,2],A7:[0,1,0,0],D7:[2,2,2,3],D:[2,2,2,0],A:[2,1,0,0],Bb:[3,2,1,1],E7:[1,2,0,2]};
const OPEN=[67,60,64,69],sr=48000;
function strum(fr,seed,tOff,cents){const n=16384,b=new Float32Array(n);let r=seed;const rnd=()=>((r=(r*16807)%2147483647)/2147483647);
  fr.forEach((f,s)=>{const hz=440*2**((OPEN[s]+f-69+cents/100+(rnd()-.5)*.1)/12),amp=.5+rnd(),t0=s*.02;
    for(let i=0;i<n;i++){const t=i/sr+tOff-t0;if(t<0)continue;let v=0;for(let k=1;k<=8;k++)v+=Math.sin(2*Math.PI*hz*k*t+k)*(1/k**1.2)*Math.exp(-t*(1.5+k*.8));b[i]+=amp*v*.2}});
  for(let i=0;i<n;i++)b[i]+=(rnd()-.5)*.02;return b}
let fails=0,tot=0;const names=Object.keys(SH);
for(const nm of names)for(let seed=1;seed<=20;seed++){tot++;
  const sc=D.scoreAll(D.chroma(strum(SH[nm],seed*7919,.1+seed*.03,(seed%5-2)*6),sr,440));
  const fp=names.filter(o=>o!==nm&&D.accepts(sc,o));
  if(!D.accepts(sc,nm)||fp.length){fails++;console.log("FAIL",nm,"seed",seed,"best",D.bestOf(sc).name,"false+",fp.join(","))}}
console.log(`${tot-fails}/${tot} strums recognized correctly`);process.exit(fails?1:0);
