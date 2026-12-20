import {ultraleapHapticsDevice,type UltraleapHapticsDeviceDefinition,type UltraleapHapticsDeviceOptions} from 'health-codec-node/ultraleap-haptics/device';
import {createHealthApi} from 'health-codec/api';
const options={pythonExecutable:'/python',libraryPath:'/sdk.dll',profile:'ultraleap-haptics-4.1.1-windows-x64-hdk-rec192',selection:{kind:'device',candidateIndex:1,identifier:new Uint8Array([1]),modelName:new Uint8Array([2]),serialNumber:new Uint8Array([3])},mode:'nonemitting-monitor',historyMode:'peek',onObservation(value,context){
 const signal:AbortSignal=context.signal;void signal;
 const x:number=value.activity.points[0].cp.x;void x;
 const method:'ulh_device_get_control_point_history'|'ulh_device_consume_control_point_history'=value.reading.method;void method;
 const raw:Uint8Array=value.reading.raw;void raw;
 // @ts-expect-error No physiological sample clock is inferred.
 value.timeMs;
 // @ts-expect-error Rendered commands are not measured pressure.
 value.activity.pressure;
}} satisfies UltraleapHapticsDeviceOptions;
const definition=ultraleapHapticsDevice(options),typed:UltraleapHapticsDeviceDefinition=definition;void typed;
const api=createHealthApi({haptics:definition}),board=await api.start('haptics');
const activity=await board.getActivity();if(activity.status==='ok'){
 const value:number=activity.data.activity.points[0].cp.intensity;void value;
 const time:number=activity.raw.reading.points[0].time;void time;
 const count:number=activity.raw.reading.writtenCount;void count;
 // @ts-expect-error No native force measurement is supplied.
 activity.raw.reading.force;
}
const profile=await board.getProfile();if(profile.status==='ok'){
 const size:bigint=profile.data.profile.historyMaximum;void size;
 const valid:boolean=profile.data.profile.firmware.firmware.hardware_version.valid;void valid;
 const independent:false=profile.data.profile.physicalIdentityVerified;void independent;
}
const native=board.api.connection();await native.api.ulh_device_consume_control_point_history(2);
const firmware=await native.api.ulh_device_get_firmware_versions();const raw:Uint8Array=firmware.raw;void raw;
// @ts-expect-error The selected monitor has no emission executor.
native.api.ulh_device_hape_start();
// @ts-expect-error Native pointers/references do not escape.
native.api.ulh_device_info_unref();
// @ts-expect-error Startup cannot retarget the factory configuration.
board.setup({historyMode:'consume'});
// @ts-expect-error Status is the sole common command.
board.command('emit',{intensity:1});
const status=await board.command('status');if(status.status==='ok'){
 const mode:'peek'|'consume'=status.data.historyMode;void mode;
 if(status.data.cleanup){const physical:false=status.data.cleanup.physicalStopAcknowledged;void physical;}
}
for await(const r of board.stream('activity')){if(r.status==='ok'){const bytes:Uint8Array=r.raw.reading.raw;void bytes;}break;}
// @ts-expect-error Definition advertises no synthetic EEG.
definition.getEeg;
// @ts-expect-error No stream for measured pressure exists.
board.stream('pressure');
