import { type AstmMessageStreamOptions, type AstmMessageBatch, type AstmMessageConnection, type AstmMessageCloseReport } from "../astm/message-client.js";
import type { AtellicaMessage } from "./models.js";
export type AtellicaOptions = AstmMessageStreamOptions;
export interface AtellicaBatch extends Omit<AstmMessageBatch, "message"> {
    readonly message: AtellicaMessage;
}
export type AtellicaCloseReport = AstmMessageCloseReport;
export interface AtellicaConnection extends Omit<AstmMessageConnection, "read"> {
    read(): Promise<AtellicaBatch>;
}
/** Owned receive-only Rev12 projection over the canonical bounded ASTM application reader. */
export declare function connectAtellica(input: AtellicaOptions): Promise<AtellicaConnection>;
