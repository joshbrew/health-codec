import { createHealthApi } from "../src/api/index.js";
import {
  nirsitDevice,
  nirsitLiteChannel,
  encodeNirsitByteMarker,
} from "../src/local/obelab.js";
import type { NirsLslConnection } from "../src/local/nirs.js";
declare const native: NirsLslConnection & {
  clockCorrection(): Promise<{ offsetSeconds: number }>;
};
const d = createHealthApi({
  head: nirsitDevice(
    {
      uid: "exact-observed",
      model: "nirsit-lite-adult",
      channels: [
        {
          key: "native:hbo",
          quantity: "oxyHemoglobin",
          unit: "mM",
          physicalChannel: 1,
        },
      ],
    },
    { connect: (_input: { libraryPath: string }, _signal) => native },
  ),
}).device("head");
await d.start({ libraryPath: "host-owned" });
const r = await d.getNirs();
if (r.status === "ok") {
  const quantity: "oxyHemoglobin" = r.data.nirs.channels[0].nirs.quantity;
  const unit: "mM" = r.data.nirs.channels[0].nirs.unit;
  const model: "nirsit-lite-adult" = r.data.nirs.nirs.config.model;
  void [quantity, unit, model];
}
const ref = nirsitLiteChannel("nirsit-lite-kids", 16);
const channel: 16 = ref.channel;
const model: "nirsit-lite-kids" = ref.model;
void [channel, model];
await d.api.connection().clockCorrection();
const marker: Uint8Array = encodeNirsitByteMarker(9);
void marker;
// @ts-expect-error Byte-mode input is numeric,not string mode.
encodeNirsitByteMarker("9");
// @ts-expect-error No invented live radio controls.
d.api.connection().calibrateSensor();
// @ts-expect-error No compatibility alias.
d.specific;
