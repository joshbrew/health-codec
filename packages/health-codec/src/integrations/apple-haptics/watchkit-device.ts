import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import {
  connectWatchKitFeedback,
  watchKitFeedbackFields,
} from "./watchkit-client.js";
import {
  WatchKitFeedbackError as E,
  type WatchKitFeedbackBridge,
  type WatchKitFeedbackOptions,
  type WatchKitFeedbackConnection,
  type WatchKitFeedbackClose,
  type WatchKitFeedbackCue,
} from "./watchkit-types.js";
/** Native watch cues;no fabricated stop/completion or sensor getters. */
export function watchKitFeedbackDevice<B extends WatchKitFeedbackBridge>(
  options: WatchKitFeedbackOptions<B>,
) {
  let active: WatchKitFeedbackConnection<B> | undefined,
    lastClose: WatchKitFeedbackClose | undefined,
    starting = false;
  return Object.freeze({
    id: "apple-watchkit-feedback",
    transport: "apple-watchkit",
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
      watchKitFeedbackFields(r, []);
      if (starting || (active && !active.closed)) throw new E("busy");
      starting = true;
      try {
        active = await connectWatchKitFeedback(options, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c: HealthOperationContext<WatchKitFeedbackConnection<B>>) {
      lastClose = await c.session.close();
      if (active === c.session) active = undefined;
    },
    async getProfile(
      r: Record<string, never> | undefined,
      c: HealthOperationContext<WatchKitFeedbackConnection<B>>,
    ) {
      watchKitFeedbackFields(r ?? {}, []);
      if (c.signal.aborted) throw new E("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      play: (
        r: WatchKitFeedbackCue,
        c: HealthOperationContext<WatchKitFeedbackConnection<B>>,
      ) => c.session.play(r, c.signal),
      snapshot: (
        r: Record<string, never> | undefined,
        c: HealthOperationContext<WatchKitFeedbackConnection<B>>,
      ) => {
        watchKitFeedbackFields(r ?? {}, []);
        return c.session.snapshot(c.signal);
      },
    }),
  });
}
