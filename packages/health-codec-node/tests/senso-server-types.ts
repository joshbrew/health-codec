import{sensoServerModule}from'health-codec-node/senso/server';import type{SensoServerConfiguration}from'health-codec-node/senso/server';import{createHealthService}from'health-codec-node/server';
const base={transport:'tcp' as const,remote:{address:'127.0.0.1',port:53451},selection:{mac:'aa:bb:cc:dd:ee:ff',hand:'lh' as const}},audience=[{subject:'owner',targetUserId:'patient'}];
const config:SensoServerConfiguration<'driver'>={device:{...base,protocol:'driver',output:{maxDurationMs:500,maxStrength:3,maxSourceAgeMs:1000}},audience:[{...audience[0],output:true}]};const module=sensoServerModule(config);const key:string=module.resourceKeys.glove;const ms:number=module.cleanupTimeoutMs;void[key,ms];
function service(){return createHealthService({...module,authorize:()=>({subject:'owner',targetUserId:'patient',deviceIds:['glove']})});}
// @ts-expect-error Host source attribution is supplied by authenticated server context.
sensoServerModule({device:{...base,protocol:'driver',source:{targetUserId:'x',connectionId:'x',deviceId:'x'}},audience});
// @ts-expect-error DK3 has no finite driver output route.
sensoServerModule({device:{...base,protocol:'dk3',output:{maxDurationMs:500,maxStrength:3,maxSourceAgeMs:1000}},audience});
// @ts-expect-error Executable callbacks are host local,not JSON registry fields.
sensoServerModule({device:{...base,protocol:'driver',onObservation:()=>{}},audience});
void service;
