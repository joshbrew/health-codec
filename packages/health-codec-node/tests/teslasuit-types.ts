import {decodeTeslasuitRecord,classifyTeslasuitStatus,teslasuitEnums} from 'health-codec/local/teslasuit';
import {teslasuitNativeFunctions} from 'health-codec/local/teslasuit/catalog';
import './teslasuit-device-types.js';
import type {TeslasuitNativeApi,TeslasuitNativePointer,TsDeviceHandle,TsHrv,TsMocapSensorSkeletonCallback,TsMocapSensorSkeleton} from 'health-codec/local/teslasuit';
declare const native:TeslasuitNativeApi,device:TeslasuitNativePointer<'TsDevice*'>,handle:TsDeviceHandle,pointer:TeslasuitNativePointer<'uint32_t*'>;
const actualHandle:TsDeviceHandle=native.ts_device_open(device);
const rawStatus:number=native.ts_ppg_get_heart_rate(0n as TeslasuitNativePointer<'TsPpgData'>,1,pointer);
const classified:boolean=classifyTeslasuitStatus(rawStatus).succeeded;
const r=decodeTeslasuitRecord('TsMocapSensor',{}),timestamp:bigint=r.data.timestamp,accel:number=r.data.accel.x;
const p=decodeTeslasuitRecord('TsHapticParam',{}),parameter:bigint=p.raw.value.value;
const hrv:TsHrv=decodeTeslasuitRecord('TsHrv',{}).data;
const bia=decodeTeslasuitRecord('TsBiaConfig',{}),channels:readonly number[]|Uint32Array=bia.data.channels;
const callback:TsMocapSensorSkeletonCallback=(device,skeleton,userData)=>{const d:TsDeviceHandle=device,s:TsMocapSensorSkeleton=skeleton,context:TeslasuitNativePointer<'void*'>=userData;void[d,s,context];};
const type:'int64_t*'=teslasuitNativeFunctions.ts_emg_get_channel_data.parameters[3].type;
const ppg:'out'=teslasuitNativeFunctions.ts_ppg_get_heart_rate.parameters[2].direction;
const bone:0=teslasuitEnums.TsBoneIndex.TsBoneIndex_Hips;
// @ts-expect-error Record-specific editor hints do not invent an HRV field on an IMU record.
r.data.mean_rr;
// @ts-expect-error Opaque callback containers are not copied native records.
decodeTeslasuitRecord('TsPpgData',{});
// @ts-expect-error Exact native64-bit scalar sizes use bigint.
native.ts_emg_get_channel_data(0n as TeslasuitNativePointer<'TsEmgData'>,0,0,0n as TeslasuitNativePointer<'int64_t*'>,128);
// @ts-expect-error Copied object UUID is not an FFI pointer.
native.ts_device_open({uuid:new Uint8Array(16)});
// @ts-expect-error Native callback trampolines are explicit addresses,not unowned JavaScript callbacks.
native.ts_mocap_set_sensor_skeleton_update_callback(handle,callback,0n as TeslasuitNativePointer<'void*'>);
void[actualHandle,classified,timestamp,accel,parameter,hrv,channels,type,ppg,bone];
