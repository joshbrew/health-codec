import {decodeForceDimensionRead,forceDimensionFunctions,type ForceDimensionFunction,type ForceDimensionReadOutputs,type ForceDimensionMatrix3} from '../dist/local/force-dimension.js';
const r=decodeForceDimensionRead('dhdGetPosition',{deviceId:0,result:0,outputs:{px:1,py:2,pz:3}});
if(r.kind==='success'){
 const n:number=r.outputs.px;
 // @ts-expect-error position does not include force outputs
 r.outputs.fx;
 void n;
}else{
 // @ts-expect-error failed reads never provide typed pointer values
 r.outputs.px;
}
const f:ForceDimensionReadOutputs<'dhdGetForce'>={fx:1,fy:2,fz:3};
// @ts-expect-error gripper native field is f,not fg
const g:ForceDimensionReadOutputs<'dhdGetForceAndTorqueAndGripperForce'>={fx:0,fy:0,fz:0,tx:0,ty:0,tz:0,fg:0};
const row:ForceDimensionMatrix3=[[1,0,0],[0,1,0],[0,0,1]];
const s:'ushort *sn'=forceDimensionFunctions.dhdGetSerialNumber.parameters[0];
// @ts-expect-error no invented SDK method
const unknown:ForceDimensionFunction='dhdGetPpg';
// @ts-expect-error actuator writes are not read receipts
decodeForceDimensionRead('dhdSetForce',{});
void [f,g,row,s,unknown];
