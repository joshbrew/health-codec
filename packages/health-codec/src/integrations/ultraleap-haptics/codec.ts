/** Pure packed SDK data tools. These bytes are copied native structure payloads,
 * not raw USB/HID packets or a portable network protocol. */
export const ULTRALEAP_HAPTICS_PROFILE='ultraleap-haptics-4.1.1-windows-x64-hdk-rec192' as const;
export type UltraleapHapticsProfile=typeof ULTRALEAP_HAPTICS_PROFILE;
export class UltraleapHapticsError extends Error{
 constructor(readonly code:'format'|'capacity'){super(`Ultraleap haptics ${code}`);this.name='UltraleapHapticsError';}
}
const fail=(code:'format'|'capacity'):never=>{throw new UltraleapHapticsError(code);};
const typed=Object.getPrototypeOf(Uint8Array.prototype),lengthOf=Object.getOwnPropertyDescriptor(typed,'length')!.get!,bufferOf=Object.getOwnPropertyDescriptor(typed,'buffer')!.get!;
function bytes(input:Uint8Array,max:number):Uint8Array{
 try{if(!(input instanceof Uint8Array))return fail('format');const n=lengthOf.call(input) as number;if(!(bufferOf.call(input) instanceof ArrayBuffer))return fail('format');if(n>max)return fail('capacity');const owned=new Uint8Array(n);Uint8Array.prototype.set.call(owned,input);return owned;}
 catch(error){if(error instanceof UltraleapHapticsError)throw error;return fail('format');}
}
export interface UltraleapHapticsControlPoint{
 /** Original float32 position components,metres. No hand/anatomical axis mapping. */readonly x:number;readonly y:number;readonly z:number;
 /** Reported direction components;never silently normalized. */readonly dx:number;readonly dy:number;readonly dz:number;
 /** Rendered normalized intensity field,not measured pressure. Out-of-range/nonfinite bits are preserved,not clamped. */readonly intensity:number;
}
export interface UltraleapHapticsTimedControlPoint{
 readonly profile:UltraleapHapticsProfile;readonly cp:UltraleapHapticsControlPoint;
 /** Original unaligned native double. No epoch,unit or clock conversion asserted. */readonly time:number;
 /** Exact owned36-byte little-endian packed record,including NaN payloads/-0. */readonly raw:Uint8Array;
}
function point(raw:Uint8Array):UltraleapHapticsTimedControlPoint{
 const v=new DataView(raw.buffer,raw.byteOffset,36);
 return Object.freeze({profile:ULTRALEAP_HAPTICS_PROFILE,cp:Object.freeze({x:v.getFloat32(0,true),y:v.getFloat32(4,true),z:v.getFloat32(8,true),dx:v.getFloat32(12,true),dy:v.getFloat32(16,true),dz:v.getFloat32(20,true),intensity:v.getFloat32(24,true)}),time:v.getFloat64(28,true),raw});
}
/** Decode one exact packed ulh_control_point_at_time snapshot. No SDK import,
 * hardware access,emission or semantic assertion that these are sensor samples. */
export function decodeUltraleapHapticsControlPoint(input:Uint8Array):UltraleapHapticsTimedControlPoint{const raw=bytes(input,36);if(raw.length!==36)return fail('format');return point(raw);}
/** Decode an exact written-count prefix already copied by a native owner.
 * 0..4096 records,oldest-first as returned. One owned batch copy;raw record views
 * share that owned buffer. No implicit capacity tail,sort,dedup,time conversion,
 * native history consumption or additional allocation from an SDK-reported size. */
export function decodeUltraleapHapticsHistory(input:Uint8Array,writtenCount:number):readonly UltraleapHapticsTimedControlPoint[]{
 if(!Number.isSafeInteger(writtenCount)||writtenCount<0)return fail('format');if(writtenCount>4096)return fail('capacity');const raw=bytes(input,writtenCount*36);if(raw.length!==writtenCount*36)return fail('format');const records:UltraleapHapticsTimedControlPoint[]=[];for(let i=0;i<writtenCount;i++)records.push(point(raw.subarray(i*36,(i+1)*36)));return Object.freeze(records);
}
export interface UltraleapHapticsFirmwareContent{
 readonly git_hash:number;readonly major:number;readonly minor:number;readonly patch:number;readonly dirty:boolean;readonly valid:boolean;
 /** Exact12-byte ABI record,including three padding bytes. valid:false does not erase reported fields. */readonly raw:Uint8Array;
}
export interface UltraleapHapticsFirmwareVersions{
 readonly profile:UltraleapHapticsProfile;
 readonly fpga_solver_version:UltraleapHapticsFirmwareContent;readonly mcu_bootloader_version:UltraleapHapticsFirmwareContent;
 readonly mcu_dfu_flashloader_version:UltraleapHapticsFirmwareContent;readonly mcu_fpga_programmer_version:UltraleapHapticsFirmwareContent;
 readonly mcu_haptics_app_version:UltraleapHapticsFirmwareContent;readonly hardware_version:UltraleapHapticsFirmwareContent;
 /** Owned complete72-byte ABI snapshot. Component raw views share this buffer. */readonly raw:Uint8Array;
}
/** Decode all six firmware records using the compiled Windows-x64 layout.
 * Strict canonical bool bytes,original uint32 hashes/version fields and padding.
 * This does not query a device,flash firmware or certify calibration/compatibility. */
export function decodeUltraleapHapticsFirmwareVersions(input:Uint8Array):UltraleapHapticsFirmwareVersions{
 const raw=bytes(input,72);if(raw.length!==72)return fail('format');
 const record=(at:number):UltraleapHapticsFirmwareContent=>{const b=raw.subarray(at,at+12);if(b[7]>1||b[8]>1)return fail('format');return Object.freeze({git_hash:new DataView(b.buffer,b.byteOffset,12).getUint32(0,true),major:b[4],minor:b[5],patch:b[6],dirty:b[7]===1,valid:b[8]===1,raw:b});};
 return Object.freeze({profile:ULTRALEAP_HAPTICS_PROFILE,fpga_solver_version:record(0),mcu_bootloader_version:record(12),mcu_dfu_flashloader_version:record(24),mcu_fpga_programmer_version:record(36),mcu_haptics_app_version:record(48),hardware_version:record(60),raw});
}
