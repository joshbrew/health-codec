import {resolve} from 'node:path';
import {runOpenHapticsDeviceProof} from './flow.mjs';
console.log(JSON.stringify(await runOpenHapticsDeviceProof({pythonExecutable:process.argv[2],bridgeLibraryPath:resolve('monitor.dll'),libraryPath:resolve('fixture.dll'),profile:'windows-3.5.0-x64',selection:{configName:'threaded',serialNumber:new Uint8Array([79,72,255])},mode:'stopped-scheduler-monitor'})));
