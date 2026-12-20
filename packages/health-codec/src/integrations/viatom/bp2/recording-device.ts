import{createSource,type SourceIdentity}from"../../../core/index.js";
import{pullDevice,type PullRoute}from"../../../api/pull.js";
import{ViatomError}from"../types.js";import{viatomBound}from"../codec.js";import{encodeViatomFileName}from"../files.js";
import{createViatomBp2,snapshotBp2Native}from"./native.js";
import{bp2StoredPolicy,openViatomBp2Recording}from"./recording.js";
import type{ViatomBp2NativeOptions,ViatomBp2Metadata,ViatomBp2FileDownload,ViatomBp2FileOptions,ViatomBp2Close}from"./native-types.js";
import type{ViatomBp2StoredKind,ViatomBp2RecordingOptions,ViatomBp2Recording,ViatomBp2StoredMetadata,ViatomBp2StoredWave,ViatomBp2StoredBloodPressure,ViatomBp2StoredHeartRate}from"./recording-types.js";
export type ViatomBp2RecordingSource={readonly source:SourceIdentity}&(
  |{readonly open:(signal:AbortSignal)=>Uint8Array|Promise<Uint8Array>;readonly native?:never}
  |{readonly open?:never;readonly native:Omit<ViatomBp2NativeOptions,"source"|"signal">&{readonly fileName:string;readonly download?:Omit<ViatomBp2FileOptions,"signal">}}
);
export interface ViatomBp2RecordingAcquisition{readonly metadata:ViatomBp2Metadata;readonly download:Omit<ViatomBp2FileDownload,"bytes">;readonly close:ViatomBp2Close}
export type ViatomBp2RecordingDeviceOptions<K extends ViatomBp2StoredKind>=ViatomBp2RecordingOptions<K>&ViatomBp2RecordingSource&{readonly batchSamples?:number};
type Mapping<K>={readonly heartRate?:true;readonly profile?:true}&(K extends"ecg"?{readonly ecg?:true}:{readonly bloodPressure?:true});
type Keys<M>={[P in keyof M]-?:undefined extends M[P]?never:P}[keyof M];
export type ViatomBp2RecordingReading<K extends ViatomBp2StoredKind>={readonly source:SourceIdentity;readonly metadata:ViatomBp2StoredMetadata<K>}&(
  |{readonly kind:"bp2-recording-profile"}
  |{readonly kind:"bp2-recording-data";readonly block:ReturnType<ViatomBp2Recording<K>["readBlock"]>}
  |{readonly kind:"bp2-recording-heart-rate";readonly block:ReturnType<ViatomBp2Recording<K>["readHeartRateBlock"]>}
);
export interface ViatomBp2RecordingConnection<K extends ViatomBp2StoredKind>extends ViatomBp2Recording<K>{
  acquisition():ViatomBp2RecordingAcquisition|null;
  read(metric:K extends"ecg"?"ecg"|"heartRate":"bloodPressure"|"heartRate"):Promise<ViatomBp2RecordingReading<K>>;
}
type Data<P,K extends ViatomBp2StoredKind>=P extends"profile"?ViatomBp2StoredMetadata<K>:P extends"heartRate"?ViatomBp2StoredHeartRate:P extends"ecg"?ViatomBp2StoredWave:ViatomBp2StoredBloodPressure;
type Routes<M,K extends ViatomBp2StoredKind>={readonly[P in Keys<M>]:PullRoute<ViatomBp2RecordingConnection<K>,ViatomBp2RecordingReading<K>>&{select(r:ViatomBp2RecordingReading<K>):Data<P,K>|undefined}};
/** Finite stored ECG/BP and independent summary-HR handles,from host bytes or compact native END+close acquisition.
 * Native download/close completes before exposing a reader. No simultaneous file/live ownership or implicit file selection.
 */
