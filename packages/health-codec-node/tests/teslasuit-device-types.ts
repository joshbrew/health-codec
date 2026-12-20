import {teslasuitDevice} from 'health-codec/local/teslasuit';
import type {TeslasuitHost,TeslasuitConnection,TeslasuitDescriptor,TeslasuitEvent,TeslasuitNativeClose,TeslasuitNativeApi,TeslasuitValue} from 'health-codec/local/teslasuit';
import {createHealthApi} from 'health-codec/api';
import type {RemoteHealthApi} from 'health-codec/api/remote';
interface Native extends TeslasuitConnection{
 readonly descriptor:TeslasuitDescriptor&{readonly driver:{readonly version:string}};
 nativeMethod():{readonly exact:true};
 close():Promise<TeslasuitNativeClose&{readonly driverReceipt:string}>;
}
declare const host:TeslasuitHost<Native,TeslasuitNativeApi&{inspect():true},TeslasuitEvent&{readonly nativeTick:bigint}>;
const selection={device:{uuid:new Uint8Array(16)},productType:1,deviceSide:0}as const;
const expectedSdkVersion={major:2,minor:5,patch:1,build:7};
const raw=teslasuitDevice({host,sourceId:'native',selection,expectedSdkVersion,streams:{rawPpg:'owned'}});
const all=teslasuitDevice({host,sourceId:'native',selection,expectedSdkVersion,streams:{mocapSensors:'owned',mocapSkeleton:'owned',ppg:'owned',hrv:'owned',emg:'owned',bia:'attached',currentFeedback:'attached',forcePositions:'owned'}});
const api=createHealthApi({raw,all});
async function hints(){
 const ring=await api.start('raw'),r=await ring.getPpg();if(r.status==='ok'){
  const kind:'rawPpg'=r.data.ppg.kind,tick:bigint=r.raw.nativeTick;
  const channel=r.data.ppg.data.nodes[0].green_data;if(channel.available){const sample:bigint=channel.value[0];void sample;}
  // @ts-expect-error Processed heart rate is not a field of a raw optical frame.
  r.data.ppg.data.nodes[0].heart_rate;
  void[kind,tick];
 }
 const suit=await api.start('all'),emg=await suit.getEmg();if(emg.status==='ok'){
  const values=emg.data.emg.data.nodes[0].channels[0].channel_data;if(values.available){const original:bigint=values.value[0];void original;}
 }
 const motion=await suit.getAccelerometer();if(motion.status==='ok'){
  const sensor=motion.data.accelerometer.data.sensors[0].sensor;if(sensor.available){const timestamp:bigint=sensor.value.timestamp,accel:number=sensor.value.accel.x;void[timestamp,accel];}
 }
 const ppg=await suit.getHeartRate();if(ppg.status==='ok'){
  const validity=ppg.data.heartRate.data.nodes[0].is_heart_rate_valid;if(validity.available){const valid:boolean=validity.value;void valid;}
 }
 const status=await suit.command('status');if(status.status==='ok'){
  const version:string=status.data.descriptor.driver.version;
  const tick:bigint|undefined=status.data.lastDeviceEvent?.nativeTick;
  const receipt:string|undefined=status.data.cleanup?.status==='reported'?status.data.cleanup.native.driverReceipt:undefined;
  void[version,tick,receipt];
 }
 const exact:true=suit.api.connection().nativeMethod().exact;
 const native:true=suit.api.native.inspect();void[exact,native];
}
declare const remote:RemoteHealthApi<{all:typeof all}>;
async function remoteHints(){const d=await remote.start('all'),r=await d.getHrv();if(r.status==='ok'){const hrv=r.data.hrv.data.hrv;if(hrv.available){const mean:number=hrv.value.mean_rr;void mean;}}
 // @ts-expect-error Native tools stay host-local.
 d.api;
}
// @ts-expect-error Unavailable output is null and cannot pretend to contain an initialized numeric value.
const unavailable:TeslasuitValue<number>={status:0,available:false,value:0};
// @ts-expect-error Passive host must not start BIA excitation.
teslasuitDevice({host,sourceId:'native',selection,expectedSdkVersion,streams:{bia:'owned'}});
// @ts-expect-error Only read-only status is a common command.
all.commands.play;
// @ts-expect-error Startup cannot replace factory-selected identity.
api.start('all',{selection});
// @ts-expect-error Known sensor queries do not accept pretend per-node filters.
api.device('all').getPpg({node:3});
void[hints,remoteHints,unavailable];
