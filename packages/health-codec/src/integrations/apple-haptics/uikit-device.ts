import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { connectUIKitFeedback, uikitFeedbackFields } from "./uikit-client.js";
import {
  UIKitFeedbackError as E,
  type UIKitFeedbackBridge,
  type UIKitFeedbackOptions,
  type UIKitFeedbackConnection,
  type UIKitFeedbackClose,
  type UIKitFeedbackCue,
  type UIKitFeedbackGenerator,
} from "./uikit-types.js";
/** Optional native UIKit cues. Source-specific methods stay on the concrete .api bridge. */
export function uikitFeedbackDevice<B extends UIKitFeedbackBridge>(
  options: UIKitFeedbackOptions<B>,
) {
  let active: UIKitFeedbackConnection<B> | undefined,
    lastClose: UIKitFeedbackClose | undefined,
    starting = false;
  return Object.freeze({
    id: "apple-uikit-feedback",
    transport: "apple-uikit",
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
      uikitFeedbackFields(r, []);
      if (starting || (active && !active.closed)) throw new E("busy");
      starting = true;
      try {
        active = await connectUIKitFeedback(options, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c: HealthOperationContext<UIKitFeedbackConnection<B>>) {
      lastClose = await c.session.close();
      if (active === c.session) active = undefined;
    },
    async getProfile(
      r: Record<string, never> | undefined,
      c: HealthOperationContext<UIKitFeedbackConnection<B>>,
    ) {
      uikitFeedbackFields(r ?? {}, []);
      if (c.signal.aborted) throw new E("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      play: (
        r: UIKitFeedbackCue,
        c: HealthOperationContext<UIKitFeedbackConnection<B>>,
      ) => c.session.play(r, c.signal),
      prepare: (
        r: UIKitFeedbackGenerator,
        c: HealthOperationContext<UIKitFeedbackConnection<B>>,
      ) => c.session.prepare(r, c.signal),
      release: (
        r: UIKitFeedbackGenerator,
        c: HealthOperationContext<UIKitFeedbackConnection<B>>,
      ) => c.session.release(r, c.signal),
      snapshot: (
        r: Record<string, never> | undefined,
        c: HealthOperationContext<UIKitFeedbackConnection<B>>,
      ) => {
        uikitFeedbackFields(r ?? {}, []);
        return c.session.snapshot(c.signal);
      },
    }),
  });
}
