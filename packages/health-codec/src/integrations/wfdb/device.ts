import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { WfdbError } from "./types.js";
import type { WfdbRecording, WfdbRead } from "./types.js";
import { limit } from "./header.js";
/** Native waveform blocks are events,not inferred ECG/PPG/EEG measurements. Reads explicitly choose ranges; streams advance finitely under consumer demand. */
export function wfdbDevice<
  Input,
  C extends WfdbRecording = WfdbRecording,
>(options: {
  readonly open: (input: Input, signal: AbortSignal) => Promise<C>;
  readonly batchFrames?: number;
}) {
  if (typeof options?.open !== "function") throw new WfdbError("input");
  const batch = limit(options.batchFrames, 1024, 1048576);
  let active: C | undefined,
    opening = false;
  const connection = (ctx: HealthOperationContext<C>) => {
    if (ctx.signal.aborted) throw new WfdbError("aborted");
    if (!ctx.session || ctx.session !== active || ctx.session.closed)
      throw new WfdbError("closed");
    return ctx.session;
  };
  const read = async (request: WfdbRead, ctx: HealthOperationContext<C>) => {
    const c = connection(ctx),
      abort = () => void c.close().catch(() => {});
    ctx.signal.addEventListener("abort", abort, { once: true });
    try {
      const out = await c.readSignals(request);
      connection(ctx);
      return healthReading(out);
    } finally {
      ctx.signal.removeEventListener("abort", abort);
    }
  };
  return Object.freeze({
    id: "wfdb",
    transport: "file" as const,
    api: Object.freeze({ connection: () => active }),
    async setup(input: Input, ctx: HealthOperationContext) {
      if (opening || (active && !active.closed)) throw new WfdbError("busy");
      opening = true;
      try {
        if (ctx.signal.aborted) throw new WfdbError("aborted");
        const c = await options.open(input, ctx.signal);
        if (ctx.signal.aborted) {
          await c.close();
          throw new WfdbError("aborted");
        }
        active = c;
        return healthReady(c);
      } finally {
        opening = false;
      }
    },
    async disconnect(ctx: HealthOperationContext<C>) {
      await ctx.session?.close();
    },
    getEvents: read,
    streams: Object.freeze({
      async *events(
        request:
          | { readonly startFrame?: bigint; readonly frames?: bigint }
          | undefined,
        ctx: HealthOperationContext<C>,
      ) {
        const c = connection(ctx);
        let start = request?.startFrame ?? 0n,
          left = request?.frames ?? c.manifest.frames - start;
        if (
          typeof start !== "bigint" ||
          typeof left !== "bigint" ||
          start < 0n ||
          left < 0n ||
          start + left > c.manifest.frames
        )
          throw new WfdbError("bounds");
        const headers = [
            c.manifest.header,
            ...c.manifest.segments.flatMap((v) => (v.header ? [v.header] : [])),
          ],
          cost = Math.max(
            1,
            ...headers.map((h) =>
              h.signals.reduce((n, s) => n + s.samplesPerFrame * 16 + 4, 0),
            ),
          ),
          size = Math.min(batch, Math.floor(c.manifest.maxReadBytes / cost));
        if (size < 1) throw new WfdbError("bounds");
        while (left > 0n) {
          const n = Number(left < BigInt(size) ? left : BigInt(size));
          yield await read({ startFrame: start, frameCount: n }, ctx);
          start += BigInt(n);
          left -= BigInt(n);
        }
      },
    }),
  });
}
