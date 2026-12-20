import {
  openEmotiBitUdpReceiver,
  type EmotiBitUdpReceiver,
} from "health-codec-node/emotibit";
import { emotiBitDevice } from "health-codec/local/emotibit";
import {
  emotiBitWifiDevice,
  openEmotiBitWifi,
  type EmotiBitWifiSession,
} from "health-codec-node/emotibit";
import { createHealthApi } from "health-codec/api";
const source = {
  targetUserId: "u",
  connectionId: "c",
  deviceId: "e",
  transport: "udp",
};
const port: EmotiBitUdpReceiver = openEmotiBitUdpReceiver({
  localAddress: "127.0.0.1",
  localPort: 0,
  remote: { address: "127.0.0.1", port: 1234 },
  readTimeoutMs: null,
});
emotiBitDevice(["ppg", "eda"], { source, openDatagrams: () => port });
await port.ready;
const address: number = port.address().port;
const stats: number = port.stats().bufferedBytes;
await port.close();
void [address, stats];
const direct = createHealthApi({
  e: emotiBitWifiDevice(["ppg", "events"], {
    source,
    wifi: {
      localAddress: "127.0.0.1",
      device: { address: "127.0.0.2", deviceId: "DEV-1" },
      startupMode: "unchanged",
    },
  }),
}).device("e");
await direct.start({});
const wifi: EmotiBitWifiSession = direct.api.wifi();
const helloId: string | undefined = wifi.info().hello?.deviceId;
const response = await wifi.setPower("low");
const acknowledged: false = response.data.acknowledged;
const result = await direct.command("startRecording", { name: "trial-1" });
if (result.status === "ok") {
  const tag: string = result.data.data.tag;
  void tag;
}
const reading = await direct.getPpg();
if (reading.status === "ok") {
  const tag: "PI" | "PR" | "PG" = reading.data.ppg[0].tag;
  void tag;
}
// @ts-expect-error No arbitrary native modes.
wifi.setPower("boost");
// @ts-expect-error Explicit recording basename argument is required.
direct.command("startRecording", {});
// @ts-expect-error Source identity and endpoint stay host-pinned.
direct.start({ wifi: { device: { address: "other" } } });
// @ts-expect-error Unselected EEG metric has no typed reading.
direct.getEeg();
const own = openEmotiBitWifi({
  localAddress: "127.0.0.1",
  device: { address: "127.0.0.2", deviceId: "DEV-1" },
  timeSource: (q) => ({
    TL: q.requested.includes("TL") ? "2026-10-25_10-11-12-000000" : undefined,
  }),
});
await own.close();
void [acknowledged, helloId];
const { emotiBitOscUdpDevice } = await import("health-codec-node/emotibit");
const osc = createHealthApi({
  o: emotiBitOscUdpDevice(["ppg"], {
    source,
    udp: {
      localAddress: "127.0.0.1",
      localPort: 12345,
      remote: { address: "127.0.0.1", port: 54321 },
    },
  }),
}).device("o");
await osc.start({});
const received: number = osc.api.udp().stats().received;
const data = await osc.getPpg();
if (data.status === "ok") {
  const samples: Float32Array = data.data.ppg[0].samples;
  void samples;
}
// @ts-expect-error Passive relay exposes no active Wi-Fi controls.
osc.api.wifi();
// @ts-expect-error No unselected EEG metric.
osc.getEeg();
void received;
