import {resolve} from 'node:path';
import {runForceDimensionServerProof,serverConfig} from './flow.mjs';
const device={pythonExecutable:process.argv[2],libraryPath:resolve('normal.dll'),bridgePath:resolve('fixture.py'),selection:{index:1,serialNumber:65535,systemType:104},mode:'brake-monitor',operations:['dhdGetPosition','dhdGetForceAndTorque','dhdGetStatus']};
console.log(JSON.stringify(await runForceDimensionServerProof(serverConfig(device))));
