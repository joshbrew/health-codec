import { telemedRfDevice } from "../../health-codec/dist/files/telemed.js";
import { telemedRfProofBytes } from "../../health-codec/tests/telemed-rf-proof.mjs";
export function createDevices() {
  return {
    rf: {
      setup: {},
      device: telemedRfDevice({
        rowTimestampUnit: "native-ticks",
        open: () => ({ input: telemedRfProofBytes() }),
      }),
    },
  };
}
