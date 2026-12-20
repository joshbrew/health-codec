import {decodeForceDimensionRead,forceDimensionFunctions,type ForceDimensionReadOutputs} from 'health-codec/local/force-dimension';
const r=decodeForceDimensionRead('drdGetVelocity',{});
if(r.kind==='success'){
 const angular:number=r.outputs.wx;
 // @ts-expect-error velocity is not applied force
 r.outputs.fx;
 void angular;
}
const serial:ForceDimensionReadOutputs<'dhdGetSerialNumber'>={sn:65535};
const native:'ulong'=forceDimensionFunctions.dhdGetSystemCounter.returnType;
// @ts-expect-error this is a descriptor,not an SDK executor
forceDimensionFunctions.dhdSetForce(0,0,0);
void [serial,native];
