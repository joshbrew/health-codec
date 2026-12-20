import { callbackDevice, type LocalCallbacks, type LocalRoute } from './callback.js';
import { type WithoutCallbacks } from './local-utils.js';
import { profilePacketBytes, type ProfileBleOptions } from './local-profile.js';
import { metricKeys } from './local-utils.js';
import type { HealthMetric } from './types.js';
import { connectDeviceBle, type DeviceBleOptions, type DeviceReading } from '../local/devices/client.js';
import { getDeviceProfile } from '../local/devices/profiles.js';
import type { ProfilePacket, ProfileReading } from '../local/devices/profile-models.js';
export type { ProfileBleOptions } from './local-profile.js';

export type ProfileBleSetup<Id extends string = string> = Omit<
  WithoutCallbacks<DeviceBleOptions>,
  'profile' | 'decode'
> & {
  /** Optional worker/custom decoder must preserve this profile's native packet contract. Use a dynamic string profile ID for arbitrary firmware outputs. */
  decode?<Stream extends string>(stream: Stream, value: Uint8Array): Promise<ProfilePacket<Id, Stream>[]>;
};
/** Existing profile acquisition, with explicit stream-to-metric mapping and unchanged DeviceReading/packet/raw bytes.
 * Whole packets are retained; semantic labels do not imply calibration or channel subsets. No speculative start command is sent.
 */
export function profileBleDevice<
  const Id extends string,
  const Mapping extends Partial<Record<HealthMetric, readonly string[]>>,
>(profileId: Id, mapping: Mapping, options: ProfileBleOptions = {}) {
  const profile = getDeviceProfile(profileId),
    keys = metricKeys(mapping),
    selected = Object.fromEntries(keys.map((key) => [key, [...mapping[key]!]]));
  for (const streams of Object.values(selected))
    if (
      !streams.length ||
      new Set(streams).size !== streams.length ||
      streams.some((stream) => !profile.ble?.streams[stream])
    )
      throw new TypeError('Metric maps to unknown profile stream');
  const { startOnSetup = false, ...bounds } = options;
  if (typeof startOnSetup !== 'boolean') throw new TypeError('Invalid start policy');
  type Connection = Awaited<ReturnType<typeof connectDeviceBle>>;
  const routes = Object.fromEntries(
    keys.map((metric) => [
      metric,
      {
        select: (reading: DeviceReading) => (selected[metric].includes(reading.stream) ? reading : undefined),
      },
    ]),
  ) as {
    [K in keyof Mapping]: LocalRoute<Connection, DeviceReading> & {
      select: (
        reading: DeviceReading,
      ) =>
        ProfileReading<Id, Mapping[K] extends readonly (infer S extends string)[] ? S : string> | undefined;
    };
  };
  return callbackDevice({
    id: profileId,
    transport: 'bluetooth',
    ...bounds,
    async connect(input: ProfileBleSetup<Id>, events: LocalCallbacks<DeviceReading>, signal: AbortSignal) {
      if (Object.values(selected).some((streams) => streams.some((s) => !input.streams.includes(s))))
        throw new TypeError('Metric refers to an unselected native stream');
      const connection = await connectDeviceBle({
        ...input,
        profile,
        signal,
        onReading: events.push,
        onError: events.fail,
        onDisconnect: () => events.fail(),
      });
      try {
        if (startOnSetup) await connection.start();
        return connection;
      } catch (error) {
        await connection.close();
        throw error;
      }
    },
    retainedBytes: profilePacketBytes,
    routes,
  });
}
