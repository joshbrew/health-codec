import {
  parseSysmexCnMessage,
  sysmexCnResults,
  sysmexCnComments,
  type SysmexCnMessage,
  type SysmexCnParseOptions,
} from "../src/clinical/sysmex-cn.js";
const bytes = new Uint8Array();
const m = parseSysmexCnMessage(bytes, { model: "CN-6500" });
const exact: SysmexCnMessage<"CN-6500"> = m;
const model: "CN-6500" = sysmexCnResults(exact)[0].model;
for (const r of exact.records) {
  if (r.kind === "patient") r.native.patientId.raw;
  if (r.kind === "qc-comment") r.native.text.repetitions;
  if (r.kind === "result") r.native.completedTime.raw;
}
for (const c of sysmexCnComments(m)) {
  if (c.kind === "quality-control") {
    const time: string | undefined = c.analyzedTime;
    void time;
    c.controlLot;
  }
  if (c.kind === "reagent-lots") {
    const lots: readonly string[] = c.lots;
    void lots;
  }
  if (c.kind === "calibration") c.calibratorLot;
}
// @ts-expect-error A selected model is required;no automatic firmware/model detection.
parseSysmexCnMessage(bytes);
// @ts-expect-error CS is not a CN model.
parseSysmexCnMessage(bytes, { model: "CS-2500" });
// @ts-expect-error A literal selected model cannot become another model.
const other: SysmexCnMessage<"CN-3000"> = m;
// @ts-expect-error Type parameter does not permit omitting required model.
const bad: SysmexCnParseOptions<"CN-6500"> = {};
void [model, other, bad];
