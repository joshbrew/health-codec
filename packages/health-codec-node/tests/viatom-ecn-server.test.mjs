import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "ECN selected profile/state/diagnosis and raw signed/unsigned waveform cross authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL("./fixtures/viatom-ecn-server.mjs", import.meta.url),
        ownerId: "fixture-owner",
        deviceIds: ["ecn"],
        allowedOrigins: [],
        sockets: false,
      });
      assert.equal(
        (
          await fetch(host.url, {
            method: "POST",
            body: encodeHealthWire({ operation: "describe" }),
          })
        ).status,
        401,
      );
      client = await connectHealthServer(host.url, { token: host.token });
      const d = await client.start("ecn"),
        profile = (await d.getProfile()).data.profile;
      assert.equal(profile.sdkModelId, 110);
      assert.equal(profile.identity, "selected-link-no-native-serial");
      const ecg = await d.getEcg(),
        wave = ecg.data.ecg;
      assert.ok(wave.values instanceof Uint8Array);
      assert.ok(wave.sdkSignedValues instanceof Int8Array);
      assert.deepEqual([...wave.values], [0, 67, 134, 201, 12, 79, 146, 213]);
      assert.deepEqual(
        [...wave.sdkSignedValues],
        [0, 67, -122, -55, 12, 79, -110, -43],
      );
      assert.equal(wave.sampleRateHz, null);
      assert.equal(ecg.raw.source.targetUserId, "fixture-owner");
      assert.equal(ecg.raw.frame.command, 6);
      assert.equal(ecg.raw.clockBasis, "host-receipt");
      const state = await d.getActivity();
      assert.equal(state.data.activity.durationRaw, 0x9234);
      assert.ok(state.data.activity.reserved instanceof Uint8Array);
      assert.deepEqual((await d.getEvents()).data.events.diagnoses, [
        "reported-text",
      ]);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
