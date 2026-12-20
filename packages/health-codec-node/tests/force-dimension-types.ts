import {createForceDimension,type ForceDimensionMetadata,type ForceDimensionCloseReport} from 'health-codec-node/force-dimension';
const c=createForceDimension({pythonExecutable:'C:/python.exe',libraryPath:'C:/sdk/dhd64.dll',selection:{index:0,serialNumber:123},mode:'brake-monitor',operations:['dhdGetPosition','dhdGetForce']});
const position=await c.api.dhdGetPosition();
if(position.kind==='success'){
 const x:number=position.outputs.px;
 // @ts-expect-error position is not force
 position.outputs.fx;
 void x;
}
// @ts-expect-error this reader was not selected
c.api.dhdGetGripperGap();
// @ts-expect-error actuator controls are not monitoring methods
c.api.dhdSetForce(1,2,3);
const batch=await c.readBatch(['dhdGetForce','dhdGetPosition']);
if(batch[0].kind==='success'){
 const force:number=batch[0].outputs.fx;
 // @ts-expect-error first result is force,not position
 batch[0].outputs.px;
 void force;
}
// @ts-expect-error DRD requires a different control-loop backend
c.read('drdGetVelocity');
const m:ForceDimensionMetadata=await c.ready;const close:ForceDimensionCloseReport=await c.close();
const defaults=createForceDimension({pythonExecutable:'C:/python.exe',libraryPath:'C:/sdk/dhd64.dll',selection:{index:0,serialNumber:123},mode:'brake-monitor'});
defaults.api.dhdGetStatus();
// @ts-expect-error default selection is position+status only
defaults.api.dhdGetForce();
void [m,close];
