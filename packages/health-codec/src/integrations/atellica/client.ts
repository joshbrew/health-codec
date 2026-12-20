import {
  connectAstmMessages,
  type AstmMessageStreamOptions,
  type AstmMessageBatch,
  type AstmMessageConnection,
  type AstmMessageCloseReport,
} from "../astm/message-client.js";
import type { AtellicaMessage } from "./models.js";
import { projectAtellicaMessage } from "./parser.js";
export type AtellicaOptions = AstmMessageStreamOptions;
export interface AtellicaBatch extends Omit<AstmMessageBatch, "message"> {
  readonly message: AtellicaMessage;
}
export type AtellicaCloseReport = AstmMessageCloseReport;
export interface AtellicaConnection extends Omit<
  AstmMessageConnection,
  "read"
> {
  read(): Promise<AtellicaBatch>;
}
/** Owned receive-only Rev12 projection over the canonical bounded ASTM application reader. */
export async function connectAtellica(
  input: AtellicaOptions,
): Promise<AtellicaConnection> {
  const connection = await connectAstmMessages(input);
  return Object.freeze({
    api: connection.api,
    get closed() {
      return connection.closed;
    },
    stats: () => connection.stats(),
    close: () => connection.close(),
    async read() {
      const batch = await connection.read();
      try {
        return { ...batch, message: projectAtellicaMessage(batch.message) };
      } catch (error) {
        await connection.close();
        throw error;
      }
    },
  });
}
