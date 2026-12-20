import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { connectBhaptics } from "./client.js";
import type { BhapticsConnection } from "./client.js";
import { BhapticsError, fields } from "./input.js";
import type {
  BhapticsSdk,
  BhapticsOptions,
  BhapticsLogin,
  BhapticsPlay,
  BhapticsClose,
} from "./types.js";
/** Inert definition. Start with app credentials; the caller supplies only its chosen SDK backend. */
export function bhapticsDevice<
  S extends BhapticsSdk,
  T extends BhapticsOptions<S>["targets"],
>(options: BhapticsOptions<S, T>) {
  let active: BhapticsConnection<S, T> | undefined,
    starting = false,
    lastClose: BhapticsClose | undefined;
  type Context = HealthOperationContext<BhapticsConnection<S, T>>;
  return Object.freeze({
    id: "bhaptics",
    transport: "bhaptics-player",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new BhapticsError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(request: BhapticsLogin, c: HealthOperationContext) {
      if (starting || (active && !active.closed))
        throw new BhapticsError("busy");
      starting = true;
      try {
        active = await connectBhaptics(options, request, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c: Context) {
      lastClose = await c.session.close();
      if (active === c.session) active = undefined;
    },
    async getProfile(request: Record<string, never> | undefined, c: Context) {
      fields(request ?? {}, []);
      if (c.signal.aborted) throw new BhapticsError("aborted");
      return healthReading(
        {
          protocol: "bhaptics-player",
          initialized: c.session.api.initialized,
          targets: c.session.api.targets,
          eventKeys: c.session.api.eventKeys,
        },
        { initialized: c.session.api.initialized },
      );
    },
    async getDevices(request: Record<string, never> | undefined, c: Context) {
      fields(request ?? {}, []);
      const result = await c.session.devices(c.signal);
      return healthReading(result.data, result.rawText);
    },
    commands: Object.freeze({
      play: (r: BhapticsPlay<Extract<keyof T, string>>, c: Context) =>
        c.session.play(r, c.signal),
      stop: (r: { readonly requestId?: number } | undefined, c: Context) =>
        c.session.stop(r ?? {}, c.signal),
      status: (r: Record<string, never> | undefined, c: Context) => {
        fields(r ?? {}, []);
        return c.session.status(c.signal);
      },
      mappings: (r: Record<string, never> | undefined, c: Context) => {
        fields(r ?? {}, []);
        return c.session.mappings(c.signal);
      },
    }),
  });
}
