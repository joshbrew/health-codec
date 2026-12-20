import {resolve} from 'node:path';
import {runUltraleapHapticsHostProof} from './flow.mjs';
const bytes=s=>new TextEncoder().encode(s);
const proof=await runUltraleapHapticsHostProof({pythonExecutable:process.argv[2],libraryPath:resolve('normal.dll'),profile:'ultraleap-haptics-4.1.1-windows-x64-hdk-rec192',selection:{kind:'device',candidateIndex:1,identifier:bytes('ULH:DEVICE:1'),modelName:bytes('HDK-REC192'),serialNumber:bytes('HAPTIC1')},mode:'nonemitting-monitor',historyMode:'peek',historyCapacity:8});
console.log(JSON.stringify(proof));
