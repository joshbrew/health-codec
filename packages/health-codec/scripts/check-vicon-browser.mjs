import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Vicon OSC native parser and common getters in a real browser worker",
  resources: {
    "/reference.json": fileURLToPath(
      new URL("../tests/fixtures/vicon-reference.json", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { decodeViconOscDatagram, viconOscDevice } =
        await import("/core/local/vicon.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      reference = await (await fetch("/reference.json")).json();
    const bytes = (v) => Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
    for (const v of reference.vectors) {
      const p = decodeViconOscDatagram(bytes(v.bytes), {
        profile: "tracker-4.3-osc",
      });
      if (
        String(p.frame.frameNumber) !== String(v.frame.frameNumber) ||
        p.records.length !== v.records.length + 1
      )
        throw Error("Independent vector mismatch");
    }
    let closed = false;
    const port = {
      ready: Promise.resolve(),
      get closed() {
        return closed;
      },
      async read() {
        return { bytes: bytes(reference.mixed), receivedTimeMs: 1700000000000 };
      },
      async close() {
        closed = true;
        return { forced: false };
      },
    };
    const d = createHealthApi({
      d: viconOscDevice({
        profile: "tracker-4.3-osc",
        source: {
          targetUserId: "owner",
          connectionId: "browser",
          deviceId: "tracker",
          transport: "host-datagrams",
        },
        openDatagrams: () => port,
        channels: {
          emg: [{ device: "EMG", output: "Analog", component: "Ch1" }],
          pressure: [
            { device: "PressurePad", output: "Pressure", component: "P1" },
          ],
        },
      }),
    }).device("d");
    await d.start({});
    try {
      const a = await d.getActivity(),
        e = await d.getEmg(),
        p = await d.getPressure(),
        event = await d.getEvents();
      if (
        a.status !== "ok" ||
        a.data.activity.records[0].kind !== "segment" ||
        e.status !== "ok" ||
        e.data.emg.channels[0].samples[2] !== 3.5 ||
        p.status !== "ok" ||
        p.data.pressure.channels[0].samples.length !== 2 ||
        event.status !== "ok" ||
        event.data.events.data.events[0].clock.value !== 9223372036854775807n ||
        event.data.events.done !== false
      )
        throw Error("Typed getter/clock projection");
      if (a.raw.packet.messages[0].bundleTimeTags[0] !== 0x123456789abcdef0n)
        throw Error("Native time tag changed");
    } finally {
      await d.disconnect();
    }
    if (!closed) throw Error("Unclosed feed");
    return {
      actualModuleWorker: true,
      independentVectors: reference.vectors.length,
      typedMotionAndDeviceSamples: true,
      exactSigned64Frame: true,
      canonicalEvents: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  },
  validate(r) {
    assert.equal(r.independentVectors, 20);
    assert.equal(r.typedMotionAndDeviceSamples, true);
  },
});
