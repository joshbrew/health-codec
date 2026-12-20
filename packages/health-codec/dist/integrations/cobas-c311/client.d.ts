import { type AstmMessageStreamOptions, type AstmMessageBatch, type AstmMessageConnection, type AstmMessageCloseReport } from "../astm/message-client.js";
import type { CobasC311Message } from "./models.js";
export type CobasC311Options = AstmMessageStreamOptions;
export interface CobasC311Batch extends Omit<AstmMessageBatch, "message"> {
    readonly message: CobasC311Message;
}
export type CobasC311CloseReport = AstmMessageCloseReport;
export interface CobasC311Connection extends Omit<AstmMessageConnection, "read"> {
    read(): Promise<CobasC311Batch>;
}
/** Owned receive-only c311 New Mode v1.3 feed. Frame ACK is an explicit host policy,
 * never application semantic acceptance or a clinical decision. No background reader or sender.
 */
export declare function connectCobasC311(input: CobasC311Options): Promise<CobasC311Connection>;
