import { createHealthApi } from "health-codec/api";
import {
  createTmsiSaga,
  tmsiSagaDevice,
  type TmsiSagaNativeOptions,
} from "health-codec-node/tmsi/saga";
declare const options: TmsiSagaNativeOptions;
async function hints() {
  const c = createTmsiSaga(options);
  const r = await c.ready;
  const serial: number = r.metadata.descriptor.status.DRSerialNr;
  const full = await c.getFullStatus();
  const temp: number = full.batteries[0].BatTemp;
  const raw = await c.read();
  if (raw) {
    const data: Float32Array = raw.samples;
    void data;
  }
  const b = createHealthApi({
    b: tmsiSagaDevice({ eeg: [0] }, options),
  }).device("b");
  const sensors = await b.api.connection().getSensors();
  const bytes: Uint8Array = sensors[0].SensorMetaData;
  // @ts-expect-error Native settings writes are not invented by acquisition.
  await c.setConfiguration({});
  // @ts-expect-error Exact status fields are visible in hints.
  full.status.Bogus;
  // @ts-expect-error Impedance cannot accept signal-only flags.
  createTmsiSaga({
    ...options,
    mode: "impedance",
    sampling: {
      disableAutoswitch: true,
      disableRepairLogging: true,
      disableAverageReference: true,
    },
  });
  // @ts-expect-error Common setup cannot replace host-pinned identity.
  await b.start({ deviceId: 8 });
  void [serial, temp, bytes];
}
void hints;
