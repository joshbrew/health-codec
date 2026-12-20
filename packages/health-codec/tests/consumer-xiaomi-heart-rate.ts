import { createHealthApi } from 'health-codec/api';
import { xiaomiHeartRateDevice, type XiaomiHeartRateSetup, type HeartRateReading } from 'health-codec/local/xiaomi/heart-rate';
import { createCapacitorBluetooth, type CapacitorBleClient } from 'health-codec/local/capacitor';
declare const setup: XiaomiHeartRateSetup;
declare const ble: CapacitorBleClient;
async function hints() {
  const band = createHealthApi({ band: xiaomiHeartRateDevice('smart-band-10') }).device('band');await band.start(setup);
  const r = await band.getHeartRate();if (r.status === 'ok') { const native: HeartRateReading = r.raw;const intervals: Float64Array = r.data.heartRate.rrIntervalsMs;void native;void intervals; }
  for await (const r of band.stream('heartRate')) { if (r.status === 'ok') { const bpm: number = r.raw.hr;void bpm; }break; }
  const id: string = band.api.connection().source.deviceId;void id;await band.disconnect();
  const bluetooth = createCapacitorBluetooth(ble);await bluetooth.initialize();await band.start({ ...setup, device: undefined, bluetooth });await band.disconnect();await bluetooth.close();
  // @ts-expect-error Scope does not guess undocumented models from a brand name.
  xiaomiHeartRateDevice('redmi-watch-5');
  // @ts-expect-error Confirmation is a boolean.
  band.start({ ...setup, broadcastEnabled: 'yes' });
  // @ts-expect-error Cloud credentials are not Bluetooth setup fields.
  band.start({ ...setup, apiKey: 'not-used' });
  // @ts-expect-error Heart-rate broadcasting does not expose raw PPG.
  band.getPpg();
}
void hints;
