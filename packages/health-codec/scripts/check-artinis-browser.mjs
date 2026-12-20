import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Artinis observed LSL profile",
  proof: async () => {
    const { artinisDevice } = await import("/core/local/artinis.js"),
      { createHealthApi } = await import("/core/api/index.js");
    const descriptor = {
      id: "observed-uid",
      kind: "lsl",
      name: "Synthetic observed publisher",
      sampleRateHz: 10,
      clockId: "native-clock",
      channels: [
        { key: "optical", unit: "uM", label: "explicit label" },
        { key: "aux", unit: "counts" },
      ],
      metadata: {
        uid: "observed-uid",
        sourceId: "explicit-source",
        type: "explicit-type",
        format: "double64",
        libraryVersion: 117,
        xml: "<desc><native>東京</native></desc>",
      },
    };
    const source = {
        targetUserId: "synthetic-user",
        connectionId: "worker",
        deviceId: "host-pinned",
        transport: "lsl",
      },
      values = new Float64Array([0, -1.25]),
      times = new Float64Array([1.5, 1.75]);
    let reads = 0,
      closes = 0;
    const native = {
      ready: Promise.resolve({ descriptors: [descriptor] }),
      source,
      get closed() {
        return closes > 0;
      },
      async read() {
        return {
          source,
          streamId: "observed-uid",
          sequence: reads++,
          sampleRateHz: 10,
          clockId: "native-clock",
          timestamps: times,
          channels: [
            { ...descriptor.channels[0], values },
            {
              ...descriptor.channels[1],
              values: new Float64Array([NaN, Infinity]),
            },
          ],
          native: {
            bufferedSamples: 0,
            capacitySamples: 128,
            atCapacity: false,
            droppedSamples: null,
          },
        };
      },
      async close() {
        closes++;
        return { forced: false };
      },
    };
    const d = createHealthApi({
      head: artinisDevice(
        {
          uid: "observed-uid",
          channels: [{ key: "optical", unit: "uM", quantity: "oxyHemoglobin" }],
          publisher: {
            software: "OxySoft",
            version: "host-declared",
            descriptor,
          },
        },
        { connect: () => native },
      ),
    }).device("head");
    await d.start({});
    const beforeGet = reads,
      stream = d.stream("nirs");
    let r;
    for (let i = 0; i < 4096; i++) {
      r = (await stream.next()).value;
      if (
        r.status !== "ok" ||
        r.raw.timestamps !== times ||
        r.data.nirs.channels[0].values !== values
      )
        throw Error("precision/ownership");
    }
    await stream.return();
    const idle = reads;
    await new Promise((r) => setTimeout(r, 20));
    if (reads !== idle) throw Error("prefetch");
    await d.disconnect();
    return {
      frames: reads,
      beforeGet,
      closes,
      rawChannels: r.raw.channels.length,
      xml: r.data.nirs.nirs.descriptor.metadata.xml,
      zero: r.data.nirs.channels[0].values[0],
      infinity: r.raw.channels[1].values[1] === Infinity,
      physicalHardware: false,
      backendsInstalled: 0,
    };
  },
  validate: (r) => {
    assert.equal(r.frames, 4096);
    assert.equal(r.beforeGet, 0);
    assert.equal(r.closes, 1);
    assert.equal(r.rawChannels, 2);
    assert.match(r.xml, /東京/);
    assert.equal(r.zero, 0);
    assert.equal(r.infinity, true);
  },
});
