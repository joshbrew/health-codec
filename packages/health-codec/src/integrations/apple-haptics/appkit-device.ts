import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import {
  connectAppKitFeedback,
  appKitFeedbackFields,
} from "./appkit-client.js";
import {
  AppKitFeedbackError as E,
  type AppKitFeedbackBridge,
  type AppKitFeedbackOptions,
  type AppKitFeedbackConnection,
  type AppKitFeedbackClose,
  type AppKitFeedbackCue,
} from "./appkit-types.js";
export function appKitFeedbackDevice<B extends AppKitFeedbackBridge>(
  options: AppKitFeedbackOptions<B>,
) {
  let active: AppKitFeedbackConnection<B> | undefined,
    lastClose: AppKitFeedbackClose | undefined,
    starting = false;
  return Object.freeze({
    id: "apple-appkit-feedback",
    transport: "apple-appkit",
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
      appKitFeedbackFields(r, []);
      if (starting || (active && !active.closed)) throw new E("busy");
      starting = true;
      try {
        active = await connectAppKitFeedback(options, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c: HealthOperationContext<AppKitFeedbackConnection<B>>) {
      lastClose = await c.session.close();
      if (active === c.session) active = undefined;
    },
    async getProfile(
      r: Record<string, never> | undefined,
      c: HealthOperationContext<AppKitFeedbackConnection<B>>,
    ) {
      appKitFeedbackFields(r ?? {}, []);
      if (c.signal.aborted) throw new E("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      play: (
        r: AppKitFeedbackCue,
        c: HealthOperationContext<AppKitFeedbackConnection<B>>,
      ) => c.session.play(r, c.signal),
      snapshot: (
        r: Record<string, never> | undefined,
        c: HealthOperationContext<AppKitFeedbackConnection<B>>,
      ) => {
        appKitFeedbackFields(r ?? {}, []);
        return c.session.snapshot(c.signal);
      },
    }),
  });
}
