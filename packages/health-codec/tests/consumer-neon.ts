import {createHealthApi} from '../dist/api/index.js';
import {createNeonVideoDecoder,type NeonVideoResult} from '../dist/local/neon.js';
import {createNeonAacDepacketizer,parseNeonAacConfiguration} from '../dist/local/neon.js';
import {createNeonAudioDecoder,type NeonAudioResult} from '../dist/local/neon.js';
import {createNeonWebSocketStreamFactory,createNeonRtspInterleavedDecoder,type NeonWebSocketStreamPort} from '../dist/local/neon.js';
import {neonDevice,createNeonClient,createNeonH264Depacketizer,createNeonH264AccessUnitAssembler,parseNeonH264Configuration,neonH264AnnexB,type NeonSessionOptions,type NeonStreamPort,type NeonGaze,type NeonImu} from '../dist/local/neon.js';
declare const options:NeonSessionOptions,port:NeonStreamPort;
const browserStream=createNeonWebSocketStreamFactory({host:'127.0.0.1',socketFactory:(url,protocol)=>new WebSocket(url,protocol)});
const browserDevice=neonDevice({gaze:'gaze'}, {...options,connectionType:'WEBSOCKET',openStream:browserStream});void browserDevice;
declare const webSocketPort:NeonWebSocketStreamPort;
const queued:number=webSocketPort.stats().queuedBytes;void queued;
const rtspParser=createNeonRtspInterleavedDecoder();for(const record of rtspParser.push(new Uint8Array())){
 if(record.kind==='response'){const status:number=record.status,body:Uint8Array=record.body;void[status,body];}
 else {const channel:number=record.channel,bytes:Uint8Array=record.bytes;void[channel,bytes];}
 // @ts-expect-error Native transport framing does not invent decoded sensor values or source UTC.
 record.timestampUnixNs;
}
rtspParser.close();
// @ts-expect-error No Axis token fallback or implicit cross-host endpoint is exposed.
createNeonWebSocketStreamFactory({host:'127.0.0.1',tokenUri:'https://other.invalid/token'});
const health=createHealthApi({eyes:neonDevice({gaze:'gaze',pupil:'gaze',accelerometer:'imu',video:'world',audio:'audio',events:'eye_events'},options)}),eyes=await health.start('eyes',{});
const gaze=await eyes.getGaze();if(gaze.status==='ok'){const sample:NeonGaze=gaze.data.gaze.readings[0].data;if(sample.format==='dual-monocular'){const x:number=sample.left.x;void x;}else {const x:number=sample.x;void x;}if(sample.format==='eyestate'){const diameterMm:number=sample.pupil_diameter_left;void diameterMm;}const t:bigint|undefined=gaze.raw.readings[0].timestampUnixNs;void t;}
const motion=await eyes.getAccelerometer();if(motion.status==='ok'){const imu:NeonImu=motion.data.accelerometer.readings[0].data;const t:bigint|undefined=imu.tsNs;const z:number|undefined=imu.accelData?.z;void [t,z];}
const video=await eyes.getVideo();if(video.status==='ok'){const payload:Uint8Array=video.data.video.readings[0].data.payload;const fmtp:string|undefined=video.data.video.readings[0].descriptor.fmtp;void [payload,fmtp];}
const native=eyes.api.connection().client,event=await native.call('sendEvent',{name:'stimulus',timestamp:1800000000000000123n});const t:number|bigint=event.data.result.timestamp;void t;
await eyes.command('sendEvent',{name:'stimulus',timestamp:1800000000000000123n});
const raw=await native.call('getCalibration',undefined);const bytes:Uint8Array=raw.data;void bytes;
for await(const update of native.watchStatus()){const sourceText:string|undefined=update.sourceText;void sourceText;break;}
// @ts-expect-error An unregistered sensor getter is not present in the concrete type.
eyes.getEeg();
// @ts-expect-error Audio is an encoded RTP packet, not silently decoded PCM.
video.status==='ok'&&video.data.video.readings[0].data.pcm;
// @ts-expect-error Native event timestamp input is exact bigint nanoseconds.
native.call('sendEvent',{name:'bad',timestamp:1800000000000000123});
// @ts-expect-error Unsupported camera controls are not exposed as native options.
native.call('setCameraControl',{exposure:'manual'});
// @ts-expect-error Native template answers are arrays of strings, not simplified scalar guesses.
native.call('setTemplateData',{question:42});
// @ts-expect-error No invented transport for eye streams.
neonDevice({gaze:'pupil-direct'},options);
void [port,createNeonClient];

