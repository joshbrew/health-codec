import{haplyServerModule,type HaplyServerDefinitions}from'health-codec-node/haply/server';
import{connectHealthServer}from'health-codec/api/remote';
const config={device:{url:'ws://127.0.0.1:10001/',selection:{family:'inverse3' as const,deviceId:'selected'},expectedServiceVersion:'3.5.0',endpointAccess:true as const},audience:[{subject:'owner',targetUserId:'participant',endpointAccess:true}]};
const registry=haplyServerModule(config);const url:URL=registry.moduleUrl;void url;
async function hints(){const client=await connectHealthServer<HaplyServerDefinitions>('http://127.0.0.1:9999',{token:'host-runtime-token'});const device=await client.start('device'),reading=await device.getActivity();if(reading.status==='ok'){const x:number|undefined=reading.data.activity.state?.cursor_position?.x;void x;}
 // @ts-expect-error native API never crosses the server registry
 device.api.connection();
 // @ts-expect-error monitoring has no actuator command
 await device.command('output',{force:1});
 await client.close();}
// @ts-expect-error registry needs at least one configured channel
haplyServerModule({audience:[]});
// @ts-expect-error remote registry cannot select executable callbacks
haplyServerModule({...config,device:{...config.device,onObservation:()=>{}}});
// @ts-expect-error global events need an explicit native scope grant
haplyServerModule({events:{url:'ws://127.0.0.1:10020/',serviceUrl:'http://127.0.0.1:10001/',expectedServiceVersion:'3.5.0'},audience:[]});
void hints;
