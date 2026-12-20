import { xiaomiHeartRateDevice } from 'health-codec/local/xiaomi/heart-rate';
import { helioStrapFixture as standardFixture } from '../../health-codec/tests/helio-strap-fixture.mjs';
export function createDevices() {
  const f = standardFixture(), start = f.characteristic.startNotifications.bind(f.characteristic);
  f.characteristic.startNotifications = async () => { await start();f.characteristic.emit([0x16, 72, 0, 4]);return f.characteristic; };
  const { heartRatePushEnabled: _oldSetting, ...native } = f.options;
  return { band: { device: xiaomiHeartRateDevice('smart-band-10'), setup: { ...native, broadcastEnabled: true, targetUserId: 'synthetic-owner' } } };
}
