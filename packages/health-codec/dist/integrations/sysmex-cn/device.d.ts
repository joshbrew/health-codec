import type { AstmPort } from "../astm/client.js";
import type { SysmexCnModel, SysmexCnMessage } from "./models.js";
import { type SysmexCnOptions, type SysmexCnConnection, type SysmexCnBatch } from "./client.js";
/** Startup cancellation as an own data property only;inherited/accessor signals are
 * rejected. Model,source,port and ACK policy remain factory-pinned. */
export interface SysmexCnSetup {
    readonly signal?: AbortSignal;
}
/** Familiar setup/getEvents/stream/disconnect,one native report cursor. All source
 * result/comment/reference views operate on that same message;native .api retains
 * exact concrete port/socket methods,diagnostics and original cleanup receipt. */
export declare function sysmexCnDevice<P extends AstmPort = AstmPort, M extends SysmexCnModel = SysmexCnModel>(input: SysmexCnOptions<P, M>): import("../../api/pull.js").PullDeviceDefinition<SysmexCnSetup, SysmexCnConnection<P, M>, SysmexCnBatch<M>, {
    events: {
        read: (c: SysmexCnConnection<P, M>) => Promise<SysmexCnBatch<M>>;
        select: (b: SysmexCnBatch<M>) => SysmexCnMessage<M>;
    };
}>;
