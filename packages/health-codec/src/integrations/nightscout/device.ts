import { defineHealthDevice } from '../../api/index.js';
import type { createNightscoutDataClient, NightscoutSearch } from './cloud/nightscout.js';
import { configured, reading } from '../../api/configured.js';

/** Nightscout V3 native records. Server/egress policy and redaction remain owned by the supplied session/client. */
export function nightscoutDevice(client: ReturnType<typeof createNightscoutDataClient>) {
  return defineHealthDevice({
    ...configured('nightscout', client),
    getGlucose: (query: NightscoutSearch = {}) => reading(client.search('entries', query)),
    getEvents: (query: NightscoutSearch = {}) => reading(client.search('treatments', query)),
    getProfile: (query: NightscoutSearch = {}) => reading(client.search('profile', query)),
    getDevices: (query: NightscoutSearch = {}) => reading(client.search('devicestatus', query)),
  });
}
