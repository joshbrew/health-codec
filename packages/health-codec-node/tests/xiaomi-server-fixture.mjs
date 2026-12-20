import { xiaomiHealthDevice } from 'health-codec/local/xiaomi';
import { xiaomiFixture } from '../../health-codec/tests/xiaomi-fixture.mjs';
export function createDevices() {
  return { band: { setup: {}, device: xiaomiHealthDevice({ ...xiaomiFixture().options, records: { steps: 'steps', hrv: 'hrvRmssd', temperature: 'skinTemperature' } }) } };
}
