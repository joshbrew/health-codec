import { createHealthApi, consumeHealthStream } from "health-codec/api";
import { esphomeNativeDevice } from "health-codec-node/esphome/device";
import { connectEsphomeDevice } from "health-codec-node/esphome/session";
declare const psk: Uint8Array;
const options = {
  host: "127.0.0.1",
  targetUserId: "participant",
  connectionId: "native",
  encryption: { mode: "noise" as const, psk },
};
async function hints() {
  const h = createHealthApi({
    node: esphomeNativeDevice(
      {
        heartRate: { domain: "sensor", objectId: "pulse" },
        sleep: { domain: "text_sensor", name: "Sleep" },
        video: { domain: "camera", key: 0 },
      },
      {
        ...options,
        onRecordFilter: (record) =>
          record.event.kind === "message" &&
          record.event.name === "GetTimeRequest",
        onRecord(record, session) {
          if (
            record.event.kind === "message" &&
            record.event.name === "GetTimeRequest"
          )
            return session.send("GetTimeResponse", { epoch_seconds: 0 });
        },
      },
    ),
  }).device("node");
  await h.start({});
  const r = await h.getHeartRate();
  if (r.status === "ok") {
    const v: number | undefined = r.data.heartRate.state;
    const unit: string | undefined = r.raw.entity.data.unit_of_measurement;
    const key: "heartRate" = r.raw.key;
    void [v, unit, key];
  }
  const s = await h.getSleep();
  if (s.status === "ok") {
    const text: string | undefined = s.data.sleep.state;
    void text;
  }
  const c = h.api.connection();
  const renewals: number = c.stats().cameraRenewals;
  const scheduled: boolean = c.stats().cameraRenewalScheduled;
  void [renewals, scheduled];
  await c.session.send("BluetoothGATTReadRequest", { address: 1n, handle: 1 });
  const latest = await c.current("heartRate");
  const v: number | undefined = latest.data.state;
  void v;
  // @ts-expect-error Unmapped EEG is absent.
  h.getEeg();
  // @ts-expect-error Only selected entity keys.
  c.current("unknown");
  // @ts-expect-error Native sensor float differs from web formatted string.
  const wrong: string | undefined = (await c.current("heartRate")).data.state;
  void wrong;
  await consumeHealthStream(h.stream("video", {}), async (r) => {
    if (r.status === "ok") {
      const chunk: Uint8Array | undefined = r.data.video.data;
      const kind: "camera-chunk" =
        r.raw.kind === "cache-replay"
          ? r.raw.entities.video!.kind
          : r.raw.kind === "camera-chunk"
            ? r.raw.kind
            : "camera-chunk";
      void [chunk, kind];
    }
    return false;
  });
  await h.disconnect();
  const owner = await connectEsphomeDevice(
    {
      button: { domain: "button", name: "Button" },
      pulse: { domain: "sensor", key: 0 },
    },
    options,
  );
  const descriptor = owner.snapshot().selected.button.data;
  void descriptor;
  // @ts-expect-error Metadata-only button has no current measurement getter.
  owner.current("button");
  await owner.close();
}
void hints;
esphomeNativeDevice(
  // @ts-expect-error Buttons cannot be advertised as common signal getters.
  { heartRate: { domain: "button", name: "Button" } },
  options,
);