export function viatomBp2RecordingDevice<const K extends ViatomBp2StoredKind,const M extends Mapping<K>>(mapping:M&Record<Exclude<keyof M,keyof Mapping<K>>,never>,input:ViatomBp2RecordingDeviceOptions<K>){
  const policy=bp2StoredPolicy(input),metric=policy.kind==="ecg"?"ecg":"bloodPressure",batch=viatomBound(input.batchSamples??256,1,4096);
  if(!mapping||!Object.keys(mapping).length||Object.entries(mapping).some(([k,v])=>![metric,"heartRate","profile"].includes(k)||v!==true)||
    (input.native!==undefined? !input.native||input.open!==undefined:typeof input.open!=="function"))throw new ViatomError("input");
  const source=createSource({...input.source,...(input.native?{deviceId:input.native.expectedDeviceId}:{})}),open=input.open,native=input.native?snapshotBp2Native({...input.native,source}):undefined,
    fileName=input.native?.fileName,download={...input.native?.download};
  if(native){encodeViatomFileName("oxy2",fileName!);viatomBound(download.maxBytes??4194304,1,67108864);viatomBound(download.maxChunks??8192,1,65536);viatomBound(download.timeoutMs??120000,1,3600000);if(download.onChunk!==undefined&&typeof download.onChunk!=="function")throw new ViatomError("input");}
  const routes=Object.fromEntries(Object.keys(mapping).map(k=>[k,{
    readerKey:k==="profile"?"metadata":k==="heartRate"?"summary-heart-rate":"recording-data",
    read:async(c:ViatomBp2RecordingConnection<K>):Promise<ViatomBp2RecordingReading<K>>=>k==="profile"?{kind:"bp2-recording-profile",source,metadata:c.metadata()}:c.read(k as K extends"ecg"?"ecg"|"heartRate":"bloodPressure"|"heartRate"),
    select:(r:ViatomBp2RecordingReading<K>):unknown=>k==="profile"?r.metadata:r.kind==="bp2-recording-data"&&k===metric&&r.block.count?r.block.data:r.kind==="bp2-recording-heart-rate"&&k==="heartRate"&&r.block.count?r.block.data:undefined,
  }]))as Routes<M,K>;
  return pullDevice<Record<string,never>,ViatomBp2RecordingConnection<K>,ViatomBp2RecordingReading<K>,Routes<M,K>>({id:`viatom:bp2-stored-${policy.kind}`,transport:source.transport,routes,
    connect:async(_input,signal)=>{
      let bytes:Uint8Array,receipt:ViatomBp2RecordingAcquisition|null=null;
      if(signal.aborted)throw new ViatomError("aborted");
      if(native){const client=createViatomBp2({...native,signal});let file:ViatomBp2FileDownload|undefined,metadata:ViatomBp2Metadata|undefined,failed=false,error:unknown;
        try{await client.ready;file=await client.readFile(fileName!,{...download,maxBytes:Math.min(download.maxBytes??4194304,policy.maxBytes),signal});metadata=client.metadata();}
        catch(e){failed=true;error=e;}
        const close=await client.close();if(failed)throw error;if(close.forced||!close.linkClosed||close.fileReadClosed!==true)throw new ViatomError("transport");
        const{bytes:body,...details}=file!;bytes=body;receipt={metadata:metadata!,download:details,close};
      }else bytes=await open!(signal);
      if(signal.aborted)throw new ViatomError("aborted");const reader=openViatomBp2Recording(bytes,policy);
      return{get closed(){return reader.closed;},metadata:()=>reader.metadata(),bytes:()=>reader.bytes(),readBlock:n=>reader.readBlock(n),readHeartRateBlock:()=>reader.readHeartRateBlock(),close:()=>reader.close(),acquisition:()=>receipt?structuredClone(receipt):null,
        read:async key=>{if(key!==metric&&key!=="heartRate")throw new ViatomError("input");return key==="heartRate"?{kind:"bp2-recording-heart-rate",source,metadata:reader.metadata(),block:reader.readHeartRateBlock()}:{kind:"bp2-recording-data",source,metadata:reader.metadata(),block:reader.readBlock(batch)};},
      };
    },isDone:r=>r.kind!=="bp2-recording-profile"&&r.block.done,
  });
}
