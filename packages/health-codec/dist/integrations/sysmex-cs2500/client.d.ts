import { type SysmexCs2500Profile, type SysmexCs2500DefaultProfile, type SysmexCs2500ProfileChoice } from "./profiles.js";
import type { AstmPort } from "../astm/client.js";
import { type AstmMessageStreamOptions, type AstmMessageBatch, type AstmMessageConnection, type AstmMessageCloseReport } from "../astm/message-client.js";
import type { SysmexCs2500Message } from "./models.js";
export type SysmexCs2500Options<P extends AstmPort = AstmPort, Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile> = AstmMessageStreamOptions<P> & SysmexCs2500ProfileChoice<Q>;
export interface SysmexCs2500Batch<Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile> extends Omit<AstmMessageBatch, "message"> {
    readonly message: SysmexCs2500Message<Q>;
}
export type SysmexCs2500CloseReport = AstmMessageCloseReport;
export interface SysmexCs2500Connection<P extends AstmPort = AstmPort, Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile> extends Omit<AstmMessageConnection<P>, "read"> {
    read(): Promise<SysmexCs2500Batch<Q>>;
}
/** Snapshot host configuration without invoking accessors. Application,ownership and
 * transport bounds are additionally checked by the canonical ASTM connection before I/O. */
export declare function cs2500Options<P extends AstmPort, Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile>(input: SysmexCs2500Options<P, Q>): SysmexCs2500Options<P, Q> & {
    readonly profile: Q;
};
/** Owned CS-2500 analyzer-to-host E1394-97 feed. US3.01 is the default;OUS3.02
 * requires its explicit profile literal. The shared header cannot identify the region.
 * The selected host supplies
 * an authorized serial port,accepted native TCP socket or sender-side passive mirror.
 * Receiver mode awaits explicit frame acceptance before ACK;no sender/orders,background
 * drain,automatic reconnection,attachment download or patient-account attribution. */
export declare function connectSysmexCs2500<P extends AstmPort = AstmPort, Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile>(input: SysmexCs2500Options<P, Q>): Promise<SysmexCs2500Connection<P, Q>>;
