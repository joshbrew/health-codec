import { helioStrapFixture as standardFixture } from './helio-strap-fixture.mjs';
export async function proveXiaomiHeartRate(loadDevice, loadApi) {
  const { xiaomiHeartRateDevice } = await loadDevice(), { createHealthApi } = await loadApi(), f = standardFixture();
  const { heartRatePushEnabled: _oldSetting, ...native } = f.options;
  const band = createHealthApi({ band: xiaomiHeartRateDevice('smart-band-10') }).device('band');
  const action = await band.setup(native);if (action.status !== 'action-required' || f.calls.length) throw Error('Missing inert model setting guidance');
  await band.start({ ...native, broadcastEnabled: true });const pending = band.getHeartRate();await new Promise(resolve => setTimeout(resolve, 0));f.characteristic.emit([0x1f, 0x58, 2, 0x34, 0x12, 0, 4, 0, 2]);const r = await pending;
  if (r.status !== 'ok' || r.raw !== r.data.heartRate || r.raw.hr !== 600 || r.raw.rrIntervalsMs[0] !== 1000 || r.raw.rrIntervalsMs[1] !== 500 || r.raw.timestamp !== 1234 || r.raw.sensorContact !== 'detected' || r.raw.energyExpendedKj !== 0x1234) throw Error('Native standard fields changed');
  await band.disconnect();if (f.calls.filter(c => c[0] === 'disconnect').length !== 1 || f.calls.filter(c => c[0] === 'stopNotifications').length !== 1) throw Error('Owned cleanup');
  return { modelSettingGuidance: true, canonicalStandardDecoder: true, nativeBpmRrContactEnergy: true, hostReceiptClock: true, cleanClose: true, syntheticStandardService: true, physicalXiaomi: false, rawPpg: false, privateProtocol: false };
}
