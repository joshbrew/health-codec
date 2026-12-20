import { defineHealthDevice, healthReading } from '../../api/index.js';
import { configured } from '../../api/configured.js';
import { createUltrahumanPersonalClient, selectUltrahumanMetrics } from './cloud/client.js';
import type { UltrahumanDayQuery, UltrahumanMetricType, UltrahumanRecordingQuery } from './cloud/client.js';
/** Ring/CGM calendar reads; each named getter makes one native daily read and returns selected native metric objects alongside the complete raw envelope. */
export function ultrahumanDevice(client: ReturnType<typeof createUltrahumanPersonalClient>) {
  const read = async <const K extends UltrahumanMetricType>(
    input: UltrahumanDayQuery,
    types: readonly K[],
  ) => {
    const raw = await client.daily(input);
    return healthReading(selectUltrahumanMetrics(raw, types), raw);
  };
  return defineHealthDevice({
    ...configured('ultrahuman', client),
    getSleep: (input: UltrahumanDayQuery) =>
      read(input, [
        'sleep',
        'sleep_score',
        'total_sleep',
        'sleep_efficiency',
        'time_in_bed',
        'rem_sleep',
        'deep_sleep',
        'light_sleep',
        'restorative_sleep',
        'full_sleep_cycles',
        'tosses_and_turns',
      ]),
    getHeartRate: (input: UltrahumanDayQuery) => read(input, ['hr', 'night_rhr', 'sleep_rhr']),
    getHrv: (input: UltrahumanDayQuery) => read(input, ['hrv', 'avg_sleep_hrv']),
    getSteps: (input: UltrahumanDayQuery) => read(input, ['steps']),
    getActivity: (input: UltrahumanDayQuery) =>
      read(input, ['motion', 'active_minutes', 'movement_index', 'vo2_max']),
    getTemperature: (input: UltrahumanDayQuery) =>
      read(input, ['temp', 'temperature_deviation', 'average_body_temperature']),
    getGlucose: (input: UltrahumanDayQuery) =>
      read(input, [
        'glucose',
        'average_glucose',
        'glucose_variability',
        'metabolic_score',
        'hba1c',
        'time_in_target',
      ]),
    getOxygenSaturation: (input: UltrahumanDayQuery) => read(input, ['spo2']),
    /** Native PPG recording/session list, not a live waveform. Download and incremental parsing are explicit native tools. */
    getPpg: async (input: UltrahumanRecordingQuery = {}) => healthReading(await client.ppgRecordings(input)),
  });
}
