import { defineHealthDevice } from '../../api/index.js';
import type { createBiostrapDataClient } from './cloud/biostrap.js';
import { configured, reading } from '../../api/configured.js';

/** Biostrap day summaries. The native client redacts credential-bearing fields before returning; raw here means that client's unchanged result. */
export function biostrapDevice(client: ReturnType<typeof createBiostrapDataClient>) {
  return defineHealthDevice({
    ...configured('biostrap', client),
    getSleep: (query: { readonly date: string }) => reading(client.sleep.sessions(query.date)),
    getHeartRate: (query: { readonly lastTimestamp: number; readonly limit?: number }) =>
      reading(client.biometrics(query.lastTimestamp, query.limit)),
    getHrv: (query: { readonly lastTimestamp: number; readonly limit?: number }) =>
      reading(client.biometrics(query.lastTimestamp, query.limit)),
    getActivity: (query: { readonly lastTimestamp: number; readonly limit?: number }) =>
      reading(client.activities(query.lastTimestamp, query.limit)),
    getDevices: () => reading(client.devices()),
  });
}
