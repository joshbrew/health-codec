import {
  cs2500Profile,
  type SysmexCs2500Profile,
  type SysmexCs2500DefaultProfile,
  type SysmexCs2500ProfileChoice,
} from "./profiles.js";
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
import type { SysmexCs2500Message } from "./models.js";
import { projectSysmexCs2500Message } from "./parser.js";

export type SysmexCs2500Options<
  P extends AstmPort = AstmPort,
  Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile,
> = AstmMessageStreamOptions<P> & SysmexCs2500ProfileChoice<Q>;
export interface SysmexCs2500Batch<
  Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile,
> extends Omit<AstmMessageBatch, "message"> {
  readonly message: SysmexCs2500Message<Q>;
}
export type SysmexCs2500CloseReport = AstmMessageCloseReport;
export interface SysmexCs2500Connection<
  P extends AstmPort = AstmPort,
  Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile,
> extends Omit<AstmMessageConnection<P>, "read"> {
  read(): Promise<SysmexCs2500Batch<Q>>;
}
const keys = [
  "profile",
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
  const d = Object.getOwnPropertyDescriptors(value),
    copy: Record<string, unknown> = {};
  for (const key of Reflect.ownKeys(d)) {
    if (
      typeof key !== "string" ||
      !allowed.includes(key) ||
      !("value" in d[key])
    )
      throw new AstmError("input");
    copy[key] = d[key].value;
  }
  return copy;
}
/** Snapshot host configuration without invoking accessors. Application,ownership and
 * transport bounds are additionally checked by the canonical ASTM connection before I/O. */
export function cs2500Options<
  P extends AstmPort,
  Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile,
>(
  input: SysmexCs2500Options<P, Q>,
): SysmexCs2500Options<P, Q> & { readonly profile: Q } {
  const o = own(input, keys),
    source = own(o.source, [
      "targetUserId",
      "connectionId",
      "deviceId",
      "transport",
    ]);
  if (!Object.hasOwn(input, "profile") && "profile" in input)
    throw new AstmError("input");
  for (const v of Object.values(source))
    if (
      typeof v !== "string" ||
      !v.trim() ||
      v.length > 256 ||
      v.includes("\0")
    )
      throw new AstmError("input");
  if (
    Object.keys(source).length !== 4 ||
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
    profile: cs2500Profile(o.profile),
    source: createSource(source as unknown as SysmexCs2500Options<P>["source"]),
    maxFrameTextBytes: o.maxFrameTextBytes ?? 63993,
  }) as unknown as SysmexCs2500Options<P, Q> & { readonly profile: Q };
}
/** Owned CS-2500 analyzer-to-host E1394-97 feed. US3.01 is the default;OUS3.02
 * requires its explicit profile literal. The shared header cannot identify the region.
 * The selected host supplies
 * an authorized serial port,accepted native TCP socket or sender-side passive mirror.
 * Receiver mode awaits explicit frame acceptance before ACK;no sender/orders,background
 * drain,automatic reconnection,attachment download or patient-account attribution. */
export async function connectSysmexCs2500<
  P extends AstmPort = AstmPort,
  Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile,
>(input: SysmexCs2500Options<P, Q>): Promise<SysmexCs2500Connection<P, Q>> {
  const options = cs2500Options<P, Q>(input),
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
          message: projectSysmexCs2500Message(batch.message, options.profile),
        };
      } catch (e) {
        await connection.close();
        throw e;
      }
    },
  });
}
