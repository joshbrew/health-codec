import { readFile } from 'node:fs/promises';
import { tcxDevice } from 'health-codec/files/tcx';
export async function createDevices() { return { route: { device: tcxDevice(), setup: await readFile(new URL('../../health-codec/tests/fixtures/tcx-route-reference.tcx', import.meta.url), 'utf8') } }; }
