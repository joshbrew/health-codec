import { pullDevice } from "../../api/pull.js";
import { connectMoxy, snapshotMoxyDeviceOptions } from "./client.js";
import { MoxyError } from "./types.js";
import type {
  MoxyDeviceOptions,
  MoxySetup,
  MoxyReading,
  MoxyConnection,
  MoxyNirsData,
} from "./session-types.js";

/** Pin one host-configured muscle-oxygen channel (1..15). Familiar getNirs/streams.nirs
 * preserve both quantities together and the full native reading in raw. No getPpg,
 * arterial getOxygenSaturation or other unsupported sensor getters are advertised.
 * Empty start/setup only; identity/channel/opener cannot be supplied by a remote caller.
 * No port or background reader is opened until start. Native .api.connection().read()
 * returns every frame; do not mix that reader with active common reads/streams. */
export function moxyDevice(channel: number, input: MoxyDeviceOptions) {
  const options = snapshotMoxyDeviceOptions(channel, input);
  return pullDevice({
    id: `moxy:converter:${channel}`,
    transport: "serial",
    routes: {
      nirs: {
        read: (connection: MoxyConnection) => connection.read(),
        select: (reading: MoxyReading): MoxyNirsData | undefined =>
          reading.packet.channel === channel && reading.packet.muscleOxygen
            ? { ...reading.packet.muscleOxygen, channel, clock: reading.clock }
            : undefined,
      },
    },
    connect(values: MoxySetup, signal: AbortSignal) {
      if (
        !values ||
        typeof values !== "object" ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(values)) ||
        Reflect.ownKeys(values).length
      )
        throw new MoxyError("ownership");
      return connectMoxy({ ...options, signal });
    },
  });
}
