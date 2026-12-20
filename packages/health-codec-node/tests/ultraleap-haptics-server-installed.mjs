import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { runUltraleapServerProof, serverConfig } from './flow.mjs';

for (const path of [
  'health-codec/docs/haptics/ULTRALEAP-HAPTICS-SERVER.md',
  'health-codec/src/integrations/ultraleap-haptics/server-source.json',
]) {
  if (!existsSync(resolve('node_modules', path))) throw Error('Missing packaged setup documentation: ' + path);
}
const bytes = value => new TextEncoder().encode(value);
const device = {
  pythonExecutable: process.argv[2], libraryPath: resolve('normal.dll'),
  profile: 'ultraleap-haptics-4.1.1-windows-x64-hdk-rec192',
  selection: {
    kind: 'device', candidateIndex: 1,
    identifier: bytes('ULH:DEVICE:1'), modelName: bytes('HDK-REC192'), serialNumber: bytes('HAPTIC1'),
  },
  mode: 'nonemitting-monitor', historyMode: 'peek', historyCapacity: 8,
};
console.log(JSON.stringify(await runUltraleapServerProof(serverConfig(device))));
