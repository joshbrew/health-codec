import {decodeOpenHapticsRead,type OpenHapticsValues,openHapticsCatalogs} from 'health-codec/local/openhaptics';
const p=decodeOpenHapticsRead('HD_CURRENT_POSITION',{});if(p.kind==='success'){
 const x:number=p.values[0];
 // @ts-expect-error position is a three-value tuple
 p.values[3];void x;
}
const long:OpenHapticsValues<'HD_CURRENT_ENCODER_VALUES'>=[1n,2n,3n,4n,5n,6n];
// @ts-expect-error no loss of native64-bit counts into JS numbers
const bad:OpenHapticsValues<'HD_CURRENT_ENCODER_VALUES'>=[1,2,3,4,5,6];
const mixed:OpenHapticsValues<'HD_DEVICE_VENDOR'|'HD_CURRENT_POSITION'>=new Uint8Array();
const ret:'void'=openHapticsCatalogs['linux-3.4-0-amd64'].functions.hdGetDoublev.returnType;
// @ts-expect-error no inferred firmware alias
decodeOpenHapticsRead('HD_FIRMWARE_REVISION',{});
void [long,bad,mixed,ret];
