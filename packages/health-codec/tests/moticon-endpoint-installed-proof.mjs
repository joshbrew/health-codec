import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  openMoticonEndpoint,
  moticonEndpointDevice,
  MoticonEndpointError,
} from "health-codec/local/moticon-endpoint";
import { createHealthApi } from "health-codec/api";
let closed = false,
  reads = 0;
const port = {
  ready: Promise.resolve(),
  get closed() {
    return closed;
  },
  async read() {
    reads++;
    return { bytes: Uint8Array.of(0, 1, 42, 0, 0), receivedTimeMs: 123 };
  },
  async close() {
    closed = true;
    return { forced: false };
  },
};
const d = createHealthApi({
  endpoint: moticonEndpointDevice(
    { activity: true, profile: true },
    {
      connect: () =>
        openMoticonEndpoint({
          profile: "opengo-guide-3.4-u16be",
          source: {
            targetUserId: "owner",
            connectionId: "installed",
            deviceId: "app",
            transport: "host-bytes",
          },
          openPort: () => port,
        }),
    },
  ),
}).device("endpoint");
await d.start({});
try {
  await d.getProfile();
  assert.equal(reads, 0);
  const a = await d.getActivity(),
    b = await d.getActivity();
  assert.equal(a.raw.frame.payload[0], 42);
  assert.equal(a.raw.frame.payload.buffer, a.raw.frame.raw.buffer);
  assert.equal(b.raw.frame.length, 0);
  assert.equal(b.raw.receivedPacketIndex, 1);
  assert.equal(reads, 1);
} finally {
  await d.disconnect();
}
assert.equal(closed, true);
assert.equal(d.api.lastCloseResult.nativeAcquisitionStopped, false);
await assert.rejects(
  openMoticonEndpoint({ profile: "auto" }),
  (e) => e instanceof MoticonEndpointError && e.code === "input",
);
const audit = JSON.parse(
  await readFile(
    new URL(
      "../../evidence/audits/moticon-endpoint-step1-audit.json",
      import.meta.resolve("health-codec/local/moticon-endpoint"),
    ),
    "utf8",
  ),
);
assert.equal(audit.completedSteps, 1);
console.log(
  JSON.stringify({
    opaqueEnvelopes: true,
    allMessagesRetained: true,
    commonNativeHandles: true,
    sharedPayload: true,
    acknowledgedBytePortClose: true,
    noAcquisitionStopClaim: true,
    optionalBackendsInstalled: 0,
    physicalHardware: false,
  }),
);
