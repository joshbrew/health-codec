import {createForceDimension,type ForceDimensionMonitorApi,type ForceDimensionMonitorRead} from 'health-codec-node/force-dimension';
const c=createForceDimension({pythonExecutable:'/python',libraryPath:'/sdk/libdhd.so',selection:{index:1,serialNumber:65535},mode:'brake-monitor',operations:['dhdGetPosition','dhdGetStatus']});
const r=await c.api.dhdGetPosition();if(r.kind==='success'){
 const n:number=r.outputs.px;
 // @ts-expect-error position receipt is not a force receipt
 r.outputs.fx;
 void n;
}
// @ts-expect-error caller did not select force
c.api.dhdGetForce();
// @ts-expect-error no actuator writer in this monitoring route
c.api.dhdSetForce(0,0,0);
type Same<A,B>=[A] extends [B]?([B] extends [A]?true:false):false;
const allReadHints:Same<keyof ForceDimensionMonitorApi,ForceDimensionMonitorRead>=true;
void allReadHints;
