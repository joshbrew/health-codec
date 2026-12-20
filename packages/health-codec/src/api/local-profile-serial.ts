import { callbackDevice, type LocalCallbacks, type LocalRoute } from './callback.js';
import { type WithoutCallbacks } from './local-utils.js';
import { profilePacketBytes, type ProfileBleOptions } from './local-profile.js';
import { healthGetters, type HealthMetric } from './types.js';
import type { DeviceReading } from '../local/devices/client.js';
import { getDeviceProfile } from '../local/devices/profiles.js';
import type { ProfileSerialReading } from '../local/devices/profile-models.js';
import { connectDeviceSerial, type DeviceSerialOptions } from '../local/devices/worker-client.js';
export type { ProfileBleOptions } from './local-profile.js';

export type ProfileSerialSetup = Omit<WithoutCallbacks<DeviceSerialOptions>, 'profile'>;
/** Vendor-profile serial worker. The explicit semantic labels select whole sample packets; events selects native logs/status/unknown packets.
 * Serial framing,decode state and ACK stay in the existing worker; no generic interleaved format is assumed. Start commands require opt-in.
 */
export function profileSerialDevice<const Id extends string, const Metrics extends readonly HealthMetric[]>(
  profileId: Id,
  metrics: Metrics,
  options: ProfileBleOptions = {},
) {
  const profile = getDeviceProfile(profileId);
  if (
    !profile.serial ||
    !Array.isArray(metrics) ||
    !metrics.length ||
    new Set(metrics).size !== metrics.length ||
    metrics.some((m) => !Object.hasOwn(healthGetters, m))
  )
    throw new TypeError('Declare serial profile and unique metric labels');
  const { startOnSetup = false, ...bounds } = options;
  if (typeof startOnSetup !== 'boolean') throw new TypeError('Invalid start policy');
  type Connection = Awaited<ReturnType<typeof connectDeviceSerial>>;
  const routes = Object.fromEntries(
    metrics.map((metric) => [
      metric,
      {
        select: (reading: DeviceReading) =>
          (metric === 'events' ? reading.packet.kind !== 'samples' : reading.packet.kind === 'samples')
            ? reading
            : undefined,
      },
    ]),
  ) as {
    [K in Metrics[number]]: LocalRoute<Connection, DeviceReading> & {
      select: (reading: DeviceReading) => ProfileSerialReading<Id, K> | undefined;
    };
  };
  return callbackDevice({
    id: profileId,
    transport: 'serial',
    ...bounds,
    routes,
    async connect(input: ProfileSerialSetup, events: LocalCallbacks<DeviceReading>, signal: AbortSignal) {
      const connection = await connectDeviceSerial({
        ...input,
        profile: profileId,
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
  });
}
