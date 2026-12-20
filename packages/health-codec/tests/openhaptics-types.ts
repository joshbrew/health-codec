import {decodeOpenHapticsRead,type OpenHapticsValues,type OpenHapticsFunctionInfo,openHapticsCatalogs} from '../dist/local/openhaptics.js';
const p=decodeOpenHapticsRead('HD_CURRENT_POSITION',{});if(p.kind==='success'){
 const x:number=p.values[0];
 // @ts-expect-error position is a3-vector
 p.values[3];void x;
}else{
 // @ts-expect-error errors/incomplete stack do not promote pointer outputs
 p.values[0];
}
const encoder:OpenHapticsValues<'HD_CURRENT_ENCODER_VALUES'>=[0n,1n,2n,3n,4n,5n];
// @ts-expect-error encoder counts are lossless bigints
const bad:OpenHapticsValues<'HD_CURRENT_ENCODER_VALUES'>=[0,1,2,3,4,5];
const name:OpenHapticsValues<'HD_DEVICE_VENDOR'>=new Uint8Array();
const ret:'HDErrorInfo'=openHapticsCatalogs['windows-3.5.0-x64'].functions.hdGetError.returnType;
type S=OpenHapticsFunctionInfo<'linux-3.4-0-amd64','hdGetDoublev'>;const typed:S['returnType']='void';
// @ts-expect-error unreviewed Jacobian format has no decoder
decodeOpenHapticsRead('HD_CURRENT_JACOBIAN',{});
void [encoder,bad,name,ret,typed];
