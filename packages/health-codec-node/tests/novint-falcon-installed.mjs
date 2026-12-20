import {resolve} from 'node:path';import {runNovintFalconHostProof} from './flow.mjs';
import {runNovintFalconUsbProof} from './usb-flow.mjs';
const windows=await runNovintFalconHostProof({pythonExecutable:process.argv[2],libraryPath:resolve('normal.dll'),backend:'ftd2xx-windows-x64',firmware:'preloaded',selection:{serialNumber:new TextEncoder().encode('NIF0001')},mode:'zero-command-monitor'});
const libusb=await runNovintFalconUsbProof({pythonExecutable:process.argv[2],libraryPath:resolve('usb-normal.dll'),backend:'libusb-1.0',firmware:'preloaded',selection:{busNumber:2,deviceAddress:7,portNumbers:new Uint8Array([3,1]),languageId:0x409,serialDescriptor:new Uint8Array([8,3,78,0,73,0,70,0])},mode:'zero-command-monitor'});
console.log(JSON.stringify({...windows,libusb}));
