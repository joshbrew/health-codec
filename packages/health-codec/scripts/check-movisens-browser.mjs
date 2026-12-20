import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title:
    "Movisens native attribute codec and event-driven queue in a browser worker",
  proof: async function proof() {
    const { movisensDevice, decodeMovisens } =
        await import("/core/local/movisens.js"),
      { createHealthApi } = await import("/core/api/index.js");
    const receivers = new Map();
    let closed = false;
    const link = {
      id: "selected",
      security: "unprotected",
      maxWriteBytes: 20,
      get closed() {
        return closed;
      },
      read: async () => new Uint8Array(2),
      write: async () => {},
      subscribe: async (a, _mode, receive) => {
        receivers.set(a.uuid, receive);
      },
      close: () => {
        closed = true;
      },
    };
    const b = createHealthApi({
      b: movisensDevice(
        { heartRate: "hrMeanBuffered" },
        {
          protocol: "docs-1.15",
          source: {
            targetUserId: "owner",
            connectionId: "capture",
            deviceId: "registration",
            transport: "bluetooth",
          },
          expectedDeviceId: "selected",
          bufferedHistory: "resume-same-set",
          openLink: () => link,
        },
      ),
    }).device("b");
    await b.start({});
    const next = b.getHeartRate();
    receivers
      .values()
      .next()
      .value(Uint8Array.of(4, 3, 2, 1, 2, 72, 0, 73, 0));
    const r = await next;
    if (
      r.status !== "ok" ||
      r.data.heartRate.samples[1].data.hrMean !== 73 ||
      r.data.heartRate.samples[1].timeMs !== 16909120000 ||
      !(r.raw.decoded.raw instanceof Uint8Array)
    )
      throw Error("Attribute/clock loss");
    const t = decodeMovisens(
      "currentTimeMs",
      new Uint8Array(8).fill(255),
      "docs-1.15",
    );
    if (t.samples[0].data.time !== -1n) throw Error("Bigint loss");
    const clone = structuredClone(t);
    if (clone.samples[0].data.time !== -1n) throw Error("Clone loss");
    await b.disconnect();
    if (!closed) throw Error("Close loss");
    return {
      actualModuleWorker: true,
      eventDrivenQueue: true,
      typedAttributeFields: true,
      bufferedUtc: true,
      rawBytes: true,
      bigintTime: true,
      structuredClone: true,
      optionalBackends: 0,
      physicalHardware: false,
      actualPairing: false,
    };
  },
  validate(r) {
    for (const k of [
      "actualModuleWorker",
      "eventDrivenQueue",
      "typedAttributeFields",
      "bufferedUtc",
      "rawBytes",
      "bigintTime",
      "structuredClone",
    ])
      assert.equal(r[k], true);
    assert.equal(r.optionalBackends, 0);
  },
});
