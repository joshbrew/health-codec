import { healthAction, healthReady, healthReading } from "../../api/index.js";
import type {
  HealthOperationContext,
  HealthSetupResult,
} from "../../api/types.js";
import { connectAppleHaptics, appleHapticsFields } from "./native-client.js";
import {
  AppleHapticsError as E,
  type AppleHapticsOptions,
  type CoreHapticsBridge,
  type CoreHapticsCapabilitiesBase,
  type AppleHapticsConnection,
  type AppleHapticsClose,
  type CoreHapticsAtTime,
  type CoreHapticsPlayerRequest,
  type CoreHapticsPlayerOptions,
  type AppleHapticsCommandRequest,
} from "./native-types.js";
import type { AhapDocument } from "./types.js";
/** Independently selected Core Haptics native bridge. Setup allocates an engine without output. */
export function appleHapticsDevice<
  B extends CoreHapticsBridge<CoreHapticsCapabilitiesBase>,
>(options: AppleHapticsOptions<B>) {
  let active: AppleHapticsConnection<B> | undefined,
    lastClose: AppleHapticsClose | undefined,
    starting = false;
  const context = (c: HealthOperationContext<AppleHapticsConnection<B>>) =>
    c.session;
  return Object.freeze({
    id: "apple-haptics",
    transport: "apple-core-haptics",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new E("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(
      input: Record<string, never>,
      c: HealthOperationContext,
    ): Promise<HealthSetupResult<AppleHapticsConnection<B>>> {
      appleHapticsFields(input, []);
      if (starting || (active && !active.closed)) throw new E("busy");
      starting = true;
      try {
        active = await connectAppleHaptics(options, c.signal);
        return healthReady(active);
      } catch (e) {
        if (e instanceof E && e.code === "unavailable")
          return healthAction({
            kind: "bridge",
            description:
              "Install the optional HealthCodecAppleHaptics Swift package in the Apple host,attach its WebKit bridge to an allowed app origin,and provide createWebKitCoreHapticsBridge(window). No Apple backend is loaded by this core import.",
          });
        throw e;
      } finally {
        starting = false;
      }
    },
    async disconnect(c: HealthOperationContext<AppleHapticsConnection<B>>) {
      lastClose = await c.session.close();
      if (active === c.session) active = undefined;
    },
    async getProfile(
      request: Record<string, never> | undefined,
      c: HealthOperationContext<AppleHapticsConnection<B>>,
    ) {
      appleHapticsFields(request ?? {}, []);
      if (c.signal.aborted) throw new E("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      prepare: (
        r: { readonly ahap: AhapDocument | string },
        c: HealthOperationContext<AppleHapticsConnection<B>>,
      ) => context(c).prepare(r, c.signal),
      play: (
        r: CoreHapticsAtTime,
        c: HealthOperationContext<AppleHapticsConnection<B>>,
      ) => context(c).play(r, c.signal),
      stop: (
        r: CoreHapticsAtTime,
        c: HealthOperationContext<AppleHapticsConnection<B>>,
      ) => context(c).stop(r, c.signal),
      pause: (
        r: CoreHapticsAtTime,
        c: HealthOperationContext<AppleHapticsConnection<B>>,
      ) => context(c).command("pause", r, c.signal),
      resume: (
        r: CoreHapticsAtTime,
        c: HealthOperationContext<AppleHapticsConnection<B>>,
      ) => context(c).command("resume", r, c.signal),
      seek: (
        r: AppleHapticsCommandRequest<"seek">,
        c: HealthOperationContext<AppleHapticsConnection<B>>,
      ) => context(c).command("seek", r, c.signal),
      configure: (
        r: CoreHapticsPlayerOptions,
        c: HealthOperationContext<AppleHapticsConnection<B>>,
      ) => context(c).command("configure", r, c.signal),
      sendParameters: (
        r: AppleHapticsCommandRequest<"sendParameters">,
        c: HealthOperationContext<AppleHapticsConnection<B>>,
      ) => context(c).command("sendParameters", r, c.signal),
      scheduleCurve: (
        r: AppleHapticsCommandRequest<"scheduleCurve">,
        c: HealthOperationContext<AppleHapticsConnection<B>>,
      ) => context(c).command("scheduleCurve", r, c.signal),
      releasePlayer: (
        r: CoreHapticsPlayerRequest,
        c: HealthOperationContext<AppleHapticsConnection<B>>,
      ) => context(c).command("releasePlayer", r, c.signal),
      snapshot: (
        r: Record<string, never> | undefined,
        c: HealthOperationContext<AppleHapticsConnection<B>>,
      ) => context(c).command("snapshot", r ?? {}, c.signal),
    }),
  });
}
