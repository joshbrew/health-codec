import {createUltraleapHaptics,type UltraleapHapticsOptions} from 'health-codec-node/ultraleap-haptics';
const options={pythonExecutable:'/python',libraryPath:'/sdk.dll',profile:'ultraleap-haptics-4.1.1-windows-x64-hdk-rec192',selection:{kind:'device',candidateIndex:1,identifier:new Uint8Array([1]),modelName:new Uint8Array([2]),serialNumber:new Uint8Array([3])},mode:'nonemitting-monitor',historyMode:'consume'} as const satisfies UltraleapHapticsOptions;
const d=createUltraleapHaptics(options);async function hints(){
 const m=await d.ready;const hash:number=m.firmware.firmware.hardware_version.git_hash;void hash;const maximum:bigint=m.historyMaximum;void maximum;const physical:false=m.physicalIdentityVerified;void physical;
 const r=await d.read(16);const x:number=r.points[0].cp.x;void x;const raw:Uint8Array=r.raw;void raw;
 const f=await d.api.ulh_device_get_firmware_versions();const valid:boolean=f.firmware.fpga_solver_version.valid;void valid;
 const q=await d.api.ulh_device_get_recent_control_point();const time:number=q.point.time;void time;
 const size=await d.api.ulh_device_get_control_point_history_max_size();const nativeSize:bigint=size.maxSize;void nativeSize;
 const version=await d.api.ulh_get_version_info();const major:4=version.version.major_version;void major;
 // @ts-expect-error Pointer-returning getter does not invent an SDK status return.
 version.nativeStatus;
 const closed=await d.close();const acknowledged:false=closed.physicalStopAcknowledged;void acknowledged;
 if(closed.failure?.historyFailure){const returned:bigint=closed.failure.historyFailure.returnedCount;void returned;}
 // @ts-expect-error No emission start method in this selected monitor.
 d.api.ulh_device_hape_start(0);
 // @ts-expect-error Raw render telemetry has no pressure field.
 r.points[0].cp.pressure;
 // @ts-expect-error No source acquisition clock invented.
 r.points[0].timeMs;
}
const mock=createUltraleapHaptics({...options,selection:{kind:'sdk-mock',modelName:new Uint8Array([2]),serialNumber:new Uint8Array([3])}});void mock;
// @ts-expect-error No implicit first-device selection.
createUltraleapHaptics({...options,selection:{kind:'device'}});
// @ts-expect-error No alternate SDK/model ABI alias.
createUltraleapHaptics({...options,profile:'stratos'});
void hints;
