import type { ResmedSessionOptions, ResmedSessionHost, ResmedSessionReport, ResmedSessionsConnection, ResmedSessionsDeviceOptions } from "./session-types.js";
/** Internal collector over the card's already pinned open/source/lease callbacks;all reads/cleanup use canonical owners. */
export declare function collectResmedSessions(host: ResmedSessionHost, inputOptions: ResmedSessionOptions): Promise<ResmedSessionReport>;
/** Finite session-evidence profile over a host-owned collector. All file closes must acknowledge before common readiness.
 * Pass the same definition to a worker/HTTP/socket registry;no disk paths or clock/owner selection are accepted from remote setup.
 */
export declare function resmedSessionsDevice(options: ResmedSessionsDeviceOptions): import("../../api/pull.js").PullDeviceDefinition<undefined, ResmedSessionsConnection, ResmedSessionReport, {
    profile: {
        read: (c: ResmedSessionsConnection) => Promise<ResmedSessionReport>;
        select: (r: ResmedSessionReport) => ResmedSessionReport;
    };
}>;
