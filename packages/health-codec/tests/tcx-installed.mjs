import { readFile } from 'node:fs/promises';
import { proveTcx } from './tcx-proof.mjs';
console.log(JSON.stringify(await proveTcx(() => import('health-codec/files/tcx'), () => import('health-codec/api'), await readFile(new URL('./fixture.tcx', import.meta.url), 'utf8'))));
