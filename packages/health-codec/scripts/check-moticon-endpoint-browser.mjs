import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Moticon Endpoint envelopes in an actual browser module worker",
  proof: async () => {
    const { openMoticonEndpoint, moticonEndpointDevice } =
        await import("/core/local/moticon-endpoint.js"),
      { createHealthApi } = await import("/core/api/index.js");
    let reads = 0,
      closed = false;
    const bytes = Uint8Array.of(0, 2, 8, 1, 0, 0, 0, 3, 255, 0, 128),
      port = {
        ready: Promise.resolve(),
        get closed() {
          return closed;
        },
        async read() {
          reads++;
          return { bytes, receivedTimeMs: 333 };
        },
        async close() {
          closed = true;
          return { forced: false };
        },
      };
    const d = createHealthApi({
      endpoint: moticonEndpointDevice(
        { profile: true, activity: true },
        {
          connect: (_input, signal) =>
            openMoticonEndpoint({
              profile: "opengo-guide-3.4-u16be",
              source: {
                targetUserId: "owner",
                connectionId: "injected-browser-feed",
                deviceId: "selected-app",
                transport: "host-bytes",
              },
              openPort: () => port,
              signal,
            }),
        },
      ),
    }).device("endpoint");
    await d.start({});
    try {
      const profile = await d.getProfile(),
        noProfilePulls = reads === 0,
        a = await d.getActivity(),
        b = await d.getActivity(),
        c = await d.getActivity(),
        session = d.api.connection();
      const proof = {
        actualModuleWorker: true,
        opaqueSchema: profile.data.profile.schema === "not-provided",
        noProfilePulls,
        allMessagesRetained:
          a.raw.frame.length === 2 &&
          b.raw.frame.length === 0 &&
          c.raw.frame.length === 3,
        sharedPayload: c.raw.frame.payload.buffer === c.raw.frame.raw.buffer,
        exactBytes: [...c.raw.frame.payload].join(",") === "255,0,128",
        hostReceipt: c.raw.receivedTimeMs === 333,
        localOrder: c.raw.receivedPacketIndex === 2,
        coalescedDemand: reads === 1,
        activityRawIdentity: c.data.activity === c.raw,
        sourcePinned: c.raw.source.targetUserId === "owner",
        optionalBackendsInstalled: 0,
        physicalHardware: false,
      };
      await d.disconnect();
      return {
        ...proof,
        portClosed: closed,
        workspaceFreed: session.stats().workspaceBytes === 0,
        nativeAcquisitionNotClaimed:
          d.api.lastCloseResult.nativeAcquisitionStopped === false,
      };
    } finally {
      await d.disconnect();
    }
  },
  validate: (p) => {
    for (const k of [
      "actualModuleWorker",
      "opaqueSchema",
      "noProfilePulls",
      "allMessagesRetained",
      "sharedPayload",
      "exactBytes",
      "hostReceipt",
      "localOrder",
      "coalescedDemand",
      "activityRawIdentity",
      "sourcePinned",
      "portClosed",
      "workspaceFreed",
      "nativeAcquisitionNotClaimed",
    ])
      assert.equal(p[k], true, k);
    assert.equal(p.optionalBackendsInstalled, 0);
    assert.equal(p.physicalHardware, false);
  },
});
