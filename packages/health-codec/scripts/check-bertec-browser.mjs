import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Bertec exact native buffers and force handles in a browser worker",
  resources: {
    "/reference.json": fileURLToPath(
      new URL("../tests/fixtures/bertec-reference.json", import.meta.url),
    ),
  },
  proof: async function proof() {
    const {
        decodeBertecDeviceInfo,
        decodeBertecFrames,
        bertecSourceDevice,
        bertecProfile,
      } = await import("/core/local/bertec.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      ref = await (await fetch("/reference.json")).json(),
      bytes = (v) => Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
    const metadata = {
        profile: bertecProfile,
        libraryVersion: 0x257,
        devices: ref.infos.map((v, index) =>
          decodeBertecDeviceInfo(bytes(v), { profile: bertecProfile, index }),
        ),
        control: {
          size: 24,
          syncPinMode: 0,
          auxPinMode: 0,
          internalClockSource: 0,
          internalClockFrequency: 0,
          deviceFilterBitmask: 0,
        },
        settings: {
          averaging: 0,
          lowpassFiltering: 0,
          autozeroEnabled: 0,
          computedChannelsFlags: 0,
          maxBufferedFrames: 1024,
        },
        memorySnapshot: "host-owned",
      },
      source = {
        targetUserId: "owner",
        connectionId: "browser-force",
        deviceId: "plates",
        transport: "host-byte-feed",
      };
    let closed = false;
    const connection = {
      get closed() {
        return closed;
      },
      metadata: () => metadata,
      read: async () => ({
        source,
        receivedTimeMs: Date.now(),
        sequence: 0,
        packet: decodeBertecFrames(bytes(ref.batch), metadata),
      }),
      close: async () => {
        closed = true;
        return {
          forced: false,
          streamStopped: true,
          acquisitionStopped: true,
          handleClosed: true,
        };
      },
    };
    const d = createHealthApi({
      d: bertecSourceDevice(
        {
          force: [{ serial: "FIX-A", channel: 2, unit: "N" }],
          torque: [{ serial: "FIX-B", channel: 3, unit: "N*m" }],
          events: true,
        },
        {
          source,
          serialNumbers: ["FIX-A", "FIX-B"],
          connect: () => connection,
        },
      ),
    }).device("d");
    await d.start({});
    try {
      const f = await d.getForce(),
        t = await d.getTorque(),
        e = await d.getEvents();
      if (
        f.status !== "ok" ||
        f.data.force.channels[0].timestamps[0] !== 0xffffffffffffffffn ||
        f.raw.packet.devices[1].channels.length !== 32 ||
        t.status !== "ok" ||
        t.data.torque.channels[0].values[0] !== 203 ||
        e.status !== "ok" ||
        e.data.events.data.events.length !== 6
      )
        throw Error("typed values");
      if (
        new DataView(f.raw.packet.raw.buffer).getUint32(16, true) !== 0x7fc01234
      )
        throw Error("IEEE bits");
      return {
        actualModuleWorker: true,
        independentDeviceInfoVectors: 2,
        independentFrameVectors: 3,
        exactUInt64: true,
        exactFloatWords: true,
        typedForceTorque: true,
        optionalBackends: 0,
        physicalHardware: false,
      };
    } finally {
      await d.disconnect();
    }
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.exactUInt64, true);
    assert.equal(r.typedForceTorque, true);
  },
});
