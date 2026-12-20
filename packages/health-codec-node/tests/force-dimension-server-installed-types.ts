import {forceDimensionServerModule,type ForceDimensionServerDefinitions} from 'health-codec-node/force-dimension/server';
import {connectHealthServer} from 'health-codec/api/remote';
const readers=['dhdGetPosition','dhdGetForceAndTorque'] as const;
const config={device:{pythonExecutable:'/python',libraryPath:'/sdk',selection:{index:0,serialNumber:123},mode:'brake-monitor' as const,operations:readers},audience:[{subject:'owner',targetUserId:'participant'}]};
forceDimensionServerModule(config);
const client=await connectHealthServer<ForceDimensionServerDefinitions<typeof readers>>('http://localhost',{token:'host-runtime-token'}),d=await client.start('device');
const r=await d.getForce();if(r.status==='ok'){
 const native=r.data.force.dhdGetForceAndTorque;if(native.kind==='success'){const n:number=native.outputs.tz;void n;}
 // @ts-expect-error force route never exposes position fields
 r.data.force.dhdGetPosition;
}
// @ts-expect-error native executable/SDK tools stay local
d.api.connection();
// @ts-expect-error no output commands on monitoring server
d.command('setForce',{force:1});
await client.close();
