import {runHaplyMonitorProof} from './flow.mjs';
console.log(JSON.stringify(await runHaplyMonitorProof(JSON.parse(process.argv[2]))));
