import {openHapticsDevice,type OpenHapticsDeviceDefinition,type OpenHapticsDeviceOptions} from 'health-codec-node/openhaptics/device';
import {createHealthApi} from 'health-codec/api';
const definition=openHapticsDevice({pythonExecutable:'/python',bridgeLibraryPath:'/monitor',libraryPath:'/sdk',profile:'linux-3.4-0-amd64',selection:{configName:'my-device',serialNumber:new Uint8Array([1])},mode:'stopped-scheduler-monitor',reads:[
 {parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:3},
 {parameter:'HD_CURRENT_ENCODER_VALUES',accessor:'hdGetLongv',count:6},
 {parameter:'HD_CURRENT_FORCE',accessor:'hdGetDoublev',count:3},
 {parameter:'HD_CURRENT_JOINT_TORQUE',accessor:'hdGetDoublev',count:3},
],onObservation(r){
 if(r.metric==='activity'){
  const p=r.readings.HD_CURRENT_POSITION;if(p.kind==='success'){const mm:number=p.values[2];void mm;}
  const e=r.readings.HD_CURRENT_ENCODER_VALUES;if(e.kind==='success'){const count:bigint=e.values[5];void count;}
 }else if(r.metric==='torque'){
  const t=r.readings.HD_CURRENT_JOINT_TORQUE;if(t.kind==='success'){const command:number=t.values[0];void command;}
  // @ts-expect-error No position parameter in a torque callback.
  r.readings.HD_CURRENT_POSITION;
 }else{
  const f=r.readings.HD_CURRENT_FORCE;if(f.kind==='success'){const command:number=f.values[2];void command;}
  // @ts-expect-error No torque parameter in a force callback.
  r.readings.HD_CURRENT_JOINT_TORQUE;
 }
}});
const api=createHealthApi({board:definition}),board=await api.start('board'),r=await board.getActivity();
if(r.status==='ok'){
 const p=r.data.activity.HD_CURRENT_POSITION;if(p.kind==='success'){const mm:number=p.values[0];void mm;}
 // @ts-expect-error Parameter was not selected.
 r.data.activity.HD_LAST_POSITION;
}
const force=await board.getForce();if(force.status==='ok'){
 const value=force.data.force.HD_CURRENT_FORCE;if(value.kind==='success'){const n:number=value.values[2];void n;}
 // @ts-expect-error Force getter does not return encoder counts.
 force.data.force.HD_CURRENT_ENCODER_VALUES;
}
const native=await board.api.connection().api.hdGetLongv('HD_CURRENT_ENCODER_VALUES');if(native.kind==='success'){
 const count:bigint=native.values[5];void count;
 // @ts-expect-error Six native encoder slots.
 native.values[6];
}
// @ts-expect-error Wrong selected native accessor.
board.api.connection().api.hdGetLongv('HD_CURRENT_POSITION');
// @ts-expect-error No actuator executor.
board.api.connection().api.hdSetDoublev('HD_CURRENT_FORCE',[1,2,3]);
// @ts-expect-error Setup cannot retarget native paths.
board.setup({libraryPath:'/other'});
// @ts-expect-error Status is the only common command.
board.command('setForce',{force:1});
const status=await board.command('status');if(status.status==='ok'){const bytes:Uint8Array=status.data.selection.serialNumber;void bytes;}
const simple=openHapticsDevice({pythonExecutable:'/python',bridgeLibraryPath:'/monitor',libraryPath:'/sdk',profile:'windows-3.5.0-x64',selection:{configName:'my-device',serialNumber:new Uint8Array([1])},mode:'stopped-scheduler-monitor'});
const standard:OpenHapticsDeviceDefinition=simple;void standard;
// @ts-expect-error Default definition has no force route.
simple.getForce;
// @ts-expect-error Default stream set has no torque route.
simple.streams.torque;
const options:OpenHapticsDeviceOptions={pythonExecutable:'/python',bridgeLibraryPath:'/monitor',libraryPath:'/sdk',profile:'windows-3.5.0-x64',selection:{configName:'my-device',serialNumber:new Uint8Array([1])},mode:'stopped-scheduler-monitor',onObservation(r){
 const metric:'activity'=r.metric;void metric;
}};void options;
await api.close();
