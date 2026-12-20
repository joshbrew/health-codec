import{ViatomError}from"../types.js";
import{openCheckmeEcg21}from"../checkme/ecg21.js";
import type{ViatomCheckmeLeRecordingOptions,ViatomCheckmeLeRecording}from"./types.js";
/** LE profile over canonical21-byte ECG reader,with established LE1Hz HR/zero-invalid policy. */
export function openViatomCheckmeLeRecording(input:Uint8Array,options:ViatomCheckmeLeRecordingOptions):ViatomCheckmeLeRecording{
 if(!options||options.profile!=="checkme-le-ecg-21-v1"||options.checksum!=="preserve")throw new ViatomError("input");
 const calibration=options.calibration??"native-counts";
 if(!["native-counts","documented-4033/3145632"].includes(calibration))throw new ViatomError("input");
 return openCheckmeEcg21(input,{...options,calibration,scale:calibration==="native-counts"?null:n=>(n*4033)/3145632});
}
