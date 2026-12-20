import {openHapticsServerModule,type OpenHapticsServerDefinitions} from 'health-codec-node/openhaptics/server';
import {connectHealthServer} from 'health-codec/api/remote';
const reads=[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:3},{parameter:'HD_CURRENT_ENCODER_VALUES',accessor:'hdGetLongv',count:6},{parameter:'HD_CURRENT_FORCE',accessor:'hdGetDoublev',count:3}] as const;
const config={device:{pythonExecutable:'/python',bridgeLibraryPath:'/monitor',libraryPath:'/sdk',profile:'linux-3.4-0-amd64' as const,selection:{configName:'my-device',serialNumber:new Uint8Array([1])},mode:'stopped-scheduler-monitor' as const,reads},audience:[{subject:'owner',targetUserId:'participant'}]};
const registry=openHapticsServerModule(config);const key:string=registry.resourceKeys.device;void key;
async function hints(){const client=await connectHealthServer<OpenHapticsServerDefinitions<typeof reads>>('http://127.0.0.1:9999',{token:'host-runtime-token'}),d=await client.start('device'),r=await d.getForce();if(r.status==='ok'){
 const native=r.data.force.HD_CURRENT_FORCE;if(native.kind==='success'){const n:number=native.values[2];void n;}
 // @ts-expect-error Force route omits position.
 r.data.force.HD_CURRENT_POSITION;
}
 const a=await d.getActivity();if(a.status==='ok'){const encoders=a.data.activity.HD_CURRENT_ENCODER_VALUES;if(encoders.kind==='success'){const count:bigint=encoders.values[5];void count;}}
 // @ts-expect-error Native SDK tools stay local.
 d.api.connection();
 // @ts-expect-error No actuator command on the selected server.
 d.command('hdSetDoublev',{values:[1,2,3]});
 await client.close();}
// @ts-expect-error No callback program in data-only registry.
openHapticsServerModule({...config,device:{...config.device,onObservation:()=>{}}});
// @ts-expect-error No native lifetime signal in data-only registry.
openHapticsServerModule({...config,device:{...config.device,signal:new AbortController().signal}});
// @ts-expect-error Mandatory serial key cannot be supplied/overridden.
openHapticsServerModule({...config,resourceKeys:{device:'other'}});
void hints;
