import type {ViatomCheckmeStreamDecoder}from"../checkme/stream-types.js";
import {decodeCheckme43,createCheckme43Decoder}from"../checkme/stream-codec.js";
import { ViatomError } from "../types.js";
import type {
  ViatomCheckmeMonitorDecodeOptions,
  ViatomCheckmeMonitorDecoderOptions,
  ViatomCheckmeMonitorData,
} from "./types.js";
/** Private strict option snapshot,also used by the native session before I/O. */
export function monitorPolicy(options: ViatomCheckmeMonitorDecodeOptions) {
  if (
    !options ||
    options.profile !== "checkme-monitor-a55a43-v1" ||
    (options.headerByte3 !== "preserve" &&
      (!Number.isInteger(options.headerByte3) ||
        options.headerByte3 < 0 ||
        options.headerByte3 > 255))
  )
    throw new ViatomError("input");
  const calibration = options.calibration ?? "native-counts";
  if (
    ![
      "native-counts",
      "documented-0.0097683451362458",
      "sdk-4033/393204*1.05",
    ].includes(calibration)
  )
    throw new ViatomError("input");
  return {
    profile: options.profile,
    headerByte3: options.headerByte3,
    calibration,
  };
}

/** Monitor-specific policy over the one inspected43-byte field/framing implementation. */
export function decodeViatomCheckmeMonitor(input:Uint8Array,options:ViatomCheckmeMonitorDecodeOptions):ViatomCheckmeMonitorData{
  const o=monitorPolicy(options);
  return decodeCheckme43(input,{...o,sampleRateHz:25,ppgSampleRateHz:25,scale:o.calibration==="native-counts"?null:o.calibration==="documented-0.0097683451362458"?[0.0097683451362458,1,1]:[4033,393204,1.05]});
}
export function createViatomCheckmeMonitorDecoder(options:ViatomCheckmeMonitorDecoderOptions):ViatomCheckmeStreamDecoder{
  return createCheckme43Decoder({...options,...monitorPolicy(options)});
}
