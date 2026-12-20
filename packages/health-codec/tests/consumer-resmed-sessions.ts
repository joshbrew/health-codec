import { createHealthApi } from "../dist/api/index.js";
import {
  createResmedCard,
  type ResmedSessionOptions,
  type ResmedSessionReport,
  type ResmedSessionSegment,
} from "../dist/files/resmed.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "card",
  deviceId: "pap",
  transport: "file",
};
const card = createResmedCard(
  [{ path: "STR.edf", size: bytes.length, open: () => ({ input: bytes }) }],
  { source },
);
const options: ResmedSessionOptions = {
  strPath: "STR.edf",
  strStartDate: "2026-10-01",
  clock: "shared-device-local-civil",
};
const report: ResmedSessionReport = await card.sessions(options);
const type: "resmed-session-report" = report.kind;
const header: string = report.str.header.recording;
const slots: readonly number[] = report.maskSlots.map((s) => s.onMinute);
const flags: boolean = report.sessions[0].overlappingStrWindow;
const segment: ResmedSessionSegment | undefined = report.files[0]?.segments[0];
const count: Int16Array | undefined =
  report.str.records[0]?.data?.mask.fields.on?.[0].digital;
const native: Uint8Array | undefined =
  report.files[0]?.records[0]?.record?.signals[0].raw;
const d = createHealthApi({ pap: card.sessionsDevice(options) }).device("pap");
await d.start(undefined);
const profile = await d.getProfile();
if (profile.status === "ok") {
  const report: ResmedSessionReport = profile.data.profile;
  const same: ResmedSessionReport = profile.raw;
  const state:
    "associated" | "ambiguous" | "overlap-only" | "unmatched" | undefined =
    report.files[0]?.segments[0]?.status;
  void [same, state];
}
const metadata: ResmedSessionReport = d.api.connection().metadata();
// @ts-expect-error A session evidence profile is not measured sleep.
d.getSleep();
// @ts-expect-error Civil offsets are not inferred UNIX timestamps.
report.sessions[0].timestamp;
// @ts-expect-error One canonical native API.
d.specific;
// @ts-expect-error No UTC or implicit timezone option.
const invalidClock: ResmedSessionOptions = { ...options, clock: "UTC" };
void [
  type,
  header,
  slots,
  flags,
  segment,
  count,
  native,
  metadata,
  invalidClock,
];
await d.disconnect();
