import type { AstmPort } from "../astm/client.js";
import { type AstmMessageStreamOptions, type AstmMessageBatch, type AstmMessageConnection, type AstmMessageCloseReport } from "../astm/message-client.js";
import type { SysmexCnModel, SysmexCnMessage } from "./models.js";
export type SysmexCnOptions<P extends AstmPort = AstmPort, M extends SysmexCnModel = SysmexCnModel> = AstmMessageStreamOptions<P> & {
    /** Required host-selected model. Source header must agree;not firmware/region detection. */ readonly model: M;
};
export interface SysmexCnBatch<M extends SysmexCnModel = SysmexCnModel> extends Omit<AstmMessageBatch, "message"> {
    readonly message: SysmexCnMessage<M>;
}
export type SysmexCnCloseReport = AstmMessageCloseReport;
export interface SysmexCnConnection<P extends AstmPort = AstmPort, M extends SysmexCnModel = SysmexCnModel> extends Omit<AstmMessageConnection<P>, "read"> {
    read(): Promise<SysmexCnBatch<M>>;
}
/** Snapshot trusted configuration;no getters,choosers,remote retargeting or I/O. */
export declare function cnOptions<P extends AstmPort, M extends SysmexCnModel>(input: SysmexCnOptions<P, M>): SysmexCnOptions<P, M>;
/** Owned analyzer-to-host CN9.03 E1394-97 report feed using the canonical ASTM
 * receiver. Host supplies an authorized serial port,accepted plain TCP port or sender
 * mirror. Receiver ACK follows the explicit awaited acceptFrame policy;passive mode
 * never writes. No background drain,reconnect,order sender,file acquisition or SDK. */
export declare function connectSysmexCn<P extends AstmPort = AstmPort, M extends SysmexCnModel = SysmexCnModel>(input: SysmexCnOptions<P, M>): Promise<SysmexCnConnection<P, M>>;
