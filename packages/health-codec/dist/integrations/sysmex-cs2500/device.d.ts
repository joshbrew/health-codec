import type { SysmexCs2500Profile, SysmexCs2500DefaultProfile } from "./profiles.js";
import type { AstmPort } from "../astm/client.js";
import { type SysmexCs2500Options, type SysmexCs2500Connection, type SysmexCs2500Batch } from "./client.js";
/** Common startup cancellation only. Endpoint,source,mode and receiver policy are
 * pinned in factory options and cannot be replaced by a setup request. */
export interface SysmexCs2500Setup {
    readonly signal?: AbortSignal;
}
/** One native message per common getEvents()/stream('events') call. Select every
 * assay,QC,CAL/LOT and attachment reference from that same report. The exact native
 * connection/port,diagnostics and original cleanup receipt remain on .api. */
export declare function sysmexCs2500Device<P extends AstmPort = AstmPort, Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile>(input: SysmexCs2500Options<P, Q>): import("../../api/pull.js").PullDeviceDefinition<SysmexCs2500Setup, SysmexCs2500Connection<P, Q>, SysmexCs2500Batch<Q>, {
    events: {
        read: (c: SysmexCs2500Connection<P, Q>) => Promise<SysmexCs2500Batch<Q>>;
        select: (b: SysmexCs2500Batch<Q>) => SysmexCs2500Message<Q>;
    };
}>;
import type { SysmexCs2500Message } from "./models.js";
