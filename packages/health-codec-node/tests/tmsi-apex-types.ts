import { createHealthApi } from "health-codec/api";
import {
  createTmsiApex,
  tmsiApexDevice,
  type TmsiApexNativeOptions,
} from "health-codec-node/tmsi/apex";
declare const options: TmsiApexNativeOptions;
async function hints() {
  const c = createTmsiApex(options),
    b = createHealthApi({ b: tmsiApexDevice({ eeg: [8] }, options) }).device(
      "b",
    );
  const power: number = (await b.api.connection().getPowerStatus())
    .BatAverageCurrent;
  const ids: Uint16Array | undefined = (await c.getImpedance())?.records
    .channelIndices;
  const r = await c.read();
  if (r?.mode === "signal") {
    const f: Float32Array = r.samples;
    void f;
  } else if (r) {
    const raw: Uint8Array = r.packedRecords;
    void raw;
  }
  // @ts-expect-error Exact power output has no invented field.
  (await c.getPowerStatus()).Bogus;
  // @ts-expect-error Control writes are a separate remaining increment.
  await c.setConfiguration({});
  // @ts-expect-error Only EEG was selected.
  await b.getEmg();
  // @ts-expect-error Impedance never accepts signal flags.
  createTmsiApex({
    ...options,
    mode: "impedance",
    sampling: { disableLiveImpedance: true, disableAverageReference: true },
  });
  // @ts-expect-error Bluetooth must include pinned dongle identity.
  createTmsiApex({
    ...options,
    interface: 6,
    dongleId: 19,
    expectedDongleSerial: undefined,
  });
  void [power, ids];
}
void hints;
