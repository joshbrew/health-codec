import { healthReady, healthReading, healthAction } from "../../api/index.js";
import type {
  HealthOperationContext,
  HealthSetupResult,
} from "../../api/types.js";
import {
  connectWebVibration,
  vibrationOptions,
  vibrationFields,
} from "./client.js";
import {
  WebVibrationError as E,
  type WebVibrationNavigator,
  type WebVibrationOptions,
  type WebVibrationConnection,
  type WebVibrationClose,
  type WebVibrationRequest,
} from "./types.js";
/** Inert browser vibration registration. Canonical profile/play/stop/disconnect;native .api remains available. */
export function webVibrationDevice<N extends WebVibrationNavigator = Navigator>(
  input: WebVibrationOptions<N>,
) {
  const options = vibrationOptions(input);
  let active: WebVibrationConnection<N> | undefined,
    lastClose: WebVibrationClose | undefined;
  const connection = () => {
    if (!active || active.closed) throw new E("closed");
    return active;
  };
  return Object.freeze({
    id: "web-vibration",
    transport: "web-vibration",
    api: Object.freeze({
      connection,
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(
      input: Record<string, never>,
      context: HealthOperationContext,
    ): Promise<HealthSetupResult<WebVibrationConnection<N>>> {
      vibrationFields(input, []);
      if (active && !active.closed) throw new E("busy");
      try {
        active = connectWebVibration(options, context.signal);
        return healthReady(active);
      } catch (e) {
        if (e instanceof E && ["unavailable", "unsupported"].includes(e.code))
          return healthAction({
            kind: "native-permission",
            description:
              "Use a visible browser Window that exposes navigator.vibrate,then interact with the page to satisfy its activation rules. Browser/device and user settings can disable vibration;presence or a true receipt does not prove hardware output. Setup does not vibrate,request activation or install a backend.",
          });
        throw e;
      }
    },
    async disconnect(
      context: HealthOperationContext<WebVibrationConnection<N>>,
    ) {
      lastClose = await context.session.close();
      if (active === context.session) active = undefined;
    },
    async getProfile(
      request: Record<string, never> | undefined,
      context: HealthOperationContext<WebVibrationConnection<N>>,
    ) {
      vibrationFields(request ?? {}, []);
      if (context.signal.aborted) throw new E("aborted");
      return healthReading(
        context.session.profile(),
        context.session.api.navigator,
      );
    },
    commands: Object.freeze({
      play: (
        request: WebVibrationRequest,
        context: HealthOperationContext<WebVibrationConnection<N>>,
      ) => context.session.play(request, context.signal),
      stop: (
        request: Record<string, never> | undefined,
        context: HealthOperationContext<WebVibrationConnection<N>>,
      ) => {
        vibrationFields(request ?? {}, []);
        return context.session.stop(context.signal);
      },
    }),
  });
}
