import {createNovintFalcon,type NovintFalconOptions} from 'health-codec-node/novint-falcon';
const options={pythonExecutable:'/python',libraryPath:'/driver.dll',backend:'ftd2xx-windows-x64',firmware:'preloaded',selection:{serialNumber:new Uint8Array([1])},mode:'zero-command-monitor'} as const satisfies NovintFalconOptions;
const board=createNovintFalcon(options);async function hints(){
 const profile=await board.ready;const first:number=profile.startup.frames[0].encoders[2];void first;
 const r=await board.read();const counts:readonly [number,number,number]=r.frames[0].encoders;void counts;
 // @ts-expect-error Encoder vector has exactly three slots.
 r.frames[0].encoders[3];
 const info=await board.api.FT_GetDeviceInfo();const id:0x0403cb48=info.id;void id;
 const status=await board.api.FT_GetModemStatus();const raw:number=status.value;void raw;
 // @ts-expect-error No arbitrary driver write or output packet.
 board.api.FT_Write(new Uint8Array(16));
 // @ts-expect-error Identity is fixed for this handle.
 board.api.FT_GetDeviceInfo({serialNumber:new Uint8Array([2])});
 const closed=await board.close();const physical:false=closed.physicalStopAcknowledged;void physical;
}
// @ts-expect-error No automatic firmware upload policy.
createNovintFalcon({...options,firmware:'auto'});
// @ts-expect-error Backend names are exact;no ambiguous backend alias.
createNovintFalcon({...options,backend:'libusb'});
const usb=createNovintFalcon({pythonExecutable:'/python',libraryPath:'/libusb.so',backend:'libusb-1.0',firmware:'preloaded',selection:{busNumber:2,deviceAddress:7,portNumbers:new Uint8Array([3,1]),languageId:0x409,serialDescriptor:new Uint8Array([4,3,78,0])},mode:'zero-command-monitor'});
async function usbHints(){
 const m=await usb.ready;const backend:'libusb-1.0'=m.backend;void backend;
 const r=await usb.read();const prefix:Uint8Array=r.raw.transfers[0].statusBytes;void prefix;
 const d=await usb.api.libusb_get_device_descriptor();const vid:0x403=d.descriptor.vendorId;void vid;
 // @ts-expect-error D2XX-specific tools are not offered on a USB handle.
 usb.api.FT_GetDeviceInfo();
 // @ts-expect-error No arbitrary USB control/output method.
 usb.api.libusb_control_transfer();
 const close=await usb.close();const acknowledged:false=close.nativeCloseAcknowledged;void acknowledged;
 // @ts-expect-error libusb_close has no status acknowledgement.
 close.closeStatus;
}
// @ts-expect-error USB selection requires physical path and a raw USB string descriptor.
createNovintFalcon({...options,backend:'libusb-1.0'});
void usbHints;
void hints;
