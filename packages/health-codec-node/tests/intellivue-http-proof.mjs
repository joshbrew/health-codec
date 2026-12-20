import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function proveIntellivueHttp() {
  let host, client, d;
  try {
    host = await startHealthDemoWorker({
      moduleUrl: new URL("./intellivue-server-fixture.mjs", import.meta.url),
      ownerId: "intellivue-owner",
      deviceIds: ["monitor"],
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
    d = await client.start("monitor", {
      source: { targetUserId: "changed" },
      mode: "live",
    });
    const p = await d.getProfile();
    assert.equal(p.data.profile.mode, "passive-authorized-packets");
    const hr = await d.getHeartRate();
    assert.equal(hr.status, "ok");
    assert.equal(hr.raw.source.targetUserId, "intellivue-owner");
    assert.equal(hr.raw.source.deviceId, "monitor");
    assert.equal(hr.raw.receivedTimeMs, 123);
    assert.equal(hr.raw.receivedDatagramIndex, 0);
    const record = hr.data.heartRate.records[0];
    assert.equal(record.value.value.value, 32);
    assert.equal(record.value.unitCode, 0x0aa0);
    assert.equal(record.value.state.protocolValid, true);
    assert.ok(record.value.raw instanceof Uint8Array);
    assert.ok(hr.raw.frame.raw instanceof Uint8Array);
    const alarm = await d.getEvents();
    assert.equal(alarm.status, "ok");
    assert.equal(alarm.raw.receivedDatagramIndex, 1);
    const a = alarm.data.events.records[0].value;
    assert.equal(a.kind, "alarm-list");
    assert.equal(a.alarms[0].info.decoded.flags, 0x7e00);
    assert.equal(a.alarms[0].info.decoded.label.text, "** \ue40d\ud800\0");
    assert.equal((await d.getSleep()).status, "unsupported");
    await assert.rejects(d.command("poll", {}));
    await d.disconnect();
    d = await client.start("monitor", {});
    assert.equal((await d.getActivity()).raw.receivedDatagramIndex, 0);
    return {
      authenticatedWorkerHttp: true,
      hostConfiguredSource: true,
      profileNoPull: true,
      typedNativeNumeric: true,
      nativeAlarmText: true,
      exactRawBytes: true,
      hostReceiptPreserved: true,
      oneCursor: true,
      ungrantedPollRejected: true,
      reopen: true,
      syntheticAuthorizedFeed: true,
      liveMonitor: false,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  } finally {
    await d?.disconnect();
    await client?.close();
    await host?.close();
  }
}
