import { healthReady } from "../../api/index.js";
import {
  healthGetters,
  type HealthMetric,
  type HealthOperationContext,
  type HealthPayload,
} from "../../api/types.js";
import {
  readNeuroelectricsEasy,
  validateNeuroelectricsLayout,
  neuroelectricsEeg,
  neuroelectricsMotion,
  neuroelectricsEvents,
} from "./easy.js";
import { readNeuroelectricsInfo } from "./info.js";
import {
  NeuroelectricsError,
  type NeuroelectricsInput,
  type NeuroelectricsLayout,
  type NeuroelectricsReadOptions,
  type NeuroelectricsBatch,
  type NeuroelectricsEeg,
  type NeuroelectricsMotion,
  type NeuroelectricsEvents,
} from "./types.js";

export interface NeuroelectricsSession {
  readonly closed: boolean;
}
type Metrics<L> = {
  readonly eeg: NeuroelectricsEeg;
  readonly events: NeuroelectricsEvents;
} & (L extends { readonly accelerometer: { readonly unit: string } }
  ? { readonly accelerometer: NeuroelectricsMotion }
  : {});
export type NeuroelectricsDevice<Input, L extends NeuroelectricsLayout> = {
  readonly id: "neuroelectrics-easy";
  readonly transport: "file";
  setup(
    input: Input,
    context: HealthOperationContext,
  ): Promise<{
    readonly status: "ready";
    readonly session: NeuroelectricsSession;
  }>;
  disconnect(
    context: HealthOperationContext<NeuroelectricsSession>,
  ): Promise<void>;
  readonly api: {
    readonly layout: NeuroelectricsLayout;
    readonly readEasy: typeof readNeuroelectricsEasy;
    readonly readInfo: typeof readNeuroelectricsInfo;
    readonly eeg: typeof neuroelectricsEeg;
    readonly motion: typeof neuroelectricsMotion;
    readonly events: typeof neuroelectricsEvents;
  };
  readonly streams: {
    readonly [K in keyof Metrics<L>]: (
      request: undefined,
      context: HealthOperationContext<NeuroelectricsSession>,
    ) => AsyncGenerator<HealthPayload<Metrics<L>[K], NeuroelectricsBatch>>;
  };
} & {
  readonly [
    K in keyof Metrics<L> as K extends HealthMetric
      ? (typeof healthGetters)[K]
      : never
  ]: (
    request: undefined,
    context: HealthOperationContext<NeuroelectricsSession>,
  ) => Promise<HealthPayload<Metrics<L>[K], NeuroelectricsBatch>>;
};

/** Finite, replayable common EEG/events/[motion] handle. Each getter reopens the source and returns its FIRST bounded batch; streams replay to EOF.
 * One operation at a time; no polling, hidden cursor, prefetch or background jobs. A source opened by the host must honor the supplied AbortSignal.
 * Use all .api projections on one returned raw batch when signals and markers must cover exactly the same interval. */
export function neuroelectricsDevice<
  Input,
  const L extends NeuroelectricsLayout,
>(
  layout: L,
  options: {
    readonly open: (
      input: Input,
      signal: AbortSignal,
    ) => NeuroelectricsInput | Promise<NeuroelectricsInput>;
    readonly read?: Omit<NeuroelectricsReadOptions, "signal">;
  },
): NeuroelectricsDevice<Input, L> {
  const config = validateNeuroelectricsLayout(layout),
    open = options?.open,
    readOptions = { ...options?.read };
  if (typeof open !== "function") throw new NeuroelectricsError("input");
  let active:
    | {
        session: NeuroelectricsSession;
        input: Input;
        life: AbortController;
        busy: boolean;
      }
    | undefined;
  const selects: Record<string, (b: NeuroelectricsBatch) => unknown> = {
    eeg: neuroelectricsEeg,
    events: neuroelectricsEvents,
  };
  if (config.accelerometer) selects.accelerometer = neuroelectricsMotion;
  const streams: Record<string, unknown> = {},
    getters: Record<string, unknown> = {};
  for (const [metric, select] of Object.entries(selects)) {
    const stream = async function* (
      _request: undefined,
      context: HealthOperationContext<NeuroelectricsSession>,
    ) {
      const state = active;
      if (!state || state.session !== context.session || state.session.closed)
        throw new NeuroelectricsError("closed");
      if (context.signal.aborted) throw new NeuroelectricsError("aborted");
      if (state.busy) throw new NeuroelectricsError("busy");
      state.busy = true;
      const life = new AbortController(),
        abort = () => life.abort();
      context.signal.addEventListener("abort", abort, { once: true });
      state.life.signal.addEventListener("abort", abort, { once: true });
      let closeInput: (() => Promise<void>) | undefined;
      try {
        let source = await open(state.input, life.signal);
        // Own the source iterator immediately, including a stream returned after cancellation
        // or rejected by parser configuration before its first read. Never return it twice.
        if (
          source &&
          typeof source === "object" &&
          Symbol.asyncIterator in source
        ) {
          const iterator = source[Symbol.asyncIterator]();
          let finished = false;
          const close = async () => {
            if (!finished) {
              finished = true;
              await iterator.return?.();
            }
          };
          closeInput = close;
          source = {
            [Symbol.asyncIterator]: () => ({
              async next() {
                const out = await iterator.next();
                if (out.done) finished = true;
                return out;
              },
              async return() {
                await close();
                return { done: true as const, value: undefined };
              },
            }),
          };
        }
        if (life.signal.aborted) throw new NeuroelectricsError("aborted");
        for await (const batch of readNeuroelectricsEasy(source, config, {
          ...readOptions,
          signal: life.signal,
        })) {
          if (life.signal.aborted) throw new NeuroelectricsError("aborted");
          yield { data: select(batch), raw: batch };
        }
        if (life.signal.aborted) throw new NeuroelectricsError("aborted");
      } finally {
        life.abort();
        try {
          await closeInput?.();
        } finally {
          state.busy = false;
          context.signal.removeEventListener("abort", abort);
          state.life.signal.removeEventListener("abort", abort);
        }
      }
    };
    streams[metric] = stream;
    getters[healthGetters[metric as HealthMetric]] = async (
      request: undefined,
      context: HealthOperationContext<NeuroelectricsSession>,
    ) => {
      const iterator = stream(request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new NeuroelectricsError("empty");
        return first.value;
      } finally {
        await iterator.return(undefined);
      }
    };
  }
  return Object.freeze({
    id: "neuroelectrics-easy" as const,
    transport: "file" as const,
    ...getters,
    streams: Object.freeze(streams),
    api: Object.freeze({
      layout: config,
      readEasy: readNeuroelectricsEasy,
      readInfo: readNeuroelectricsInfo,
      eeg: neuroelectricsEeg,
      motion: neuroelectricsMotion,
      events: neuroelectricsEvents,
    }),
    async setup(input: Input, context: HealthOperationContext) {
      if (active && (!active.session.closed || active.busy))
        throw new NeuroelectricsError("busy");
      if (context.signal.aborted) throw new NeuroelectricsError("aborted");
      const life = new AbortController(),
        session = Object.freeze({
          get closed() {
            return life.signal.aborted;
          },
        });
      active = { input, life, session, busy: false };
      return healthReady(session);
    },
    async disconnect(context: HealthOperationContext<NeuroelectricsSession>) {
      if (active?.session === context.session) active.life.abort();
    },
  }) as NeuroelectricsDevice<Input, L>;
}
