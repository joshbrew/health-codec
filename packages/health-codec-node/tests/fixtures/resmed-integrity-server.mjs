import { gzipSync } from "node:zlib";
import {
  selectedCard,
  sessionStr,
  numericDetail,
  eventDetail,
  sessionOptions,
  brp,
  eve,
} from "../../../health-codec/tests/fixtures/resmed-sessions.mjs";
import { strFixture } from "../../../health-codec/tests/fixtures/resmed-str.mjs";
export function createDevices() {
  const entries = [
      ["STR.edf.gz", new Uint8Array(gzipSync(sessionStr()))],
      [brp + ".gz", new Uint8Array(gzipSync(numericDetail()))],
      [eve + ".gz", new Uint8Array(gzipSync(eventDetail()))],
    ],
    card = selectedCard(entries).card;
  const path = "DATALOG/20261001_120000_SA2.edf.gz",
    input = new Uint8Array(
      gzipSync(
        strFixture([
          { label: "Pulse.1s", records: [[-1, 72]], unit: "bpm" },
          { label: "SpO2.1s", records: [[-1, 98]], unit: "%" },
        ]),
      ),
    ),
    sa2 = selectedCard([[path, input]]).card;
  const corrupt = entries[0][1].slice();
  corrupt[corrupt.length - 8] ^= 1;
  const bad = selectedCard([["STR.edf.gz", corrupt]]).card;
  const tcvPath = "DATALOG/20261001_120000_TCV.edf.gz",
    tcv = selectedCard([
      [
        tcvPath,
        new Uint8Array(
          gzipSync(
            strFixture([
              {
                label: "TrigCycEvt.40ms",
                records: [[0, 1, 5, 32767, -1]],
                unit: "code",
              },
            ]),
          ),
        ),
      ],
    ]).card;
  return {
    tcv: {
      device: tcv.device(tcvPath, "TCV", [
        {
          role: "respiratoryEventCodes",
          label: "TrigCycEvt.40ms",
          signalIndex: 0,
        },
      ]),
      setup: undefined,
    },
    sessions: {
      device: card.sessionsDevice({ ...sessionOptions, strPath: "STR.edf.gz" }),
      setup: undefined,
    },
    sa2: {
      device: sa2.device(path, "SA2", [
        { role: "pulse", label: "Pulse.1s", signalIndex: 0 },
        { role: "oxygenSaturation", label: "SpO2.1s", signalIndex: 1 },
      ]),
      setup: undefined,
    },
    corrupt: { device: bad.strDevice("STR.edf.gz"), setup: undefined },
  };
}
