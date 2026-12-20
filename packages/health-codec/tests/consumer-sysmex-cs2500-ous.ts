import {
  parseSysmexCs2500Message,
  connectSysmexCs2500,
  sysmexCs2500Device,
  sysmexCs2500Results,
  sysmexCs2500PlateletResults,
  type SysmexCs2500Message,
  type SysmexCs2500Options,
} from "health-codec/clinical/sysmex-cs2500";
import type { AstmPort } from "health-codec/clinical/astm";
import { createHealthApi } from "health-codec/api";
const profile = "sysmex-cs2500-ous-3.02-e1394-97" as const;
declare const port: AstmPort & { readonly custom: () => number };
const options = {
  profile,
  source: {
    targetUserId: "operator",
    connectionId: "feed",
    deviceId: "configured-cs2500",
    transport: "serial",
  },
  mode: "passive-tap" as const,
  openPort: () => port,
};
const parsed = parseSysmexCs2500Message(new Uint8Array(), { profile });
const exactProfile: typeof profile = parsed.profile;
const results = sysmexCs2500Results(parsed);
const rawValue: string | undefined = results[0].native.value.raw;
for (const r of sysmexCs2500PlateletResults(parsed)) {
  const value: string | undefined = r.result.native.value.raw;
  if (r.kind === "evaluation" && r.parameter === "~APAL") {
    const scope: "sample-calculation" = r.reference.scope;
    const units: "" = r.reference.unit;
    void [scope, units];
  }
  if (r.kind === "maximum" && r.parameter === "ADP%") {
    const code: "671" = r.reference.code;
    void code;
  }
  if (r.kind === "curve-reference") {
    const path: string | undefined = r.path;
    void path;
  }
  void value;
}
const connection = await connectSysmexCs2500(options);
const native: number = connection.api.port().custom();
const batch = await connection.read();
const nativeProfile: typeof profile = batch.message.profile;
const lab = createHealthApi({ lab: sysmexCs2500Device(options) }).device("lab");
const commonNative: number = lab.api.connection().api.port().custom();
const reading = await lab.getEvents();
if (reading.status === "ok") {
  const p: typeof profile = reading.data.events.profile;
  sysmexCs2500PlateletResults(reading.data.events);
  void p;
}
const us: SysmexCs2500Message = parseSysmexCs2500Message(new Uint8Array());
// @ts-expect-error US data is not asserted to have the OUS platelet contract.
sysmexCs2500PlateletResults(us);
// @ts-expect-error An explicit nondefault generic still requires explicit profile selection.
parseSysmexCs2500Message<typeof profile>(new Uint8Array());
// @ts-expect-error OUS connection options require their profile value.
const missing: SysmexCs2500Options<AstmPort, typeof profile> = {
  source: options.source,
  mode: "passive-tap",
  openPort: () => port,
};
void [exactProfile, rawValue, native, nativeProfile, commonNative];
