import { healthReady, healthReading, healthAction } from "../../api/index.js";
import type {
  HealthOperationContext,
  HealthSetupResult,
} from "../../api/types.js";
import {
  connectWebXrHaptics,
  webXrOptions,
  webXrFields,
  discoverWebXrInputs,
} from "./client.js";
import {
  WebXrHapticsError as E,
  type WebXrHapticsKind,
  type WebXrHapticsOptions,
  type WebXrHapticSession,
  type WebXrHapticInput,
  type WebXrHapticsConnection,
  type WebXrPlayRequest,
  type WebXrHapticsClose,
} from "./types.js";
/** Borrow an explicit XR session/input source;inert registration,no session creation/ending and no output on setup. */
export function webXrHapticsDevice<
  const K extends WebXrHapticsKind,
  S extends WebXrHapticSession,
  I extends WebXrHapticInput,
>(kind: K, input: WebXrHapticsOptions<K, S, I>) {
  const options = webXrOptions(kind, input);
  let active: WebXrHapticsConnection<K, S, I> | undefined,
    lastClose: WebXrHapticsClose<K> | undefined;
  const connection = () => {
    if (!active || active.closed) throw new E("closed");
    return active;
  };
  return Object.freeze({
    id: "webxr-haptics",
    transport: "webxr",
    api: Object.freeze({
      connection,
      discover: () => discoverWebXrInputs(options.session),
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(
      input: Record<string, never>,
      context: HealthOperationContext,
    ): Promise<HealthSetupResult<WebXrHapticsConnection<K, S, I>>> {
      webXrFields(input, []);
      if (active && !active.closed) throw new E("busy");
      try {
        active = connectWebXrHaptics(kind, options, context.signal);
        return healthReady(active);
      } catch (e) {
        if (e instanceof E && ["unavailable", "unsupported"].includes(e.code))
          return healthAction({
            kind: "native-permission",
            description:
              "Create/authorize the XR session in your app,then explicitly select one active session.inputSources object and an exposed native actuator API. Session must be visible. This adapter borrows the session and never starts/ends it. Some browsers,including the pinned Chromium XR implementation,expose no actuator;no haptics fallback is assumed.",
          });
        throw e;
      }
    },
    async disconnect(
      context: HealthOperationContext<WebXrHapticsConnection<K, S, I>>,
    ) {
      lastClose = await context.session.close();
      if (active === context.session) active = undefined;
    },
    async getProfile(
      request: Record<string, never> | undefined,
      context: HealthOperationContext<WebXrHapticsConnection<K, S, I>>,
    ) {
      webXrFields(request ?? {}, []);
      if (context.signal.aborted) throw new E("aborted");
      return healthReading(
        context.session.profile(),
        context.session.api.inputSource,
      );
    },
    commands: Object.freeze({
      play: (
        request: WebXrPlayRequest<K>,
        context: HealthOperationContext<WebXrHapticsConnection<K, S, I>>,
      ) => context.session.play(request, context.signal),
      stop: (
        request: Record<string, never> | undefined,
        context: HealthOperationContext<WebXrHapticsConnection<K, S, I>>,
      ) => {
        webXrFields(request ?? {}, []);
        return context.session.stop(context.signal);
      },
    }),
  });
}
