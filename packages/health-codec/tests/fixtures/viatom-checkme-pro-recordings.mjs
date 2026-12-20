import{checkmeRecording}from"./viatom-checkme-le.mjs";
import{nativePro}from"./viatom-checkme-pro-native.mjs";
export const proRecordingOptions={profile:"checkme-pro-ecg-21-v1",checksum:"preserve"};
export const proSleepOptions={profile:"checkme-pro-sleep-2byte-v1",checksum:"preserve"};
export const proRecording=checkmeRecording;
export const proSleep=()=>Uint8Array.of(0,0,255,255,97,65,127,1,100,254,99,70);
export const proRecordingNames={ecg:"20261028123456",sleep:"20261028130000"};
export function nativeProRecordings(input={}){return nativePro({...input,files:input.files??{[proRecordingNames.ecg]:proRecording(),[proRecordingNames.sleep]:proSleep()}});}
