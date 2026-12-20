import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title:
    "Mendi V4 selected-GATT/common lifecycle in an actual browser module worker",
  resources: {
    "/fixture.mjs": fileURLToPath(
      new URL("../tests/fixtures/mendi-gatt.mjs", import.meta.url),
    ),
  },
  proof: async function () {
    const { mendiDevice, decodeMendiMessage } =
        await import("/core/local/mendi.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      { mendiGattFixture } = await import("/fixture.mjs");
    const f = mendiGattFixture({
        onStart: (kind, { emit }) => {
          if (kind === "frame") emit("frame", [64, 255, 255, 255, 255, 7]);
        },
      }),
      d = createHealthApi({
        head: mendiDevice({
          ...f.options,
          controls: ["optical"],
          enableOpticalOnStart: true,
        }),
      }).device("head");
    await d.start({});
    const c = d.api.connection(),
      r = await d.getNirs(),
      write = await d.command("setOpticalEnabled", { enabled: true });
    const direct = await d.command("readMessage", { kind: "adc" });
    await d.disconnect();
    return {
      actualModuleWorker: true,
      syntheticSelectedGatt: true,
      nativeCount: r.data.nirs.channels.left.ir,
      rawKind: r.raw.packet.kind,
      rawBytes: [...r.raw.packet.raw],
      clock: r.raw.clock.kind,
      firmware: c.identity.firmware,
      writeConfirmed: write.data.transportWriteCompleted,
      deviceStateConfirmed: write.data.deviceStateConfirmed,
      directKind: direct.data.packet.kind,
      starts: f.state.starts.length,
      stops: f.state.stops.length,
      opticalWords: f.state.writes.map(
        (w) =>
          decodeMendiMessage("sensor", Uint8Array.from(w.bytes)).value.read,
      ),
      closed: c.closed,
      linkClosed: (await c.close()).linkClosed,
      optionalBackends: 0,
      physicalHardware: false,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.nativeCount, 2147483647);
    assert.equal(r.rawKind, "frame");
    assert.equal(r.clock, "host-receipt");
    assert.equal(r.firmware, "fixture-v4");
    assert.equal(r.writeConfirmed, true);
    assert.equal(r.deviceStateConfirmed, false);
    assert.equal(r.directKind, "adc");
    assert.deepEqual(r.opticalWords, [true, false, true, false]);
    assert.equal(r.starts, 1);
    assert.equal(r.stops, 1);
    assert.equal(r.closed, true);
    assert.equal(r.linkClosed, true);
  },
});
