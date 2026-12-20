import { clariusRawDevice } from "health-codec/files/clarius";
import { clariusRawFixture } from "../../health-codec/tests/clarius-fixture.mjs";
/** Host-selected synthetic recording;remote setup cannot replace it or open a native probe. */
export function createDevices() {
  return {
    scan: {
      setup: {},
      device: clariusRawDevice({
        kind: "iq",
        open: () => ({ input: new Blob([clariusRawFixture({ width: 4 })]) }),
      }),
    },
  };
}
