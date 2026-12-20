import {forceDimensionDevice} from 'health-codec-node/force-dimension/device';
import {createHealthApi} from 'health-codec/api';
const definition=forceDimensionDevice({pythonExecutable:'/python',libraryPath:'/sdk',selection:{index:1,serialNumber:65535},mode:'brake-monitor',operations:['dhdGetPosition','dhdGetForceAndTorque'],onObservation(r){if(r.metric==='force'){
 const native=r.readings.dhdGetForceAndTorque;if(native.kind==='success'){const n:number=native.outputs.fx;void n;}
 // @ts-expect-error force observation omits position calls
 r.readings.dhdGetPosition;
}}});
const api=createHealthApi({board:definition}),board=await api.start('board');
const data=await board.getData({force:undefined,activity:undefined});
if(data.data.force){
 const force=data.data.force.dhdGetForceAndTorque;if(force.kind==='success'){const n:number=force.outputs.tz;void n;}
}
const native=await board.api.connection().api.dhdGetPosition();if(native.kind==='success'){
 const x:number=native.outputs.px;void x;
 // @ts-expect-error no force field on native position
 native.outputs.fx;
}
// @ts-expect-error no actuator controls
board.command('setForce',{force:1});
await api.close();
