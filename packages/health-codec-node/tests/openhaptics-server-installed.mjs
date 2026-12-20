import {resolve} from 'node:path';
import {runOpenHapticsServerProof,serverConfig} from './flow.mjs';
const device={pythonExecutable:process.argv[2],bridgeLibraryPath:resolve('monitor.dll'),libraryPath:resolve('fixture.dll'),profile:'windows-3.5.0-x64',selection:{configName:'threaded',serialNumber:new Uint8Array([79,72,255])},mode:'stopped-scheduler-monitor',reads:[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:3},{parameter:'HD_CURRENT_ENCODER_VALUES',accessor:'hdGetLongv',count:6},{parameter:'HD_CURRENT_FORCE',accessor:'hdGetDoublev',count:3},{parameter:'HD_CURRENT_TORQUE',accessor:'hdGetDoublev',count:3}]};
console.log(JSON.stringify(await runOpenHapticsServerProof(serverConfig(device))));
