import {ViatomError}from"../types.js";
import {decodeCheckme43,createCheckme43Decoder}from"../checkme/stream-codec.js";
import type {ViatomCheckmeStreamDecoder}from"../checkme/stream-types.js";
import type {ViatomCheckmeProLiveDecodeOptions,ViatomCheckmeProLiveDecoderOptions,ViatomCheckmeProLiveData}from"./live-types.js";
/** Private explicit Pro policy. No Monitor25Hz or Monitor README scale inference. */
export function proLivePolicy(o:ViatomCheckmeProLiveDecodeOptions){
  if(!o||o.profile!=="checkme-pro-live-a55a43-v1"||(o.headerByte3!=="preserve"&&(!Number.isInteger(o.headerByte3)||o.headerByte3<0||o.headerByte3>255)))throw new ViatomError("input");
  const calibration=o.calibration??"native-counts";
  if(!["native-counts","documented-0.010769600512711","sdk-4033/393204*1.05"].includes(calibration))throw new ViatomError("input");
  return {profile:o.profile,headerByte3:o.headerByte3,calibration};
}
/** Exact43-byte unsolicited Pro frame,five signed ECG/five unsigned pulse words,raw native status/analysis and separate optional scale. */
export function decodeViatomCheckmeProLive(input:Uint8Array,options:ViatomCheckmeProLiveDecodeOptions):ViatomCheckmeProLiveData{
  const o=proLivePolicy(options);
  return decodeCheckme43(input,{...o,sampleRateHz:125,ppgSampleRateHz:null,scale:o.calibration==="native-counts"?null:o.calibration==="documented-0.010769600512711"?[0.010769600512711,1,1]:[4033,393204,1.05]});
}
/** Same bounded prefix/framing grammar as the inspected Monitor dialect;family policy remains explicit. */
export function createViatomCheckmeProLiveDecoder(options:ViatomCheckmeProLiveDecoderOptions):ViatomCheckmeStreamDecoder{
  return createCheckme43Decoder({...options,...proLivePolicy(options)});
}
