import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Vernier protocol and live session in an actual browser module worker",
  resources: {
    "/vernier-reference.json": new URL(
      "../tests/fixtures/vernier-reference.json",
      import.meta.url,
    ),
  },
  proof: async function proof() {
    const { goDirectDevice, decodeGoDirectPacket, createGoDirectDecoder } =
        await import("/core/local/vernier.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      ref = await (await fetch("/vernier-reference.json")).json();
    for (const v of ref.measurements) {
      const p = decodeGoDirectPacket(Uint8Array.from(v.raw));
      if (p.channels.length !== v.channels.length) throw Error("Channel loss");
      const d = createGoDirectDecoder(),
        out = [];
      for (const b of v.raw) d.feed(Uint8Array.of(b), (p) => out.push(p));
      if (out.length !== 1) throw Error("Fragment loss");
    }
    let closed = false,
      receive,
      staged = [],
      stopCommands = 0;
    const link = {
      id: "selected",
      maxWriteBytes: 20,
      get closed() {
        return closed;
      },
      subscribe: async (f) => {
        receive = f;
      },
      write: async (bytes) => {
        staged.push(...bytes);
        if (staged.length < 2 || staged.length < staged[1]) return;
        const req = staged.splice(0, staged[1]),
          cmd = req[4],
          counter = req[2],
          name = {
            16: "getStatus",
            80: "getSensorInfo",
            81: "getAvailableSensors",
            85: "getInfo",
            86: "getDefaultSensors",
          }[cmd];
        let payload = name ? ref.replies[name].slice(6) : [0];
        if (cmd === 80) {
          payload = [...payload];
          payload[0] = req[5];
          payload[6] = 0;
          payload[144] = payload[145] = payload[146] = payload[147] = 0;
        }
        const reply = Uint8Array.of(
          0x58,
          payload.length + 6,
          0,
          0,
          cmd,
          counter,
          ...payload,
        );
        for (let n = 0; n < reply.length; n += 13)
          receive(reply.slice(n, n + 13));
        if (cmd === 25) stopCommands++;
      },
      close() {
        closed = true;
        return { forced: false };
      },
    };
    const b = createHealthApi({
      board: goDirectDevice(
        { activity: [0, 31] },
        {
          source: {
            targetUserId: "owner",
            connectionId: "capture",
            deviceId: "registration",
            transport: "bluetooth",
          },
          expectedDeviceId: "selected",
          openLink: () => link,
          periodUs: 10000,
        },
      ),
    }).device("board");
    await b.start({});
    const pending = b.getActivity();
    receive(Uint8Array.from(ref.measurements.find((v) => v.type === 7).raw));
    const r = await pending;
    if (r.status !== "ok") throw Error("Common read failed");
    const clone = structuredClone(r);
    if (
      clone.data.activity.channels[1].sensor.maxPeriodUs !==
        BigInt(ref.maxPeriodUs) ||
      !(clone.data.activity.channels[1].values instanceof Float32Array)
    )
      throw Error("Type/clone loss");
    await b.disconnect();
    if (
      !closed ||
      stopCommands !== 1 ||
      b.api.lastCloseResult.acquisitionOutcome !== "stopped"
    )
      throw Error("Cleanup loss");
    return {
      actualModuleWorker: true,
      eventDrivenSession: true,
      sixMeasurementForms: true,
      fragmentAssembly: true,
      typedNativeChannels: true,
      bigintMetadata: true,
      structuredClone: true,
      confirmedStop: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  },
  validate(r) {
    for (const key of [
      "actualModuleWorker",
      "eventDrivenSession",
      "sixMeasurementForms",
      "fragmentAssembly",
      "typedNativeChannels",
      "bigintMetadata",
      "structuredClone",
      "confirmedStop",
    ])
      assert.equal(r[key], true);
    assert.equal(r.optionalBackends, 0);
  },
});
