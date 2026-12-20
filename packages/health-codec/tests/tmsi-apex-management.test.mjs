import test from "node:test";
import assert from "node:assert/strict";
import {
  snapshotTmsiApexStructure,
  validateTmsiApexRecordingDescriptor,
} from "../dist/local/tmsi-apex.js";
import { structure } from "./fixtures/tmsi-apex.mjs";
const descriptor = () => ({
  header: {
    ...structure("TMSiFileMetadataHeader"),
    BaseFS: 1024,
    NrOfChannels: 3,
    NrOfCyclingStates: 1,
    NrOfImpReportChannels: 2,
    Interface: 6,
  },
  details: {
    ...structure("TMSiDevCardFileDetails"),
    RecFileID: 65535,
    NumberOfSamples: 4294967295,
  },
  channels: [51, 52, 99].map((ChanIdx, i) => ({
    ...structure("TMSiChannelMetadata"),
    ChanIdx,
    ChanDivider: i === 0 ? -1 : 0,
    Unitconva: 1.25,
    Unitconvb: -0,
  })),
  cyclingStates: [{ ...structure("TMSiCyclingStateMetadata"), CyclingIdx: 77 }],
  impedanceMetadata: {
    ...structure("TMSiDevImpReportMetadata"),
    NrOfImpReportChannels: 2,
  },
  impedanceReports: [
    {
      ...structure("TMSiDevImpReport"),
      ChanIdx: 52,
      ImpedanceRe: -32768,
      ImpedanceIm: 32767,
    },
    {
      ...structure("TMSiDevImpReport"),
      ChanIdx: 65535,
      ImpedanceRe: -2,
      ImpedanceIm: 3,
    },
  ],
});
test("native file descriptors own original stored row order and do not drop disabled or foreign impedance IDs", () => {
  const input = descriptor(),
    r = validateTmsiApexRecordingDescriptor(input);
  input.channels[0].UnitName.fill(99);
  assert.deepEqual(
    r.channels.map((c) => c.ChanIdx),
    [51, 52, 99],
  );
  assert.equal(r.channels[0].ChanDivider, -1);
  assert.equal(r.channels[0].UnitName[0], 0);
  assert.ok(Object.is(r.channels[0].Unitconvb, -0));
  assert.equal(r.details.NumberOfSamples, 4294967295);
  assert.equal(r.impedanceReports[1].ChanIdx, 65535);
  assert.equal(r.impedanceReports[0].ImpedanceRe, -32768);
});
test("header returned-array counts impedance count widths and duplicate row IDs fail before use", () => {
  for (const field of [
    "NrOfChannels",
    "NrOfCyclingStates",
    "NrOfImpReportChannels",
  ]) {
    const d = descriptor();
    d.header[field]++;
    assert.throws(() => validateTmsiApexRecordingDescriptor(d));
  }
  const imp = descriptor();
  imp.impedanceMetadata.NrOfImpReportChannels = 0;
  assert.throws(() => validateTmsiApexRecordingDescriptor(imp));
  const ids = descriptor();
  ids.channels[1].ChanIdx = 51;
  assert.throws(() => validateTmsiApexRecordingDescriptor(ids));
  const counter = descriptor();
  counter.details.NumberOfSamples = 4294967296;
  assert.throws(() => validateTmsiApexRecordingDescriptor(counter));
});
test("nested card clock schedules exact fixed strings and accessor rejection preserve input boundaries", () => {
  const cfg = structure("TMSiDevCardRecCfg");
  cfg.StartTime.Year = 126;
  cfg.StartTime.Month = 0;
  cfg.UserString1[0] = 255;
  const r = snapshotTmsiApexStructure(cfg, "TMSiDevCardRecCfg");
  cfg.UserString1.fill(0);
  assert.equal(r.StartTime.Year, 126);
  assert.equal(r.UserString1[0], 255);
  let invoked = 0;
  Object.defineProperty(cfg.StartTime, "Year", {
    enumerable: true,
    get() {
      invoked++;
      return 0;
    },
  });
  assert.throws(() => snapshotTmsiApexStructure(cfg, "TMSiDevCardRecCfg"));
  assert.equal(invoked, 0);
  const name = structure("TMSiDevAltChName");
  name.AltChanName = new Uint8Array(9);
  assert.throws(() => snapshotTmsiApexStructure(name, "TMSiDevAltChName"));
});
test("original uint32 request counters and driver-global event IDs remain concrete native fields", () => {
  const request = {
    ...structure("TMSiDevSetCardFileReq"),
    StartStop: 1,
    RecFileID: 65535,
    StartCounter: 4294967294,
    NumberOfSamples: 4,
  };
  assert.equal(
    snapshotTmsiApexStructure(request, "TMSiDevSetCardFileReq").StartCounter,
    4294967294,
  );
  assert.throws(() =>
    snapshotTmsiApexStructure(
      { ...request, StartCounter: 4294967296 },
      "TMSiDevSetCardFileReq",
    ),
  );
  const event = {
    ...structure("TMSiEvent"),
    EventID: 1,
    Code: 1,
    TMSiDeviceID: 99,
    TMSiDongleID: 77,
  };
  assert.deepEqual(snapshotTmsiApexStructure(event, "TMSiEvent"), event);
});
