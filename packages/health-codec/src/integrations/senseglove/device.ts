import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { connectSenseGlove } from "./client.js";
import type { SenseGloveConnection } from "./client.js";
import { SenseGloveError, fields, integer } from "./input.js";
import type {
  SenseGloveHost,
  SenseGloveModel,
  SenseGloveOptions,
  SenseGloveSelection,
  SenseGloveOutput,
  SenseGloveClose,
} from "./types.js";
/** Inert common definition. Native transport and SDK startup remain app-owned and independently selected. */
export function senseGloveDevice<
  H extends SenseGloveHost,
  M extends SenseGloveModel,
>(options: SenseGloveOptions<H, M>) {
  let active: SenseGloveConnection<H, M> | undefined,
    starting = false,
    lastClose: SenseGloveClose | undefined;
  type Context = HealthOperationContext<SenseGloveConnection<H, M>>;
  return Object.freeze({
    id: "senseglove",
    transport: "sgcore-native",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new SenseGloveError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(
      r: Omit<SenseGloveSelection<M>, "model">,
      c: HealthOperationContext,
    ) {
      if (starting || (active && !active.closed))
        throw new SenseGloveError("busy");
      starting = true;
      try {
        active = await connectSenseGlove(options, r, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c: Context) {
      lastClose = await c.session.close();
      if (active === c.session) active = undefined;
    },
    async getProfile(r: Record<string, never> | undefined, c: Context) {
      fields(r ?? {}, []);
      if (c.signal.aborted) throw new SenseGloveError("aborted");
      return healthReading(c.session.api.opened.profile, c.session.api.opened);
    },
    async getDevices(r: Record<string, never> | undefined, c: Context) {
      fields(r ?? {}, []);
      const v = await c.session.devices(c.signal);
      return healthReading(v, v);
    },
    /** Hand activity here means native hand kinematics/sensors, not an inferred activity label. */
    async getActivity(r: Record<string, never> | undefined, c: Context) {
      fields(r ?? {}, []);
      const f = await c.session.read(c.signal);
      return healthReading(f, f);
    },
    streams: Object.freeze({
      /** Explicit latest-value cadence; no prefetch or timer while a frame is yielded. */
      async *activity(r: { readonly intervalMs: number }, c: Context) {
        const request = fields(r, ["intervalMs"]),
          interval = integer(request.intervalMs, 1, 60000);
        for (;;) {
          if (c.signal.aborted) throw new SenseGloveError("aborted");
          const f = await c.session.read(c.signal);
          yield healthReading(f, f);
          await new Promise<void>((resolve, reject) => {
            const abort = () => {
              clearTimeout(timer);
              c.signal.removeEventListener("abort", abort);
              reject(new SenseGloveError("aborted"));
            };
            const timer = setTimeout(() => {
              c.signal.removeEventListener("abort", abort);
              resolve();
            }, interval);
            c.signal.addEventListener("abort", abort, { once: true });
            if (c.signal.aborted) abort();
          });
        }
      },
    }),
    commands: Object.freeze({
      output: (r: SenseGloveOutput<M>, c: Context) =>
        c.session.output(r, c.signal),
      stop: (r: Record<string, never> | undefined, c: Context) => {
        fields(r ?? {}, []);
        return c.session.stop(c.signal);
      },
      calibration: (
        r: { readonly action: "reset" | "end" | "load-profile" },
        c: Context,
      ) => {
        const v = fields(r, ["action"]);
        return c.session.calibration(v.action as typeof r.action, c.signal);
      },
      sensorMode: (
        r: { readonly mode: M extends "nova2" ? "raw" | "normalized" : never },
        c: Context,
      ) => {
        const v = fields(r, ["mode"]);
        return c.session.sensorMode(v.mode as typeof r.mode, c.signal);
      },
    }),
  });
}
