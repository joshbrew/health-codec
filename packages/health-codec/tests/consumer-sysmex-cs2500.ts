import {
  connectSysmexCs2500,
  sysmexCs2500Device,
  parseSysmexCs2500Message,
  sysmexCs2500Results,
  sysmexCs2500Calibrations,
  sysmexCs2500ReagentLots,
  type SysmexCs2500Message,
} from "health-codec/clinical/sysmex-cs2500";
import { createHealthApi } from "health-codec/api";
import type { AstmPort } from "health-codec/clinical/astm";
declare const native: AstmPort & { readonly custom: () => number };
const opts = {
  source: {
    targetUserId: "operator",
    connectionId: "feed",
    deviceId: "selected-cs2500",
    transport: "serial",
  },
  mode: "passive-tap" as const,
  openPort: () => native,
};
const connection = await connectSysmexCs2500(opts);
const exact: number = connection.api.port().custom();
const lab = createHealthApi({ lab: sysmexCs2500Device(opts) }).device("lab");
const exactCommon: number = lab.api.connection().api.port().custom();
const scratch: number = lab.api.connection().stats().application.capacityBytes;
void scratch;
const report = await lab.getEvents();
if (report.status === "ok") {
  const profile: "sysmex-cs2500-us-3.01-e1394-97" = report.data.events.profile;
  const wire: Uint8Array = report.raw.rawMessage.raw;
  void [profile, wire];
}
const forced: boolean | undefined = lab.api.lastCloseResult?.forced;
void lab.start({ signal: new AbortController().signal });
// @ts-expect-error Startup request cannot replace the pinned endpoint.
void lab.start({ endpoint: "retarget" });
void [exact, exactCommon, forced];
// @ts-expect-error No inferred glucose acquisition or unsolicited analyzer controls.
lab.api.connection().getGlucose();
// @ts-expect-error Passive taps cannot acknowledge frames.
sysmexCs2500Device({ ...opts, acceptFrame: () => true });
import type { AstmField } from "health-codec/clinical/astm";
const m: SysmexCs2500Message = parseSysmexCs2500Message(new Uint8Array(), {
  maxRecords: 4096,
});
for (const r of m.records) {
  if (r.kind === "result") {
    const value: AstmField = r.native.value;
    const t: string | undefined = r.native.completedTime.raw;
    void [value, t];
    // @ts-expect-error No fabricated native waveform or ISO timestamp.
    r.native.waveform;
  }
  if (r.kind === "query") {
    const text: string | undefined = r.native.inquiryType.raw;
    void text;
  }
  if (r.kind === "calibration-comment" || r.kind === "reagent-lot-comment") {
    const f: AstmField = r.native.text;
    void f;
  }
}
const results = sysmexCs2500Results(m);
const t: string | undefined = results[0].test.replication;
const c: string | undefined = sysmexCs2500Calibrations(m)[0].calibrationId;
const l: string | undefined = sysmexCs2500ReagentLots(m)[0].reagents[0].lot;
void [t, c, l];
// @ts-expect-error No numeric coercion of native result text.
const numeric: number = results[0].native.value.raw;
// @ts-expect-error A message parser has no native connection/device methods.
m.api;
