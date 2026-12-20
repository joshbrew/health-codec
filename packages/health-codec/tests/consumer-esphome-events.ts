import { createHealthApi } from "health-codec/api";
import {
  connectEsphomeEvents,
  esphomeEventDevice,
} from "health-codec/local/esphome/events";
declare const nativeFetch: typeof fetch & { hostTool(): number };
async function hints() {
  const c = await connectEsphomeEvents(
    {
      pulse: { domain: "sensor", name: "Pulse" },
      setting: { domain: "number", name: "Setting" },
    },
    {
      url: "https://node.example",
      targetUserId: "participant",
      connectionId: "sse",
      fetch: nativeFetch,
      includeLogs: true,
    },
    {
      push(e) {
        if (e.kind === "state" && e.key === "pulse") {
          const n: number | null = e.data.value;
          void n;
        }
        if (e.kind === "state" && e.key === "setting") {
          const n: string = e.data.value;
          void n;
        }
        if (e.kind === "log") {
          const text: string = e.data;
          void text;
        }
      },
    },
  );
  const n: number | null = (await c.current("pulse")).data.value;
  const native: number = c.fetch.hostTool();
  void [n, native];
  // @ts-expect-error Only selected keys are exposed.
  c.current("unknown");
  // @ts-expect-error Native number values are formatted strings.
  const incorrect: number = (await c.current("setting")).data.value;
  void incorrect;
  // @ts-expect-error No actuation in this read-only stream.
  c.turnOn("pulse");
  const h = createHealthApi({
    node: esphomeEventDevice(
      {
        heartRate: { domain: "sensor", name: "Pulse" },
        sleep: { domain: "text_sensor", name: "Sleep" },
      },
      {
        url: "https://node.example",
        targetUserId: "participant",
        connectionId: "common",
        fetch: nativeFetch,
      },
    ),
  }).device("node");
  await h.start({});
  const r = await h.getHeartRate();
  if (r.status === "ok") {
    const v: number | null = r.data.heartRate.value;
    const key: "heartRate" = r.raw.key;
    void [v, key];
  }
  const p = await h.getProfile();
  if (p.status === "ok") {
    const s: string | undefined = p.data.profile.entities.sleep?.data.value;
    void s;
  }
  const t: number = h.api.connection().fetch.hostTool();
  void t;
  // @ts-expect-error Unmapped EEG is absent.
  h.getEeg();
  // @ts-expect-error Setup cannot retarget a configured node.
  h.start({ url: "https://elsewhere.example" });
  await h.disconnect();
  await c.close();
}
void hints;
