import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEvent } from "../../../api/types.js";
import { validateNeuroelectricsTcpLayout } from "./codec.js";
import { isOwnedNeuroelectricsTcpSession } from "./client.js";
import {
  NeuroelectricsTcpError as E,
  type NeuroelectricsTcpLayout,
  type NeuroelectricsTcpBaseSession,
  type NeuroelectricsTcpReading,
  type NeuroelectricsTcpEeg,
} from "./types.js";
export function neuroelectricsTcpEvents(
  r: NeuroelectricsTcpReading,
): readonly HealthEvent[] {
  const p = r?.packet,
    markers = p?.markers;
  if (
    !p ||
    !Number.isSafeInteger(p.firstSample) ||
    p.firstSample < 0 ||
    !Number.isSafeInteger(p.sampleCount) ||
    p.sampleCount < 1 ||
    p.sampleCount > 4096 ||
    !Number.isSafeInteger(p.firstSample + p.sampleCount) ||
    typeof r.clockId !== "string" ||
    !r.clockId.length ||
    r.clockId.length > 2048 ||
    !Number.isFinite(p.layout?.sampleRateHz) ||
    p.layout.sampleRateHz <= 0
  )
    throw new E("format");
  if (!markers) {
    if (p.layout.markers !== false) throw new E("format");
    return [];
  }
  if (
    !(markers instanceof Int32Array) ||
    !(markers.buffer instanceof ArrayBuffer) ||
    markers.buffer.byteLength > 4194304 ||
    markers.length !== p.sampleCount ||
    p.layout.markers !== true
  )
    throw new E("format");
  const events: HealthEvent[] = [];
  for (let at = 0; at < markers.length; at++) {
    const code = markers[at];
    if (code !== 0)
      events.push({
        clock: {
          kind: "sample" as const,
          index: r.packet.firstSample + at,
          sampleRateHz: r.packet.layout.sampleRateHz,
          clockId: r.clockId,
        },
        code: { system: "neuroelectrics-nic-marker", value: code },
      });
  }
  return events;
}
type Eeg<C> = PullRoute<C, NeuroelectricsTcpReading> & {
  select(r: NeuroelectricsTcpReading): NeuroelectricsTcpEeg;
};
type Events<C> = PullRoute<C, NeuroelectricsTcpReading> & {
  select(r: NeuroelectricsTcpReading): readonly HealthEvent[];
};
export type NeuroelectricsTcpRoutes<L extends NeuroelectricsTcpLayout, C> = {
  readonly eeg: Eeg<C>;
} & (L extends { readonly markers: true }
  ? { readonly events: Events<C> }
  : {});
const claimed = new WeakSet<object>();
/** One owned live cursor shared by EEG/events. Use neuroelectricsTcpEvents(result.raw) on the same common EEG reading for synchronized markers without consuming another block. */
export function neuroelectricsTcpSourceDevice<
  const L extends NeuroelectricsTcpLayout,
  Input,
  C extends NeuroelectricsTcpBaseSession,
>(
  input: L,
  options: {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
    readonly emptyPollMs?: number;
    readonly maxEmptyPollMs?: number;
  },
) {
  const layout = validateNeuroelectricsTcpLayout(input);
  if (typeof options.connect !== "function") throw new E("input");
  const read = (c: C) => c.read();
  const routes = {
    eeg: {
      read,
      select(r: NeuroelectricsTcpReading): NeuroelectricsTcpEeg {
        const { packet, ...native } = r;
        return {
          ...native,
          unit: "nV",
          sampleRateHz: packet.layout.sampleRateHz,
          firstSample: packet.firstSample,
          sampleCount: packet.sampleCount,
          channels: packet.channels,
        };
      },
    },
    ...(layout.markers
      ? { events: { read, select: neuroelectricsTcpEvents } }
      : {}),
  } as NeuroelectricsTcpRoutes<L, C>;
  const connect = options.connect;
  return pullDevice<
    Input,
    C,
    NeuroelectricsTcpReading,
    NeuroelectricsTcpRoutes<L, C>
  >({
    id: "neuroelectrics:nic-tcp",
    transport: "tcp",
    routes,
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (v: Input, signal: AbortSignal) => {
      const c = await connect(v, signal);
      if (
        !c ||
        !isOwnedNeuroelectricsTcpSession(c) ||
        c.closed ||
        claimed.has(c)
      )
        throw new E("ownership");
      claimed.add(c);
      return c;
    },
    validate(c) {
      const actual = validateNeuroelectricsTcpLayout(c.layout);
      if (JSON.stringify(actual) !== JSON.stringify(layout))
        throw new E("ownership");
    },
  });
}
