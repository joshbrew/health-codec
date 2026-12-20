import {resolve} from 'node:path';import {runNovintFalconDeviceProof} from './flow.mjs';
const common={pythonExecutable:process.argv[2],firmware:'preloaded',mode:'zero-command-monitor'};
const d2xx=await runNovintFalconDeviceProof({...common,libraryPath:resolve('normal.dll'),backend:'ftd2xx-windows-x64',selection:{serialNumber:new TextEncoder().encode('NIF0001')}});
const usb=await runNovintFalconDeviceProof({...common,libraryPath:resolve('usb-normal.dll'),backend:'libusb-1.0',selection:{busNumber:2,deviceAddress:7,portNumbers:new Uint8Array([3,1]),languageId:0x409,serialDescriptor:new Uint8Array([8,3,78,0,73,0,70,0])}});
console.log(JSON.stringify({d2xx,usb}));
