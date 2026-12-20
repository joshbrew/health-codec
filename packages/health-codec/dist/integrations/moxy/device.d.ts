import type { MoxyDeviceOptions, MoxyReading, MoxyConnection, MoxyNirsData } from "./session-types.js";
/** Pin one host-configured muscle-oxygen channel (1..15). Familiar getNirs/streams.nirs
 * preserve both quantities together and the full native reading in raw. No getPpg,
 * arterial getOxygenSaturation or other unsupported sensor getters are advertised.
 * Empty start/setup only; identity/channel/opener cannot be supplied by a remote caller.
 * No port or background reader is opened until start. Native .api.connection().read()
 * returns every frame; do not mix that reader with active common reads/streams. */
export declare function moxyDevice(channel: number, input: MoxyDeviceOptions): import("../../api/pull.js").PullDeviceDefinition<Readonly<Record<string, never>>, MoxyConnection, MoxyReading, {
    nirs: {
        read: (connection: MoxyConnection) => Promise<MoxyReading>;
        select: (reading: MoxyReading) => MoxyNirsData | undefined;
    };
}>;
