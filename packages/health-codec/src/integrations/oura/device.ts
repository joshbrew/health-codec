import { defineHealthDevice } from '../../api/index.js';
import type { OuraDataQuery, createOuraDataClient } from './cloud/oura.js';
import { configured, reading } from '../../api/configured.js';

/** Oura native pages. Sleep documents preserve stages, offsets, readiness and missing values; no raw PPG route is advertised. */
export function ouraDevice(client: ReturnType<typeof createOuraDataClient>) {
  return defineHealthDevice({
    ...configured('oura', client),
    getSleep: (query: OuraDataQuery = {}) => reading(client.list('sleep', query)),
    getHeartRate: (query: OuraDataQuery = {}) => reading(client.list('heart-rate', query)),
    getActivity: (query: OuraDataQuery = {}) => reading(client.list('daily-activity', query)),
    getOxygenSaturation: (query: OuraDataQuery = {}) => reading(client.list('daily-spo2', query)),
    getProfile: () => reading(client.personalInfo()),
    getDevices: (query: OuraDataQuery = {}) => reading(client.list('ring-configuration', query)),
  });
}