if(video.status==='ok'){
 const first=video.data.video.readings[0];
 const config=parseNeonH264Configuration(first.descriptor);const mode:0|1=config.packetizationMode;void mode;
 const h264=createNeonH264Depacketizer({source:first.source,descriptor:first.descriptor});
 for(const event of h264.push(first)){
  if(event.data.kind==='nal-units'){const bytes:Uint8Array=neonH264AnnexB(event.data.units);const time:bigint|undefined=event.data.timestampUnixNs;void[bytes,time];}
  else {const reason:string=event.data.reason;void reason;}
  const original:Uint8Array=event.raw.readings[0].packet.raw;void original;
 }
 // @ts-expect-error H264 consumes video RTP readings,not physiological gaze data.
 h264.push({sensor:'gaze'});
 h264.close();
 const pictures=createNeonH264AccessUnitAssembler({source:first.source,descriptor:first.descriptor});
 for(const event of pictures.push(first)){
  if(event.data.kind==='access-unit'){
   const codec:string=event.data.sequence.codec,width:number=event.data.sequence.crop.width;
   const nativeSps:Uint8Array=event.data.parameterSets.sequence,frame:number=event.data.firstSlice.frameNum;
   const boundary:'next-picture'|'non-vcl'|'end-sequence'|'end-stream'=event.data.boundary.kind;
   void [codec,width,nativeSps,frame,boundary];
   // @ts-expect-error Access-unit parsing does not fabricate decoded pixels.
   event.data.rgba;
  }else{const reason:string=event.data.reason;void reason;
   // @ts-expect-error A discard does not establish an active picture context.
   event.data.firstSlice;
  }
  const clock:bigint|undefined=event.data.timestampUnixNs;
  const packet:Uint8Array=event.raw.boundaryReadings[0].packet.raw;void[clock,packet];
 }
 // @ts-expect-error Audio RTP readings cannot enter the video assembler.
 pictures.push({sensor:'audio'});
 pictures.close();
 const decoder=createNeonVideoDecoder({source:first.source,descriptor:first.descriptor,
  VideoDecoder:globalThis.VideoDecoder,EncodedVideoChunk:globalThis.EncodedVideoChunk,
  onResult:async (result,signal)=>{
   const typed:NeonVideoResult=result;const cancelled:boolean=signal.aborted;void[typed,cancelled];
   const nativeTime:bigint|undefined=result.data.timestampUnixNs;void nativeTime;
   if(result.data.kind==='rgba'){
    const pixels:Uint8Array=result.data.pixels,ticks:bigint=result.data.relativeRtpTicks;
    const codec:string=result.data.codec,rectX:number=result.data.decoderGeometry.visibleRect.x;void[pixels,ticks,codec,rectX];
   }else{
    const reason:string=result.data.reason;void reason;
    // @ts-expect-error A video discard never fabricates RGBA pixels.
    result.data.pixels;
   }
   const nativeRtp:Uint8Array=result.raw.readings[0].packet.raw;void nativeRtp;
  }});
 await decoder.push(first);await decoder.finish();
 // @ts-expect-error Audio input is not a video-decoder reading.
 decoder.push({sensor:'audio'});
}
const audio=await eyes.getAudio();
if(audio.status==='ok'){
 const first=audio.data.audio.readings[0],config=parseNeonAacConfiguration(first.descriptor);
 const rate:number=config.sampleRate,channels:number=config.channels,samples:960|1024=config.frameSamples;
 const asc:Uint8Array=config.description,sbr:false|undefined=config.signaledSbr;void[rate,channels,samples,asc,sbr];
 const codec=createNeonAacDepacketizer({source:first.source,descriptor:first.descriptor});
 for(const event of codec.push(first)){
  if(event.data.kind==='access-units'){
   const encoded:Uint8Array=event.data.units[0].bytes,offset:number=event.data.units[0].offsetTicks;void[encoded,offset];
   // @ts-expect-error AAC units are encoded bytes,not silently decoded PCM samples.
   event.data.units[0].pcm;
  }else{const reason:string=event.data.reason;void reason;}
  const native:Uint8Array=event.raw.readings[0].packet.raw,utc:bigint|undefined=event.data.timestampUnixNs;void[native,utc];
 }
 // @ts-expect-error Video readings cannot enter the audio depacketizer.
 codec.push({sensor:'world'});
 codec.close();
 usePcm();
 function usePcm(){
  const pcm=createNeonAudioDecoder({source:first.source,descriptor:first.descriptor,
   AudioDecoder:globalThis.AudioDecoder,EncodedAudioChunk:globalThis.EncodedAudioChunk,onResult:(result,signal)=>{
   const typed:NeonAudioResult=result,aborted:boolean=signal.aborted;void[typed,aborted];
   const contribution=result.raw.contributions[0],ticks:bigint=contribution.input.relativeRtpTicks;
   const original:Uint8Array=contribution.input.encoded.raw.readings[0].packet.raw;
   const offset:number=contribution.offsetFrames;void[ticks,original,offset];
   const encodedBytes:Uint8Array=contribution.input.encoded.data.units[contribution.input.unitIndex].bytes;void encodedBytes;
   if(result.data.kind==='pcm'){
    const samples:Float32Array=result.data.planes[0],rate:number=result.data.sampleRate;
    const presentation:number=result.data.decoderTimestampUs;void[samples,rate,presentation];
    // @ts-expect-error Relative decoder time does not establish source UTC.
    result.data.timestampUnixNs;
   }else{
    const missing:number|undefined=result.data.frames;void missing;
    // @ts-expect-error Discards never contain fabricated audio.
    result.data.planes;
   }
  }});
  // @ts-expect-error A video reading cannot enter the audio decoder.
  pcm.push({sensor:'world'});
  pcm.close();
 }
}
