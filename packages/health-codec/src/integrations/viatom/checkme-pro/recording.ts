import{ViatomError}from"../types.js";
import{viatomBound,viatomBytes}from"../codec.js";
import{openCheckmeEcg21}from"../checkme/ecg21.js";
import type{ViatomCheckmeProRecordingOptions,ViatomCheckmeProRecording,ViatomCheckmeProSleepOptions,ViatomCheckmeProSleep}from"./recording-types.js";
/** Internal validation/snapshot used before finite/native common setup. */
export function proRecordingPolicy(options:ViatomCheckmeProRecordingOptions){
 if(!options||options.profile!=="checkme-pro-ecg-21-v1"||options.checksum!=="preserve")throw new ViatomError("input");
 const calibration=options.calibration??"native-counts";
 if(!["native-counts","documented-0.0012820952991323","sdk-4033/3145632"].includes(calibration))throw new ViatomError("input");
 viatomBound(options.maxBytes??4194304,21,67108864);viatomBound(options.maxSamples??1000000,0,8000000);
 return{...options,calibration};
}
/** Selected Pro stored500Hz ECG+u16 HR on canonical strict21-byte file engine. Original stored samples only;no SDK interpolation. */
export function openViatomCheckmeProRecording(input:Uint8Array,options:ViatomCheckmeProRecordingOptions):ViatomCheckmeProRecording{
 const o=proRecordingPolicy(options),calibration=o.calibration;
 const r=openCheckmeEcg21(input,{...o,scale:calibration==="native-counts"?null:calibration==="documented-0.0012820952991323"?n=>n*0.0012820952991323:n=>(n*4033)/3145632});
 return{
  get closed(){return r.closed;},bytes:()=>r.bytes(),close:()=>r.close(),
  metadata(){const m=r.metadata(),s=m.summary;return{profile:m.profile,bytes:m.bytes,header:m.header,integrity:m.integrity,heartRateBytes:m.heartRateBytes,waveBytes:m.waveBytes,heartRateSamples:m.heartRateSamples,samples:m.samples,sdkRecordingTime:m.recordingSeconds,documentedSampleRateHz:500,heartRateSampleRateHz:null,clockBasis:m.clockBasis,calibration:m.calibration,summary:{heartRate:s.heartRate,stRaw:s.stRaw,stScaled:s.stMillivolts,qrsRaw:s.qrsMilliseconds,pvcsRaw:s.pvcs,qtcRaw:s.qtcMilliseconds,qtRaw:s.qtMilliseconds,measureMode:s.measureMode,filterMode:s.filterMode,diagnosis:s.diagnosis}};},
  readBlock:n=>r.readBlock(n),
  readHeartRateBlock(n){const b=r.readHeartRateBlock(n);return{...b,data:{values:b.data.values,raw:b.data.raw,unit:"bpm",sampleRateHz:null,validity:"not-specified",clockBasis:"sample-index"}};},
 };
}
export function proSleepPolicy(options:ViatomCheckmeProSleepOptions){
 if(!options||options.profile!=="checkme-pro-sleep-2byte-v1"||options.checksum!=="preserve")throw new ViatomError("input");
 const max=viatomBound(options.maxBytes??4194304,0,67108864),limit=viatomBound(options.maxPoints??1000000,0,8000000);
 return{...options,maxBytes:max,maxPoints:limit};
}
/** Selected headerless Pro sleep file:one native SpO2/pulse u8 pair every two seconds. No stage/threshold/UTC/validity inference. */
export function openViatomCheckmeProSleep(input:Uint8Array,options:ViatomCheckmeProSleepOptions):ViatomCheckmeProSleep{
 const o=proSleepPolicy(options),max=o.maxBytes,limit=o.maxPoints;
 if(!(input instanceof Uint8Array)||(typeof SharedArrayBuffer!=="undefined"&&input.buffer instanceof SharedArrayBuffer))throw new ViatomError("input");
 if(input.length>max)throw new ViatomError("capacity");if(input.length%2)throw new ViatomError("format");
 const points=input.length/2;if(points>limit)throw new ViatomError("capacity");let bytes:Uint8Array|undefined=viatomBytes(input,0,max),cursor=0;
 const check=()=>{if(!bytes)throw new ViatomError("closed");};
 return{
  get closed(){return !bytes;},metadata(){check();return{profile:o.profile,bytes:bytes!.length,points,stride:2,integrity:"unverified",pointIntervalSeconds:2,sampleRateHz:0.5,clockBasis:"point-index"};},
  bytes(){check();return bytes!.slice();},
  readBlock(count=256){check();count=Math.min(viatomBound(count,1,4096),points-cursor);const start=cursor,end=start+count,raw=bytes!.slice(start*2,end*2),oxygenSaturation=new Uint8Array(count),pulseRate=new Uint8Array(count);for(let i=0;i<count;i++){oxygenSaturation[i]=raw[2*i];pulseRate[i]=raw[2*i+1];}cursor=end;return{start,count,done:end===points,data:{oxygenSaturation,pulseRate,raw,startPoint:start,pointIntervalSeconds:2,sampleRateHz:0.5,clockBasis:"point-index",validity:"not-specified"}};},
  close(){bytes=undefined;return{forced:false};},
 };
}
