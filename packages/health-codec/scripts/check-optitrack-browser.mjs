import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "NatNet4.2 native data and common handles in an actual browser worker",
  resources: {
    "/reference.json": fileURLToPath(
      new URL("../tests/fixtures/optitrack-reference.json", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { decodeNatNetDatagram, natNetDevice } =
        await import("/core/local/optitrack.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      ref = await (await fetch("/reference.json")).json(),
      bytes = (v) => Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
    for (const v of ref.vectors) {
      const p = decodeNatNetDatagram(bytes(v.bytes), { profile: "natnet-4.2" });
      if (p.data.kind !== v.kind) throw Error("Independent vector kind");
    }
    const frame = ref.vectors.find((v) => v.name === "full-frame").bytes,
      models = ref.vectors.find((v) => v.name === "all-models").bytes;
    let closed = false,
      index = 0;
    const port = {
      ready: Promise.resolve(),
      get closed() {
        return closed;
      },
      async read() {
        return {
          bytes: bytes(index++ % 2 ? models : frame),
          receivedTimeMs: 1700000000000,
        };
      },
      async close() {
        closed = true;
        return { forced: false };
      },
    };
    const d = createHealthApi({
      d: natNetDevice({
        profile: "natnet-4.2",
        source: {
          targetUserId: "owner",
          connectionId: "browser",
          deviceId: "motive",
          transport: "host-datagrams",
        },
        openDatagrams: () => port,
        channels: { emg: [{ kind: "device", id: 3, channel: 0 }] },
        metrics: ["activity", "events", "profile", "emg"],
      }),
    }).device("d");
    await d.start({});
    try {
      const a = await d.getActivity(),
        e = await d.getEmg(),
        p = await d.getProfile(),
        event = await d.getEvents();
      if (
        a.status !== "ok" ||
        a.data.activity.cameraMidExposureTicks !== 0xffffffffffffffffn ||
        e.status !== "ok" ||
        e.data.emg.channels[0].samples[2] !== 3.5 ||
        p.status !== "ok" ||
        p.data.profile[1].body.orientationOffset[3] !== 0.75 ||
        event.status !== "ok" ||
        event.data.events.data.events[0].clock.unit !== "frame"
      )
        throw Error("Typed browser-native fields");
    } finally {
      await d.disconnect();
    }
    if (!closed) throw Error("Feed not closed");
    return {
      actualModuleWorker: true,
      independentVectors: ref.vectors.length,
      typedMotionAnalogModels: true,
      exactClockTicks: true,
      canonicalEvents: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  },
  validate(r) {
    assert.equal(r.independentVectors, 18);
    assert.equal(r.typedMotionAnalogModels, true);
  },
});
