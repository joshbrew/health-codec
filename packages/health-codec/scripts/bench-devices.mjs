import { decodeAds131m08, decodeFreeEeg, createDeviceStream } from '../dist/local/devices/index.js';
const ads=new Uint8Array(225), free=new Uint8Array(397), wire=new Uint8Array([192,160,...free]);
const parser=createDeviceStream({profile:'freeeeg128',stream:'serial'});
let sink=0;
function bench(run,samplesPerPacket,rate){
  for(let i=0;i<200;i++)run(); const trials=[];
  for(let trial=0;trial<5;trial++){const start=performance.now();for(let i=0;i<5000;i++)run();trials.push((performance.now()-start)/5000);}
  trials.sort((a,b)=>a-b); const median=trials[2];return {medianMsPerPacket:median,estimatedCpuMsPerSecondAtNominalRate:median*rate/samplesPerPacket};
}
const result={kind:'synthetic Windows Node local decode/framing, owned copies enabled, median of five 5000-packet trials; not hardware/phone latency',node:process.version,ads8ch9samples:bench(()=>{sink+=decodeAds131m08(ads)[0].samples.eeg1.length;},9,250),freeEeg128:bench(()=>{sink+=decodeFreeEeg(free,128)[0].samples.eeg1.length;},1,250),freeEeg128Framed:bench(()=>parser.push(wire,p=>{sink+=p.raw.length;}),1,250),sink};
console.log(JSON.stringify(result,null,2));
