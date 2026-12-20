import { createSource } from "../../core/index.js";
import { AstmError } from "../astm/types.js";
import type { AstmPort } from "../astm/client.js";
import {
  connectAstmMessages,
  type AstmMessageStreamOptions,
  type AstmMessageBatch,
  type AstmMessageConnection,
  type AstmMessageCloseReport,
} from "../astm/message-client.js";
import type { SysmexCnModel, SysmexCnMessage } from "./models.js";
import { projectSysmexCnMessage } from "./parser.js";
export type SysmexCnOptions<
  P extends AstmPort = AstmPort,
  M extends SysmexCnModel = SysmexCnModel,
> = AstmMessageStreamOptions<P> & {
  /** Required host-selected model. Source header must agree;not firmware/region detection. */ readonly model: M;
};
export interface SysmexCnBatch<
  M extends SysmexCnModel = SysmexCnModel,
> extends Omit<AstmMessageBatch, "message"> {
  readonly message: SysmexCnMessage<M>;
}
export type SysmexCnCloseReport = AstmMessageCloseReport;
export interface SysmexCnConnection<
  P extends AstmPort = AstmPort,
  M extends SysmexCnModel = SysmexCnModel,
> extends Omit<AstmMessageConnection<P>, "read"> {
  read(): Promise<SysmexCnBatch<M>>;
}
const keys = [
  "model",
  "source",
  "openPort",
  "signal",
  "mode",
  "acceptFrame",
  "allowSession",
  "onProtocol",
  "timeoutMs",
  "closeTimeoutMs",
  "maxChunkBytes",
  "maxFrameTextBytes",
  "maxRejectedEvents",
  "maxRecordBytes",
  "maxMessageBytes",
  "maxRecords",
  "maxFields",
  "maxMessageFrames",
  "maxNativeFrameBytes",
];
function own(
  value: unknown,
  allowed: readonly string[],
): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new AstmError("input");
  const descriptors = Object.getOwnPropertyDescriptors(value),
    copy: Record<string, unknown> = {};
  for (const key of Reflect.ownKeys(descriptors)) {
    if (
      typeof key !== "string" ||
      !allowed.includes(key) ||
      !("value" in descriptors[key])
    )
      throw new AstmError("input");
    copy[key] = descriptors[key].value;
  }
  return copy;
}
/** Snapshot trusted configuration;no getters,choosers,remote retargeting or I/O. */
export function cnOptions<P extends AstmPort, M extends SysmexCnModel>(
  input: SysmexCnOptions<P, M>,
): SysmexCnOptions<P, M> {
  const o = own(input, keys),
    source = own(o.source, [
      "targetUserId",
      "connectionId",
      "deviceId",
      "transport",
    ]);
  if (
    !Object.hasOwn(o, "model") ||
    !["CN-3000", "CN-6000", "CN-3500", "CN-6500"].includes(o.model as string)
  )
    throw new AstmError("input");
  if (
    Object.keys(source).length !== 4 ||
    Object.values(source).some(
      (v) =>
        typeof v !== "string" ||
        !v.trim() ||
        v.length > 256 ||
        v.includes("\0"),
    ) ||
    !["tcp", "serial"].includes(source.transport as string)
  )
    throw new AstmError("input");
  if (
    o.maxFrameTextBytes !== undefined &&
    (!Number.isSafeInteger(o.maxFrameTextBytes) ||
      Number(o.maxFrameTextBytes) < 1 ||
      Number(o.maxFrameTextBytes) > 63993)
  )
    throw new AstmError("input");
  if (o.signal !== undefined && !(o.signal instanceof AbortSignal))
    throw new AstmError("input");
  return Object.freeze({
    ...o,
    source: createSource(source as unknown as SysmexCnOptions<P, M>["source"]),
    maxFrameTextBytes: o.maxFrameTextBytes ?? 63993,
  }) as unknown as SysmexCnOptions<P, M>;
}
/** Owned analyzer-to-host CN9.03 E1394-97 report feed using the canonical ASTM
 * receiver. Host supplies an authorized serial port,accepted plain TCP port or sender
 * mirror. Receiver ACK follows the explicit awaited acceptFrame policy;passive mode
 * never writes. No background drain,reconnect,order sender,file acquisition or SDK. */
export async function connectSysmexCn<
  P extends AstmPort = AstmPort,
  M extends SysmexCnModel = SysmexCnModel,
>(input: SysmexCnOptions<P, M>): Promise<SysmexCnConnection<P, M>> {
  const options = cnOptions(input),
    connection = await connectAstmMessages<P>(options);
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
        return {
          ...batch,
          message: projectSysmexCnMessage(batch.message, options.model),
        };
      } catch (e) {
        await connection.close();
        throw e;
      }
    },
  });
}
