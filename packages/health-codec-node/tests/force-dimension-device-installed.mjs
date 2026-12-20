import {resolve} from 'node:path';
import {runForceDimensionDeviceProof} from './flow.mjs';
console.log(JSON.stringify(await runForceDimensionDeviceProof({pythonExecutable:process.argv[2],bridgePath:resolve('fixture.py'),libraryPath:resolve('normal.dll')})));
