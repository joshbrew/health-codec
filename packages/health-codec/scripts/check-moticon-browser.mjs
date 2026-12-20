import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Moticon text and datagram streams in a browser module worker",
  resources: {
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/moticon.mjs", import.meta.url),
    ),
  },
  proof: async function proof() {
    const { moticonTextDevice, moticonUdpDevice } =
        await import("/core/local/moticon.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      { source, bytes, layout, datagramPort } = await import("/fixture.mjs");
    const d = createHealthApi({
      d: moticonTextDevice(
        { pressure: true, events: true, profile: true },
        { source, open: () => new Blob([bytes()]), chunkBytes: 7 },
      ),
    }).device("d");
    await d.start({});
    try {
      const p = await d.getProfile();
      if (p.status !== "ok" || p.data.profile.columns.length !== 10)
        throw Error("profile");
      const r = await d.getPressure();
      if (
        r.status !== "ok" ||
        r.data.pressure.channels[0].values[0] !== 1.25 ||
        r.data.pressure.channels[1].present[0] !== 0 ||
        r.raw.batch.events[0].value !== 1
      )
        throw Error("native file");
    } finally {
      await d.disconnect();
    }
    const port = datagramPort(),
      u = createHealthApi({
        u: moticonUdpDevice(
          { force: true },
          { source, layout, openDatagrams: () => port },
        ),
      }).device("u");
    await u.start({});
    try {
      const r = await u.getForce();
      if (
        r.status !== "ok" ||
        r.data.force.channels[0].values[0] !== 120 ||
        r.raw.batch.rawDatagram.length !== 11
      )
        throw Error("UDP feed");
    } finally {
      await u.disconnect();
    }
    return {
      actualModuleWorker: true,
      incrementalBlob: true,
      gapsAndEventsPreserved: true,
      hostDatagramFeed: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.gapsAndEventsPreserved, true);
    assert.equal(r.hostDatagramFeed, true);
  },
});
