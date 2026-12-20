import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title:
    "MVN independent datagram parser and common device in a browser worker",
  resources: {
    "/reference.json": fileURLToPath(
      new URL("../tests/fixtures/xsens-reference.json", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { decodeMvnDatagram, mvnDevice, mvnWireProfile } =
        await import("/core/local/xsens.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      { vectors } = await (await fetch("/reference.json")).json();
    const bytes = (v) => Uint8Array.from(atob(v.bytes), (c) => c.charCodeAt(0));
    for (const v of vectors) {
      const p = decodeMvnDatagram(bytes(v), { profile: mvnWireProfile });
      if (JSON.stringify(p.data) !== JSON.stringify(v.data))
        throw Error("Independent browser vector mismatch:" + v.type);
    }
    let index = 0,
      closed = false;
    const port = {
      ready: Promise.resolve(),
      get closed() {
        return closed;
      },
      async read() {
        const v = vectors[index++ % vectors.length];
        return { bytes: bytes(v), receivedTimeMs: 1700000000000 };
      },
      async close() {
        closed = true;
        return { forced: false };
      },
    };
    const board = createHealthApi({
      board: mvnDevice({
        profile: mvnWireProfile,
        characterId: 7,
        source: {
          targetUserId: "owner",
          connectionId: "browser",
          deviceId: "mvn",
          transport: "host-datagrams",
        },
        openDatagrams: () => port,
      }),
    }).device("board");
    await board.start({});
    try {
      const activity = await board.getActivity(),
        acceleration = await board.getAccelerometer(),
        gyroscope = await board.getGyroscope(),
        magnetometer = await board.getMagnetometer(),
        profile = await board.getProfile(),
        events = await board.getEvents();
      if (
        activity.status !== "ok" ||
        activity.data.activity.kind !== "euler" ||
        acceleration.status !== "ok" ||
        gyroscope.status !== "ok" ||
        magnetometer.status !== "ok" ||
        profile.status !== "ok" ||
        events.status !== "ok"
      )
        throw Error("Common getter failed");
      if (
        magnetometer.data.magnetometer.readings[0].frame !== "sensor-local" ||
        magnetometer.data.magnetometer.readings[0].unit !== "native-unspecified"
      )
        throw Error("Frame/unit changed");
      if (
        events.data.events.data.events[0].code.value !== "12:34:56.789" ||
        events.data.events.done !== false ||
        events.raw.packet.header.timeCodeMs !== 123456
      )
        throw Error("Canonical events/clocks changed");
    } finally {
      await board.disconnect();
    }
    if (!closed) throw Error("Unclosed selected feed");
    return {
      actualModuleWorker: true,
      independentVectors: vectors.length,
      commonTypedGetters: true,
      canonicalEvents: true,
      sourceClocks: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  },
  validate(r) {
    assert.equal(r.independentVectors, 38);
    assert.equal(r.commonTypedGetters, true);
  },
});
