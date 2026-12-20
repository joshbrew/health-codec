import test from "node:test";
import assert from "node:assert/strict";
import {
  snapshotTmsiSagaStructure,
  createTmsiSagaConfiguration,
} from "../dist/local/tmsi-saga.js";
import { structure, metadata } from "./fixtures/tmsi-saga.mjs";
test("configuration helper preserves observed native fields while requiring all unreadable control choices", () => {
  const m = metadata(),
    pin = Uint8Array.of(255, 0, 1, 2),
    r = createTmsiSagaConfiguration(m.descriptor, {
      PinKey: pin,
      StoreAsDefault: 0,
      PerformFactoryReset: 0,
      WebIfCtrl: 0,
      SetBaseSampleRateHz: 4096,
    });
  assert.equal(r.configuration.DRSerialNumber, 7);
  assert.equal(r.configuration.NrOfChannels, 5);
  assert.equal(r.configuration.SetBaseSampleRateHz, 4096);
  assert.equal(r.channels[4].ChanDivider, -1);
  assert.equal(r.channels[1].AltChanName[0], 67);
  pin.fill(9);
  assert.equal(r.configuration.PinKey[0], 255);
  assert.throws(() =>
    createTmsiSagaConfiguration(m.descriptor, {
      PinKey: pin,
      StoreAsDefault: 0,
      WebIfCtrl: 0,
    }),
  );
});
test("native recording configuration snapshots retain complete nested civil clocks and original bytes", () => {
  const input = structure("TMSiDevRecCfg");
  input.StartTime.Year = 126;
  input.StartTime.Month = 0;
  input.IntervalDays = -1;
  input.PatientID[0] = 255;
  const r = snapshotTmsiSagaStructure(input, "TMSiDevRecCfg");
  input.StartTime.Year = 1;
  input.PatientID.fill(0);
  assert.equal(r.StartTime.Year, 126);
  assert.equal(r.StartTime.Month, 0);
  assert.equal(r.PatientID[0], 255);
  assert.equal(r.IntervalDays, -1);
});
test("stored metadata signed file ID and native float32 impedance retain exact source semantics", () => {
  const details = structure("TMSiDevRecDetails");
  details.RecFileID = -1;
  details.NoOfSamples = 2147483647;
  assert.equal(
    snapshotTmsiSagaStructure(details, "TMSiDevRecDetails").RecFileID,
    -1,
  );
  const row = structure("TMSiDevRecList");
  row.RecFileID = 65535;
  assert.equal(
    snapshotTmsiSagaStructure(row, "TMSiDevRecList").RecFileID,
    65535,
  );
  const impedance = structure("TMSiDevImpReport");
  impedance.Impedance = -0;
  assert.ok(
    Object.is(
      snapshotTmsiSagaStructure(impedance, "TMSiDevImpReport").Impedance,
      -0,
    ),
  );
});
test("nested metadata rejects missing fields accessors byte capacities and integer coercion", () => {
  const v = structure("TMSiDevRecCfg");
  delete v.StartTime.Year;
  assert.throws(() => snapshotTmsiSagaStructure(v, "TMSiDevRecCfg"));
  const clock = structure("TMSiDevRecCfg");
  let called = 0;
  Object.defineProperty(clock.StartTime, "Year", {
    enumerable: true,
    get() {
      called++;
      return 0;
    },
  });
  assert.throws(() => snapshotTmsiSagaStructure(clock, "TMSiDevRecCfg"));
  assert.equal(called, 0);
  const cfg = structure("TMSiDevSetConfig");
  cfg.PinKey = new Uint8Array(3);
  assert.throws(() => snapshotTmsiSagaStructure(cfg, "TMSiDevSetConfig"));
  const wrong = structure("TMSiDevRecDetails");
  wrong.NoOfSamples = 2147483648;
  assert.throws(() => snapshotTmsiSagaStructure(wrong, "TMSiDevRecDetails"));
});
