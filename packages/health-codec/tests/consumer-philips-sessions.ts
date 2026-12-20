import { createHealthApi } from "../dist/api/index.js";
import {
  createPhilipsCard,
  type PhilipsSessionReport,
  type PhilipsSessionAnchorIssue,
} from "../dist/files/philips-pap.js";
declare const input: Uint8Array;
const card = createPhilipsCard(
  [{ path: "P0/00000099.001", size: input.length, open: () => ({ input }) }],
  {
    source: {
      transport: "file",
      targetUserId: "owner",
      connectionId: "card",
      deviceId: "pap",
    },
  },
);
const opts = {
  anchorPaths: ["P0/00000099.001"],
  clock: "shared-device-reported-seconds",
} as const;
const d = createHealthApi({ pap: card.sessionsDevice(opts) }).device("pap");
await d.start(undefined);
const r = await d.getProfile();
if (r.status === "ok") {
  const report: PhilipsSessionReport = r.data.profile;
  const complete: true = report.complete,
    epoch: null = report.clock.epoch;
  for (const a of report.anchors) {
    const issues: readonly PhilipsSessionAnchorIssue[] = a.issues;
    const time: number | null = a.endRawSeconds;
    void [issues, time];
  }
  for (const a of report.associations) {
    const duration: null = a.verifiedDurationSeconds;
    const ids: readonly string[] = a.nativeAnchorIds;
    void [duration, ids];
  }
  void [complete, epoch];
}
const native: PhilipsSessionReport = d.api.connection().metadata();
const direct: PhilipsSessionReport = await card.sessions(opts);
// @ts-expect-error A finite session evidence report does not acquire physiological getter aliases.
d.getSleep();
// @ts-expect-error Canonical native access is .api.
d.specific;
// @ts-expect-error A clock assertion is required;no implied UTC/session clock repair.
card.sessionsDevice({ anchorPaths: ["P0/00000099.001"] });
// @ts-expect-error HTTP setup cannot select a path or assign an owner.
d.start({ path: "arbitrary" });
void [native, direct];
await d.disconnect();
