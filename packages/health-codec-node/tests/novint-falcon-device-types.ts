import {novintFalconDevice,type NovintFalconDeviceOptions,type NovintFalconDeviceDefinition} from 'health-codec-node/novint-falcon/device';
import {createHealthApi} from 'health-codec/api';
const board=novintFalconDevice({pythonExecutable:'/python',libraryPath:'/ftd2xx.dll',backend:'ftd2xx-windows-x64',firmware:'preloaded',selection:{serialNumber:new Uint8Array([1])},mode:'zero-command-monitor',onObservation(value,context){
 const backend:'ftd2xx-windows-x64'=value.backend;void backend;
 const count:number=value.reading.raw.chunks[0][0];void count;
 const signal:AbortSignal=context.signal;void signal;
 // @ts-expect-error USB transfer/status boundaries are not D2XX chunks.
 value.reading.raw.transfers;
}});
const usb=novintFalconDevice({pythonExecutable:'/python',libraryPath:'/libusb.so',backend:'libusb-1.0',firmware:'preloaded',selection:{busNumber:2,deviceAddress:7,portNumbers:new Uint8Array([3,1]),languageId:0x409,serialDescriptor:new Uint8Array([4,3,78,0])},mode:'zero-command-monitor',onObservation(value){
 const backend:'libusb-1.0'=value.backend;void backend;
 const bytes:Uint8Array=value.reading.raw.transfers[0].statusBytes;void bytes;
 // @ts-expect-error USB raw payload has transfer records,not D2XX read chunks.
 value.reading.raw.chunks;
}});
const api=createHealthApi({board,usb}),handle=await api.start('board'),usbHandle=await api.start('usb');
const activity=await handle.getActivity();if(activity.status==='ok'){
 const counts:readonly [number,number,number]=activity.data.activity.frames[0].encoders;void counts;
 const button:boolean=activity.data.activity.frames[0].buttons.plus;void button;
 const raw:Uint8Array=activity.raw.reading.raw.chunks[0];void raw;
 // @ts-expect-error Only three native encoder slots.
 activity.data.activity.frames[0].encoders[3];
 // @ts-expect-error No device acquisition clock is invented.
 activity.raw.timeMs;
}
const profile=await usbHandle.getProfile();if(profile.status==='ok'){
 const descriptor:Uint8Array=profile.data.profile.selection.serialDescriptor;void descriptor;
 // @ts-expect-error D2XX driver version does not exist on a USB profile.
 profile.data.profile.driverVersion;
}
await handle.api.connection().api.FT_GetDeviceInfo();
await usbHandle.api.connection().api.libusb_get_device_descriptor();
// @ts-expect-error Wrong backend's native API is absent.
usbHandle.api.connection().api.FT_GetDeviceInfo();
// @ts-expect-error No native writer.
handle.api.connection().api.FT_Write();
// @ts-expect-error Setup cannot retarget the selected native configuration.
handle.setup({libraryPath:'/other'});
// @ts-expect-error Status is the only common command.
handle.command('force',{values:[1,2,3]});
const status=await usbHandle.command('status');if(status.status==='ok'){
 const serial:Uint8Array=status.data.selection.serialDescriptor;void serial;
 const close=status.data.cleanup;if(close){const acknowledged:false=close.nativeCloseAcknowledged;void acknowledged;}
}
for await(const reading of usbHandle.stream('activity')){if(reading.status==='ok'){const b:Uint8Array=reading.raw.reading.raw.transfers[0].payload;void b;}break;}
// @ts-expect-error Definition exposes no uncalibrated force getter.
board.getForce;
// @ts-expect-error Definition exposes no synthetic sensor event clock.
board.getEvents;
const typed:NovintFalconDeviceDefinition<'libusb-1.0'>=usb;void typed;
const options:NovintFalconDeviceOptions<'libusb-1.0'>={pythonExecutable:'/python',libraryPath:'/libusb.so',backend:'libusb-1.0',firmware:'preloaded',selection:{busNumber:1,deviceAddress:2,portNumbers:new Uint8Array([1]),languageId:1,serialDescriptor:new Uint8Array([4,3,1,0])},mode:'zero-command-monitor'};void options;
