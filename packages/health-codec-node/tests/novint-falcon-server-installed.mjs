import {resolve} from 'node:path';import {runNovintFalconServerProof,serverConfig} from './flow.mjs';
const shared={pythonExecutable:process.argv[2],firmware:'preloaded',mode:'zero-command-monitor'};
const d2xx=await runNovintFalconServerProof(serverConfig({...shared,libraryPath:resolve('normal.dll'),backend:'ftd2xx-windows-x64',selection:{serialNumber:new TextEncoder().encode('NIF0001')}}));
const usb=await runNovintFalconServerProof(serverConfig({...shared,libraryPath:resolve('usb-normal.dll'),backend:'libusb-1.0',selection:{busNumber:2,deviceAddress:7,portNumbers:new Uint8Array([3,1]),languageId:0x409,serialDescriptor:new Uint8Array([8,3,78,0,73,0,70,0])}}));
console.log(JSON.stringify({d2xx,usb}));
