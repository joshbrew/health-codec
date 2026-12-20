import { createHealthApi } from 'health-codec/api';
import { shimmerDevice, createShimmerProjection } from 'health-codec/local/shimmer';
import type { ShimmerSdk, ShimmerObjectCluster, ShimmerInquiry } from 'health-codec/local/shimmer';
interface NativeCluster extends ShimmerObjectCluster { getAll(name: string): unknown[] }
declare class NativeClient {
  onStreamFrame: ((frame: NativeCluster) => void) | null;
  onDisconnect: ((reason?: Error) => void) | null;
  deviceVersion: { hardwareVersion: number } | null;
  connect(transport?: { kind: 'serial' }): Promise<void>;
  disconnect(): Promise<void>;
  inquiry(): Promise<ShimmerInquiry>;
  startStreaming(): Promise<void>;
  stopStreaming(): Promise<void>;
  setSamplingRate(hz: number): Promise<number>;
}
const native: ShimmerSdk = new NativeClient(); void native;
const sensor = createHealthApi({ sensor: shimmerDevice({ model: 'shimmer3', transport: 'serial', ownership: 'exclusive', expectedDeviceId: 'lab-board', createClient: () => new NativeClient(), open: client => client.connect({ kind: 'serial' }) }, { ppg: [{ name: 'ADC_A13', kind: 'raw' }] }) }).device('sensor');
await sensor.start();
const rate: number = await sensor.api.connection().sdk.setSamplingRate(128); void rate;
const result = await sensor.getPpg();
if (result.status === 'ok') {
  const kind: 'raw' | 'cal' | null = result.data.ppg.frames[0][0].kind;
  const quality: boolean | null = result.raw.frames[0].crcOk;
  const nativeBytes: Uint8Array | null = result.raw.frames[0].raw;
  const grouped = createShimmerProjection({ ppg: [{ name: 'ADC_A13', kind: 'raw' }], events: [{ name: 'TIMESTAMP', kind: 'raw' }] })(result.raw);
  const stamp: number = grouped.events.frames[0][0].value;
  void [kind, quality, nativeBytes, stamp];
}
// @ts-expect-error A selected-field hint must explicitly distinguish raw/cal/null.
shimmerDevice({ model: 'shimmer3', transport: 'serial', ownership: 'exclusive', expectedDeviceId: 'lab', createClient: () => new NativeClient() }, { ppg: [{ name: 'ADC_A13' }] });
// @ts-expect-error Native methods retain their exact arguments.
sensor.api.connection().sdk.setSamplingRate('128');
