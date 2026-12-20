import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import {
  connectAndroidViewFeedback,
  androidViewFeedbackFields,
} from "./view-client.js";
import {
  AndroidViewFeedbackError as E,
  type AndroidViewFeedbackBridge,
  type AndroidViewFeedbackOptions,
  type AndroidViewFeedbackConnection,
  type AndroidViewFeedbackClose,
  type AndroidViewFeedbackCue,
} from "./view-types.js";
export function androidViewFeedbackDevice<B extends AndroidViewFeedbackBridge>(
  options: AndroidViewFeedbackOptions<B>,
) {
  let active: AndroidViewFeedbackConnection<B> | undefined,
    lastClose: AndroidViewFeedbackClose | undefined,
    starting = false;
  return Object.freeze({
    id: "android-view-feedback",
    transport: "android-view-feedback",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new E("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(r: Record<string, never>, c: HealthOperationContext) {
      androidViewFeedbackFields(r, []);
      if (starting || (active && !active.closed)) throw new E("busy");
      starting = true;
      try {
        active = await connectAndroidViewFeedback(options, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(
      c: HealthOperationContext<AndroidViewFeedbackConnection<B>>,
    ) {
      lastClose = await c.session.close();
      if (active === c.session) active = undefined;
    },
    async getProfile(
      r: Record<string, never> | undefined,
      c: HealthOperationContext<AndroidViewFeedbackConnection<B>>,
    ) {
      androidViewFeedbackFields(r ?? {}, []);
      if (c.signal.aborted) throw new E("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      play: (
        r: AndroidViewFeedbackCue,
        c: HealthOperationContext<AndroidViewFeedbackConnection<B>>,
      ) => c.session.play(r, c.signal),
      snapshot: (
        r: Record<string, never> | undefined,
        c: HealthOperationContext<AndroidViewFeedbackConnection<B>>,
      ) => {
        androidViewFeedbackFields(r ?? {}, []);
        return c.session.snapshot(c.signal);
      },
    }),
  });
}
