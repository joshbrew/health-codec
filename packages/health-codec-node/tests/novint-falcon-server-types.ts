import {novintFalconServerModule,type NovintFalconServerDefinitions} from 'health-codec-node/novint-falcon/server';
import {connectHealthServer} from 'health-codec/api/remote';
import {withRequiredHealthResources} from 'health-codec-node/server';
const config={resourceId:'lab-arm',device:{pythonExecutable:'/python',libraryPath:'/usb',backend:'libusb-1.0' as const,firmware:'preloaded' as const,selection:{busNumber:2,deviceAddress:7,portNumbers:new Uint8Array([3,1]),languageId:0x409,serialDescriptor:new Uint8Array([4,3,78,0])},mode:'zero-command-monitor' as const},audience:[{subject:'owner',targetUserId:'participant'}]};
const registry=novintFalconServerModule(config);const key:string=registry.resourceKeys.device;void key;
const custom:URL=withRequiredHealthResources(new URL('file:///trusted/registry.mjs'),{device:'host-resource'});void custom;
async function hints(){const client=await connectHealthServer<NovintFalconServerDefinitions<'libusb-1.0'>>('http://127.0.0.1:9999',{token:'ephemeral-host-token'}),d=await client.start('device'),r=await d.getActivity();if(r.status==='ok'){
 const counts:readonly [number,number,number]=r.data.activity.frames[0].encoders;void counts;
 const status:Uint8Array=r.raw.reading.raw.transfers[0].statusBytes;void status;
 // @ts-expect-error USB native raw data has transfer records,not D2XX chunks.
 r.raw.reading.raw.chunks;
}
 const p=await d.getProfile();if(p.status==='ok'){const serial:Uint8Array=p.data.profile.selection.serialDescriptor;void serial;}
 const s=await d.command('status');if(s.status==='ok'){const backend:'libusb-1.0'=s.data.backend;void backend;}
 // @ts-expect-error Native connection stays local to the owner.
 d.api.connection();
 // @ts-expect-error No output/native RPC command.
 d.command('libusb_control_transfer',{});
 await client.close();}
// @ts-expect-error No callback code in trusted serializable registry.
novintFalconServerModule({...config,device:{...config.device,onObservation:()=>{}}});
// @ts-expect-error No lifetime signal in the data-only registry.
novintFalconServerModule({...config,device:{...config.device,signal:new AbortController().signal}});
// @ts-expect-error Stable physical resource identity is required.
novintFalconServerModule({device:config.device,audience:config.audience});
// @ts-expect-error Native backend selection remains specific.
novintFalconServerModule({...config,device:{...config.device,selection:{serialNumber:new Uint8Array([1])}}});
// @ts-expect-error Mandatory key is not caller-overridable registry configuration.
novintFalconServerModule({...config,resourceKeys:{device:'override'}});
void hints;
