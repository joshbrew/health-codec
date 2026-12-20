import {forceDimensionServerModule,type ForceDimensionServerDefinitions} from 'health-codec-node/force-dimension/server';
import {connectHealthServer} from 'health-codec/api/remote';
const config={device:{pythonExecutable:'/python',libraryPath:'/sdk',selection:{index:0,serialNumber:123},mode:'brake-monitor' as const,operations:['dhdGetPosition','dhdGetForceAndTorque'] as const},audience:[{subject:'owner',targetUserId:'participant'}]};
const registry=forceDimensionServerModule(config);const key:string=registry.resourceKeys.device;void key;
async function hints(){const client=await connectHealthServer<ForceDimensionServerDefinitions<typeof config.device.operations>>('http://127.0.0.1:9999',{token:'host-runtime-token'}),d=await client.start('device'),r=await d.getForce();if(r.status==='ok'){
 const native=r.data.force.dhdGetForceAndTorque;if(native.kind==='success'){const n:number=native.outputs.tz;void n;}
 // @ts-expect-error position is not part of the force route
 r.data.force.dhdGetPosition;
}
 // @ts-expect-error native API is host-only
 d.api.connection();
 // @ts-expect-error monitoring has no actuator command
 d.command('setForce',{force:1});
 await client.close();}
// @ts-expect-error no callback program in JSON registry
forceDimensionServerModule({...config,device:{...config.device,onObservation:()=>{}}});
// @ts-expect-error no native lifetime signal in JSON registry
forceDimensionServerModule({...config,device:{...config.device,signal:new AbortController().signal}});
// @ts-expect-error serial reservations cannot be disabled or retargeted
forceDimensionServerModule({...config,resourceIds:{device:'other'}});
void hints;
