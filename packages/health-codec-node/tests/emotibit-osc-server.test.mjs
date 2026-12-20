import test from "node:test";
import { verifyEmotiBitOsc } from "./emotibit-osc-proof.mjs";
test(
  "actual OSC UDP→module worker→authorized HTTP retains Float32,NaN,signed zero,UInt64 bundle tags,sidecar metadata and missing sensor clock",
  { timeout: 15000 },
  () =>
    verifyEmotiBitOsc(
      new URL("./emotibit-osc-server-fixture.mjs", import.meta.url),
    ),
);
