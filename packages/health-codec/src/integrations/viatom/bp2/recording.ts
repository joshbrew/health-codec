import{ViatomError}from"../types.js";import{viatomBound,viatomBytes}from"../codec.js";
import type{ViatomBp2StoredKind,ViatomBp2RecordingOptions,ViatomBp2Recording,ViatomBp2StoredMetadata,ViatomBp2StoredBloodPressure,ViatomBp2StoredEcgSummary,ViatomBp2Diagnosis,ViatomBp2StoredWave}from"./recording-types.js";
export function bp2StoredPolicy<K extends ViatomBp2StoredKind>(input:ViatomBp2RecordingOptions<K>){
  if(!input||input.profile!=="bp2-sdk139-stored"||!["ecg","blood-pressure"].includes(input.kind)||input.checksum!=="preserve"||!["native-counts","sdk-0.003098"].includes(input.calibration??"native-counts"))throw new ViatomError("input");
  return{...input,expectedVersion:viatomBound(input.expectedVersion,0,255),calibration:input.calibration??"native-counts",maxBytes:viatomBound(input.maxBytes??4194304,19,67108864),maxSamples:viatomBound(input.maxSamples??2000000,0,8000000)};
}
/** Manufacturer-authored diagnostic bits with FFFFFFFF/FFFFFFFE sentinel precedence. No clinical computation. */
export function bp2Diagnosis(n:number):ViatomBp2Diagnosis{
  const special=n>=0xfffffffe,flag=(mask:number)=>!special&&!!(n&mask);
  return{raw:n,sdkSignedCode:n|0,status:n===0?"regular":n===0xffffffff?"poor-signal":n===0xfffffffe?"lead-off":"flags",fastHeartRate:flag(1),slowHeartRate:flag(2),irregular:flag(4),pvcs:flag(8),heartPause:flag(16),fibrillation:flag(32),wideQrs:flag(64),prolongedQtc:flag(128),shortQtc:flag(256),unknownBits:special?0:(n&0xfffffe00)>>>0};
}
/** Selected SDK1.3.9 stored file:BP audited19-byte prefix or ECG48-byte header+even LE16 tail.
 * Explicit version/type;single owned snapshot,bounded sequential ECG decode,independent summary-HR cursor.
 */
export function openViatomBp2Recording<const K extends ViatomBp2StoredKind>(input:Uint8Array,options:ViatomBp2RecordingOptions<K>):ViatomBp2Recording<K>{
  const o=bp2StoredPolicy(options),ecg=o.kind==="ecg",headerBytes=ecg?48:19;
  if(!(input instanceof Uint8Array))throw new ViatomError("input");if(input.length<headerBytes||(ecg&&(input.length-48)%2))throw new ViatomError("format");
  if(input.length>o.maxBytes)throw new ViatomError("capacity");const samples=ecg?(input.length-48)/2:1;if(ecg&&samples>o.maxSamples)throw new ViatomError("capacity");
  const bytes=viatomBytes(input,headerBytes,o.maxBytes),d=new DataView(bytes.buffer),u16=(at:number)=>d.getUint16(at,true);
  if(bytes[0]!==o.expectedVersion||bytes[1]!== (ecg?2:1))throw new ViatomError("format");
  const bp:ViatomBp2StoredBloodPressure|undefined=ecg?undefined:{measureModeRaw:bytes[6],measureIntervalRaw:u16(7),uploadFlagsRaw:bytes[9],uploaded:!!(bytes[9]&1),taskId:bytes[9]>>>1,statusCodeRaw:bytes[10],systolicRaw:u16(11),diastolicRaw:u16(13),meanRaw:u16(15),pulseRate:bytes[17],resultCodeRaw:bytes[18],sdkArrhythmia:bytes[18]===1,pressureUnit:"native",raw:bytes.slice(0,19)};
  const summary:ViatomBp2StoredEcgSummary|ViatomBp2StoredBloodPressure=bp??{uploadFlagsRaw:bytes[9],uploaded:!!(bytes[9]&1),recordingSecondsRaw:d.getUint32(10,true),sdkRecordingSeconds:d.getInt32(10,true),resultRaw:d.getUint32(16,true),diagnosis:bp2Diagnosis(d.getUint32(16,true)),heartRate:u16(20),qrsRaw:u16(22),pvcsRaw:u16(24),qtcRaw:u16(26),cableCodeRaw:bytes[28],connectedCable:bytes[28]===1};
  const metadata={profile:o.profile,kind:o.kind,version:bytes[0],fileType:bytes[1],measurementTimeRawSeconds:d.getUint32(2,true),clockBasis:"device-local-seconds",integrity:"unverified",bytes:bytes.length,samples,sampleRateHz:ecg?125:null,header:bytes.slice(0,headerBytes),unparsedBytes:ecg?0:bytes.length-19,summary}as ViatomBp2StoredMetadata<K>;
  let closed=false,position=0,hrRead=false;const check=()=>{if(closed)throw new ViatomError("closed");};
  return{get closed(){return closed;},metadata(){check();return structuredClone(metadata);},bytes(){check();return bytes.slice();},
    readBlock(requested=256){check();const n=viatomBound(requested,1,4096),start=position,count=Math.min(n,samples-position);position+=count;
      if(!ecg)return{start,count,done:position===samples,data:structuredClone(bp!)}as ReturnType<ViatomBp2Recording<K>["readBlock"]>;
      const raw=bytes.slice(48+start*2,48+(start+count)*2),v=new DataView(raw.buffer),values=new Int16Array(count),millivolts=o.calibration==="sdk-0.003098"?new Float64Array(count):null;
      for(let i=0;i<count;i++){values[i]=v.getInt16(i*2,true);if(millivolts)millivolts[i]=values[i]*0.003098;}
      const data:ViatomBp2StoredWave={values,unit:"native-count",sampleRateHz:125,startSample:start,millivolts,calibration:o.calibration,validity:"not-specified",clockBasis:"sample-index",raw};
      return{start,count,done:position===samples,data}as ReturnType<ViatomBp2Recording<K>["readBlock"]>;
    },
    readHeartRateBlock(){check();const count=hrRead?0:1,start=hrRead?1:0;hrRead=true;const value=ecg?(summary as ViatomBp2StoredEcgSummary).heartRate:bp!.pulseRate;
      return{start,count,done:true,data:{values:count?Uint16Array.of(value):new Uint16Array(),unit:"bpm",sampleRateHz:null,origin:"recording-summary",validity:"not-specified",clockBasis:"record-index"}};},
    close(){closed=true;},
  };
}
