import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { gameControllerFields } from "./gamecontroller-client.js";
import {
  connectGameControllerHaptics,
  discoverGameControllers,
} from "./gamecontroller-client.js";
import {
  AppleHapticsError as E,
  type CoreHapticsAtTime,
  type CoreHapticsPlayerRequest,
  type CoreHapticsPlayerOptions,
  type AppleHapticsCommandRequest,
  type AppleHapticsClose,
} from "./native-types.js";
import type { AhapDocument } from "./types.js";
import type {
  GameControllerHapticsBridge,
  GameControllerHapticsOptions,
  GameControllerHapticsConnection,
} from "./gamecontroller-types.js";
export function gameControllerHapticsDevice<
  B extends GameControllerHapticsBridge,
>(options: GameControllerHapticsOptions<B>) {
  let active: GameControllerHapticsConnection<B> | undefined,
    lastClose: AppleHapticsClose | undefined,
    starting = false;
  type C = HealthOperationContext<GameControllerHapticsConnection<B>>;
  return Object.freeze({
    id: "apple-gamecontroller-haptics",
    transport: "apple-gamecontroller",
    api: Object.freeze({
      discover: () => discoverGameControllers(options.bridge),
      connection() {
        if (!active || active.closed) throw new E("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(r: Record<string, never>, c: HealthOperationContext) {
      gameControllerFields(r, []);
      if (starting || (active && !active.closed)) throw new E("busy");
      starting = true;
      try {
        active = await connectGameControllerHaptics(options, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c: C) {
      lastClose = await c.session.close();
      if (active === c.session) active = undefined;
    },
    async getProfile(r: Record<string, never> | undefined, c: C) {
      gameControllerFields(r ?? {}, []);
      if (c.signal.aborted) throw new E("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      prepare: (r: { readonly ahap: AhapDocument | string }, c: C) =>
        c.session.prepare(r, c.signal),
      play: (r: CoreHapticsAtTime, c: C) => c.session.play(r, c.signal),
      stop: (r: CoreHapticsAtTime, c: C) => c.session.stop(r, c.signal),
      pause: (r: CoreHapticsAtTime, c: C) =>
        c.session.command("pause", r, c.signal),
      resume: (r: CoreHapticsAtTime, c: C) =>
        c.session.command("resume", r, c.signal),
      seek: (r: AppleHapticsCommandRequest<"seek">, c: C) =>
        c.session.command("seek", r, c.signal),
      configure: (r: CoreHapticsPlayerOptions, c: C) =>
        c.session.command("configure", r, c.signal),
      sendParameters: (r: AppleHapticsCommandRequest<"sendParameters">, c: C) =>
        c.session.command("sendParameters", r, c.signal),
      scheduleCurve: (r: AppleHapticsCommandRequest<"scheduleCurve">, c: C) =>
        c.session.command("scheduleCurve", r, c.signal),
      releasePlayer: (r: CoreHapticsPlayerRequest, c: C) =>
        c.session.command("releasePlayer", r, c.signal),
      snapshot: (r: Record<string, never> | undefined, c: C) =>
        c.session.command("snapshot", r ?? {}, c.signal),
    }),
  });
}
