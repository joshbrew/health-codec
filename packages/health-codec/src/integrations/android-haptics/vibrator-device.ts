import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext as Context } from "../../api/types.js";
import { connectAndroidVibrator } from "./vibrator-client.js";
import { vibratorFields } from "./vibrator-request.js";
import type {
  AndroidVibratorFrequencyRequest,
  AndroidVibratorPresetId,
} from "./envelope-types.js";
import {
  AndroidVibratorError as E,
  type AndroidVibratorBridge,
  type AndroidVibratorOptions,
  type AndroidVibratorConnection as Connection,
  type AndroidVibratorClose,
  type AndroidVibratorPlay,
  type AndroidVibratorEffectId,
  type AndroidVibratorPrimitiveId,
} from "./vibrator-types.js";
/** Register only this actuator. Commands preserve native receipts/support results under the common device workflow. */
export function androidVibratorDevice<B extends AndroidVibratorBridge>(
  options: AndroidVibratorOptions<B>,
) {
  let active: Connection<B> | undefined,
    lastClose: AndroidVibratorClose | undefined,
    starting = false;
  const empty = (r: unknown) => vibratorFields(r ?? {}, []);
  return Object.freeze({
    id: "android-vibrator",
    transport: "android-vibrator",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new E("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(r: Record<string, never>, c: Context) {
      empty(r);
      if (starting || (active && !active.closed)) throw new E("busy");
      starting = true;
      try {
        active = await connectAndroidVibrator(options, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c: Context<Connection<B>>) {
      lastClose = await c.session.close();
      if (active === c.session) active = undefined;
    },
    async getProfile(
      r: Record<string, never> | undefined,
      c: Context<Connection<B>>,
    ) {
      empty(r);
      if (c.signal.aborted) throw new E("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      frequencyProfile: (
        r: AndroidVibratorFrequencyRequest | undefined,
        c: Context<Connection<B>>,
      ) => c.session.getFrequencyProfile(r, c.signal),
      presetSupport: (
        r: { readonly ids: readonly AndroidVibratorPresetId[] },
        c: Context<Connection<B>>,
      ) => {
        vibratorFields(r, ["ids"]);
        return c.session.getPresetSupport(r.ids, c.signal);
      },
      play: (r: AndroidVibratorPlay, c: Context<Connection<B>>) =>
        c.session.play(r, c.signal),
      stop: (
        r: Record<string, never> | undefined,
        c: Context<Connection<B>>,
      ) => {
        empty(r);
        return c.session.stop(c.signal);
      },
      snapshot: (
        r: Record<string, never> | undefined,
        c: Context<Connection<B>>,
      ) => {
        empty(r);
        return c.session.snapshot(c.signal);
      },
      effectSupport: (
        r: { readonly ids: readonly AndroidVibratorEffectId[] },
        c: Context<Connection<B>>,
      ) => {
        vibratorFields(r, ["ids"]);
        return c.session.getEffectSupport(r.ids, c.signal);
      },
      primitiveSupport: (
        r: { readonly ids: readonly AndroidVibratorPrimitiveId[] },
        c: Context<Connection<B>>,
      ) => {
        vibratorFields(r, ["ids"]);
        return c.session.getPrimitiveSupport(r.ids, c.signal);
      },
      primitiveDurations: (
        r: { readonly ids: readonly AndroidVibratorPrimitiveId[] },
        c: Context<Connection<B>>,
      ) => {
        vibratorFields(r, ["ids"]);
        return c.session.getPrimitiveDurations(r.ids, c.signal);
      },
    }),
  });
}
