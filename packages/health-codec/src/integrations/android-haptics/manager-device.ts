import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext as Context } from "../../api/types.js";
import { connectAndroidVibratorManager } from "./manager-client.js";
import { vibratorFields as fields } from "./vibrator-request.js";
import type {
  AndroidVibratorFrequencyRequest,
  AndroidVibratorPresetId,
} from "./envelope-types.js";
import {
  AndroidVibratorError as E,
  type AndroidVibratorClose,
  type AndroidVibratorEffectId,
  type AndroidVibratorPrimitiveId,
} from "./vibrator-types.js";
import type {
  AndroidVibratorManagerBridge,
  AndroidVibratorManagerOptions,
  AndroidVibratorManagerConnection as Connection,
  AndroidVibratorManagerPlay,
  AndroidVibratorTarget,
} from "./manager-types.js";
/** Common setup/profile/commands/disconnect workflow; only this manager backend is selected. */
export function androidVibratorManagerDevice<
  B extends AndroidVibratorManagerBridge,
>(options: AndroidVibratorManagerOptions<B>) {
  let active: Connection<B> | undefined,
    lastClose: AndroidVibratorClose | undefined,
    starting = false;
  const empty = (r: unknown) => fields(r ?? {}, []);
  return Object.freeze({
    id: "android-vibrator-manager",
    transport: "android-vibrator-manager",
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
        active = await connectAndroidVibratorManager(options, c.signal);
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
        r: AndroidVibratorFrequencyRequest & {
          readonly vibratorId: AndroidVibratorTarget;
        },
        c: Context<Connection<B>>,
      ) => {
        const own = fields(r, [
          "vibratorId",
          "frequenciesHz",
          "minimumOutputAccelerationsGs",
        ]);
        const { vibratorId, ...query } = own;
        return c.session.getFrequencyProfile(
          vibratorId as AndroidVibratorTarget,
          query,
          c.signal,
        );
      },
      presetSupport: (
        r: {
          readonly vibratorId: AndroidVibratorTarget;
          readonly ids: readonly AndroidVibratorPresetId[];
        },
        c: Context<Connection<B>>,
      ) => {
        fields(r, ["vibratorId", "ids"]);
        return c.session.getPresetSupport(r.vibratorId, r.ids, c.signal);
      },
      play: (r: AndroidVibratorManagerPlay, c: Context<Connection<B>>) =>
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
      targetProfile: (
        r: { readonly vibratorId: AndroidVibratorTarget },
        c: Context<Connection<B>>,
      ) => {
        fields(r, ["vibratorId"]);
        return c.session.getVibratorProfile(r.vibratorId, c.signal);
      },
      effectSupport: (
        r: {
          readonly vibratorId: AndroidVibratorTarget;
          readonly ids: readonly AndroidVibratorEffectId[];
        },
        c: Context<Connection<B>>,
      ) => {
        fields(r, ["vibratorId", "ids"]);
        return c.session.getEffectSupport(r.vibratorId, r.ids, c.signal);
      },
      primitiveSupport: (
        r: {
          readonly vibratorId: AndroidVibratorTarget;
          readonly ids: readonly AndroidVibratorPrimitiveId[];
        },
        c: Context<Connection<B>>,
      ) => {
        fields(r, ["vibratorId", "ids"]);
        return c.session.getPrimitiveSupport(r.vibratorId, r.ids, c.signal);
      },
      primitiveDurations: (
        r: {
          readonly vibratorId: AndroidVibratorTarget;
          readonly ids: readonly AndroidVibratorPrimitiveId[];
        },
        c: Context<Connection<B>>,
      ) => {
        fields(r, ["vibratorId", "ids"]);
        return c.session.getPrimitiveDurations(r.vibratorId, r.ids, c.signal);
      },
    }),
  });
}
