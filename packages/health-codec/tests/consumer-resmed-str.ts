import { createHealthApi } from "../dist/api/index.js";
import {
  resmedStrDevice,
  connectResmedStr,
  resmedStrProfiles,
  createResmedCard,
  type ResmedStrFields,
  type ResmedStrRecord,
} from "../dist/files/resmed.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "card",
  deviceId: "selected-pap",
  transport: "file",
};
const d = createHealthApi({
  pap: resmedStrDevice({ source, open: () => ({ input: bytes }) }),
}).device("pap");
await d.start(undefined);
const p = await d.getProfile();
if (p.status === "ok" && p.data.profile) {
  const native: ResmedStrRecord = p.data.profile;
  const mode: readonly number[] | undefined = native.settings.mode?.map(
    (c) => c.digital[0],
  );
  const label: "Mode" | undefined = native.settings.mode?.[0].signal.label;
  const counts: Int16Array | undefined = native.settings.mode?.[0].digital;
  const leak: ResmedStrFields<"respiration"> = native.summary.respiration;
  const raw: Uint8Array | undefined = p.raw.raw.record?.signals[0].raw;
  void [mode, label, counts, leak, raw];
  // @ts-expect-error No model/firmware-dependent numeric mode enumeration is guessed.
  const guessed: "CPAP" = native.settings.mode?.[0].physical?.[0];
  // @ts-expect-error Summary data has no waveform matrix.
  native.summary.respiration.channels;
}
const r = await d.getRespiration();
if (r.status === "ok") {
  const s: Float64Array | undefined =
    r.data.respiration.fields.tidalVolume95?.[0].physical;
  // @ts-expect-error Settings do not masquerade as respiratory summaries.
  r.data.respiration.fields.mode;
  void s;
}
const pressure = await d.getPressure();
if (pressure.status === "ok") {
  const label: "Mask Pres 95" | "MaskPress.95" | undefined =
    pressure.data.pressure.fields.maskPressure95?.[0].signal.label;
  void label;
}
const c = connectResmedStr(
  undefined,
  { source, open: () => ({ input: bytes }) },
  new AbortController().signal,
);
await c.ready;
const schema: readonly number[] | undefined =
  c.schema().groups.settings.maximumPressureSupport;
const fields: readonly ["Max PS"] =
  resmedStrProfiles.settings.maximumPressureSupport;
const card = createResmedCard(
  [{ path: "STR.edf", size: bytes.length, open: () => ({ input: bytes }) }],
  { source },
);
const cardDefinition = card.strDevice("STR.edf", { physical: false });
// @ts-expect-error No invented treatment writes.
d.api.connection().setPressure(10);
// @ts-expect-error No sleep-stage/clinical measurement claim.
d.getSleep();
// @ts-expect-error One canonical native API.
d.specific;
void [schema, fields, cardDefinition];
await c.close();
await d.disconnect();
