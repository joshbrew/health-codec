import {forceDimensionDevice,type ForceDimensionDeviceDefinition} from 'health-codec-node/force-dimension/device';
import {createHealthApi} from 'health-codec/api';
const definition=forceDimensionDevice({pythonExecutable:'/python',libraryPath:'/sdk',selection:{index:0,serialNumber:12},mode:'brake-monitor',operations:['dhdGetPosition','dhdGetForceAndTorque'],onObservation(r){
 if(r.metric==='activity'){
  const p=r.readings.dhdGetPosition;if(p.kind==='success'){const x:number=p.outputs.px;void x;}
 }else if(r.metric==='torque'){
  const t=r.readings.dhdGetForceAndTorque;if(t.kind==='success'){const z:number=t.outputs.tz;void z;}
  // @ts-expect-error torque observations do not contain position
  r.readings.dhdGetPosition;
 }
}});
const api=createHealthApi({board:definition}),d=await api.start('board'),r=await d.getActivity();
if(r.status==='ok'){
 const p=r.data.activity.dhdGetPosition;if(p.kind==='success'){const n:number=p.outputs.px;void n;}
 // @ts-expect-error not selected
 r.data.activity.dhdGetGripperGap;
}
const f=await d.getForce();if(f.status==='ok'){
 const native=f.data.force.dhdGetForceAndTorque;if(native.kind==='success'){const n:number=native.outputs.fx;void n;}
 // @ts-expect-error force getter does not return position
 f.data.force.dhdGetPosition;
}
const native=await d.api.connection().api.dhdGetForceAndTorque();if(native.kind==='success'){const n:number=native.outputs.tz;void n;}
// @ts-expect-error native read not selected
d.api.connection().api.dhdGetGripperGap();
// @ts-expect-error no actuator writer on monitoring handle
d.command('setForce',{force:1});
const simple=forceDimensionDevice({pythonExecutable:'/python',libraryPath:'/sdk',selection:{index:0,serialNumber:12},mode:'brake-monitor'});
// @ts-expect-error default definition does not offer applied force
simple.getForce;
const check:ForceDimensionDeviceDefinition= simple;void check;
await api.close();
