import {createHealthApi} from '../dist/api/index.js';
import {pupilCoreDevice,readPupilCoreImage,createPupilCoreImageDecoder,createPupilCoreImageWorker,type PupilCoreClientOptions,type PupilCoreMessage,type PupilCoreYuvProfile,type PupilCoreYuvPlane} from '../dist/local/pupil-core.js';
declare const options:PupilCoreClientOptions;
const health=createHealthApi({eye:pupilCoreDevice({gaze:'gaze',pupil:'pupil',video:'frame',events:'annotation'},options)}),eye=await health.start('eye',{});
const gaze=await eye.getGaze();if(gaze.status==='ok'){const x:number=gaze.data.gaze.data.norm_pos[0];const t:number=gaze.data.gaze.data.timestamp;const diameter:number|undefined=gaze.data.gaze.data.base_data?.[0].diameter_3d;void [x,t,diameter];}
const pupil=await eye.getPupil();if(pupil.status==='ok'){const px:number=pupil.data.pupil.data.diameter;const mm:number|undefined=pupil.data.pupil.data.diameter_3d;void [px,mm];}
const video=await eye.getVideo();if(video.status==='ok'){const width:number=video.data.video.data.width;const encoded:Uint8Array|undefined=video.raw.attachments[0];void [width,encoded];}
const native=eye.api.connection().client;await native.notify('pupil_detector.set_enabled',{value:true,eye_id:0});await native.notify('pupil_detector.set_properties',{eye_id:1,detector_plugin_class_name:'Detector3DPlugin',values:{threshold:42}});await eye.command('sendEvent',{label:'stimulus',timestamp:1234.5,duration:.25});
// @ts-expect-error Detector properties require an explicit eye and plugin class.
await native.notify('pupil_detector.set_properties',{values:{x:1}});
// @ts-expect-error Unsupported measurements are absent in the concrete device hints.
await eye.getEeg();
// @ts-expect-error Core timestamps use native float seconds,not Neon bigint nanoseconds.
await native.call('setTime',{seconds:1234n});
// @ts-expect-error Native frame bytes are not automatically decoded to pixels.
if(video.status==='ok'){const pixels:Uint8Array=video.data.video.data.pixels;void pixels;}
declare const message:PupilCoreMessage;if(message.kind==='gaze'){const x:number=message.data.norm_pos[0];void x;}


await native.notify('frame_publishing.set_format',{format:'bgr'});
// @ts-expect-error Source supports four named formats,not an invented RGB/16-bit mode.
await native.notify('frame_publishing.set_format',{format:'rgb16'});
if(video.status==='ok'){
 const inspected=readPupilCoreImage(video.data.video);
 if(inspected.data.format==='jpeg'){const coding:'baseline'|'progressive'=inspected.data.coding;const encoded:Uint8Array=inspected.data.encoded;void[coding,encoded];}
 if(inspected.data.format==='bgr24'){const stride:number=inspected.data.stride;void stride;}
 const decoder=createPupilCoreImageDecoder();const image=await decoder.decode(video.data.video);
 const pixels:Uint8Array=image.data.pixels;const clock:number=image.data.timestamp;const raw:readonly Uint8Array[]=image.raw.raw;void[pixels,clock,raw];decoder.close();
 const worker=createPupilCoreImageWorker();await worker.decode(video.data.video,{transferInput:false});worker.close();
 // @ts-expect-error Camera image decoding requires a native frame message.
 await decoder.decode(gaze);
 const yuvProfile:PupilCoreYuvProfile={layout:'turbojpeg-planar',subsampling:'422',rgba:{matrix:'jpeg-bt601',range:'full',chromaReconstruction:'nearest'}};
 const yuv=readPupilCoreImage(video.data.video,{yuvProfile});
 if(yuv.data.format==='yuv-planar8'){
  const first:PupilCoreYuvPlane<'y'>=yuv.data.planes[0],stride:number=first.stride;
  const subsampling:'444'|'422'|'420'|'gray'|'440'|'411'=yuv.data.profile.subsampling;
  const native:Uint8Array=first.bytes;void[stride,subsampling,native];
  // @ts-expect-error Native planar YUV does not contain an inferred decoder color space or RGBA pixels.
  yuv.data.pixels;
 }
 const yuvWorker=createPupilCoreImageWorker({yuvProfile});const yuvRgba=await yuvWorker.decode(video.data.video);
 const selected:PupilCoreYuvProfile|undefined=yuvRgba.data.yuvProfile;void selected;yuvWorker.close();
 // @ts-expect-error Packed YUYV is not the audited TurboJPEG planar layout.
 createPupilCoreImageWorker({yuvProfile:{layout:'yuyv',subsampling:'422'}});
 // @ts-expect-error Limited-range video is not silently interpreted as full-range JPEG.
 createPupilCoreImageDecoder({yuvProfile:{layout:'turbojpeg-planar',subsampling:'420',rgba:{matrix:'jpeg-bt601',range:'limited',chromaReconstruction:'nearest'}}});
}
