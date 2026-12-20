import {resolve} from 'node:path';
import {runForceDimensionHostProof} from './flow.mjs';
console.log(JSON.stringify(await runForceDimensionHostProof({pythonExecutable:process.argv[2],bridgePath:resolve('fixture.py'),libraryPath:resolve('normal.dll')})));
