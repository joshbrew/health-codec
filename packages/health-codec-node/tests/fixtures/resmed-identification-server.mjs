import { readFileSync } from "node:fs";
import {
  createResmedCard,
  resmedIdentificationDevice,
  resmedEdfDevice,
} from "health-codec/files/resmed";
import {
  identificationSource as source,
  identificationJson,
  identificationTgt,
  identificationFile,
} from "../../../health-codec/tests/fixtures/resmed-identification.mjs";
export function createDevices() {
  const json = identificationFile(),
    tgt = identificationFile("Identification.tgt", identificationTgt),
    card = createResmedCard([json.file, tgt.file], { source }),
    b = new Uint8Array(
      readFileSync(
        new URL(
          "../../../health-codec/tests/fixtures/reference.edf",
          import.meta.url,
        ),
      ),
    );
  b.fill(32, 256, 272);
  b.set(new TextEncoder().encode("Flow"), 256);
  return {
    json: { device: card.identificationDevice(), setup: undefined },
    tgt: {
      device: card.identificationDevice("Identification.tgt"),
      setup: undefined,
    },
    numeric: {
      device: resmedEdfDevice(
        "BRP",
        [{ role: "flow", signalIndex: 0, label: "Flow" }],
        { source, open: () => ({ input: b }) },
      ),
      setup: undefined,
    },
    rejected: {
      device: resmedIdentificationDevice("json", {
        source,
        open: () => ({
          input: new TextEncoder().encode(identificationJson),
          close: () => ({ forced: true }),
        }),
      }),
      setup: undefined,
    },
  };
}
