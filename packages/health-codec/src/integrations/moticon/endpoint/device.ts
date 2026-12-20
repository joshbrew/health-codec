import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { createSource } from "../../../core/index.js";
import { endpointFields } from "./codec.js";
import {
  MoticonEndpointError as E,
  type MoticonEndpointSession,
  type MoticonEndpointReading,
  type MoticonEndpointMetadata,
} from "./types.js";
export interface MoticonEndpointMapping {
  readonly activity?: true;
  readonly profile?: true;
}
export interface MoticonEndpointDeviceOptions<
  Input,
  C extends MoticonEndpointSession,
> {
  readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type MoticonEndpointRoutes<C extends MoticonEndpointSession, M> = {
  readonly [K in Keys<M>]: PullRoute<
    C,
    MoticonEndpointReading | MoticonEndpointMetadata
  > & {
    read(
      c: C,
    ): Promise<
      K extends "profile" ? MoticonEndpointMetadata : MoticonEndpointReading
    >;
    select(
      r: K extends "profile" ? MoticonEndpointMetadata : MoticonEndpointReading,
    ): K extends "profile" ? MoticonEndpointMetadata : MoticonEndpointReading;
  };
};
/** Common profile/activity only until the matching SDK schema is supplied.
 * Native connection types are retained on .api;no sensor fields/commands guessed. */
export function moticonEndpointDevice<
  const M extends MoticonEndpointMapping,
  Input,
  C extends MoticonEndpointSession,
>(mapping: M, options: MoticonEndpointDeviceOptions<Input, C>) {
  const selected = endpointFields(mapping, ["activity", "profile"]),
    o = endpointFields(options, ["connect"]);
  if (
    !Object.keys(selected).length ||
    Object.values(selected).some((v) => v !== true) ||
    typeof o.connect !== "function"
  )
    throw new E("input");
  const states = new WeakMap<
    C,
    {
      metadata: MoticonEndpointMetadata;
      source: MoticonEndpointReading["source"];
      next: number;
    }
  >();
  const next = async (c: C) => {
    const r = await c.read(),
      s = states.get(c)!,
      f = r?.frame;
    if (
      !r ||
      !f ||
      r.receivedPacketIndex !== s.next ||
      !Number.isSafeInteger(s.next + 1) ||
      !Number.isFinite(r.receivedTimeMs) ||
      ["targetUserId", "connectionId", "deviceId", "transport"].some(
        (k) =>
          r.source[k as keyof typeof r.source] !==
          s.source[k as keyof typeof s.source],
      ) ||
      f.profile !== s.metadata.profile ||
      !Number.isSafeInteger(f.length) ||
      f.length < 0 ||
      f.length > s.metadata.maxMessageBytes ||
      !(f.raw instanceof Uint8Array) ||
      !(f.raw.buffer instanceof ArrayBuffer) ||
      f.raw.buffer.byteLength > 65537 ||
      f.raw.length !== f.length + 2 ||
      f.raw[0] * 256 + f.raw[1] !== f.length ||
      !(f.payload instanceof Uint8Array) ||
      f.payload.buffer !== f.raw.buffer ||
      f.payload.byteOffset !== f.raw.byteOffset + 2 ||
      f.payload.length !== f.length
    )
      throw new E("format");
    s.next++;
    return r;
  };
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      k === "profile"
        ? {
            read: async (c: C) => states.get(c)!.metadata,
            select: (h: MoticonEndpointMetadata) => h,
          }
        : { read: next, select: (r: MoticonEndpointReading) => r },
    ]),
  ) as unknown as MoticonEndpointRoutes<C, M>;
  return pullDevice<
    Input,
    C,
    MoticonEndpointReading | MoticonEndpointMetadata,
    MoticonEndpointRoutes<C, M>
  >({
    id: "moticon-endpoint",
    transport: "moticon-endpoint-bytes",
    connect: o.connect as MoticonEndpointDeviceOptions<Input, C>["connect"],
    routes,
    validate: (c) => {
      const m = c.metadata();
      if (
        m?.profile !== "opengo-guide-3.4-u16be" ||
        m.framing !== "uint16-big-endian-payload-length" ||
        m.payload !== "opaque-protobuf" ||
        m.schema !== "not-provided" ||
        !Number.isSafeInteger(m.maxMessageBytes) ||
        m.maxMessageBytes < 0 ||
        m.maxMessageBytes > 65535
      )
        throw new E("format");
      const source = endpointFields(c.source, [
        "targetUserId",
        "connectionId",
        "deviceId",
        "transport",
      ]);
      for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
        if (
          typeof source[k] !== "string" ||
          !(source[k] as string).trim() ||
          (source[k] as string).length > 256 ||
          /[\x00-\x1f\x7f]/.test(source[k] as string)
        )
          throw new E("input");
      states.set(c, {
        metadata: Object.freeze({ ...m }),
        source: createSource(source as unknown as C["source"]),
        next: 0,
      });
    },
  });
}
