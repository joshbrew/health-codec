import {
  clariusCastDevice,
  captureClariusCastEvent,
  type ClariusCastCallbacks,
  type ClariusCastHost,
} from "health-codec/local/clarius";
import { createHealthApi } from "health-codec/api";
interface NativeHost extends ClariusCastHost {
  nativeVersion(): string;
  nativeReadback(start: bigint, end: bigint): Promise<Uint8Array>;
}
declare function openNative(
  input: { selectedHost: string },
  cb: ClariusCastCallbacks,
  signal: AbortSignal,
): Promise<NativeHost>;
async function hints() {
  const definition = clariusCastDevice({ connect: openNative }),
    device = createHealthApi({ scan: definition }).device("scan");
  await device.start({ selectedHost: "authorized-native-host" });
  const result = await device.getImaging();
  if (result.status === "ok") {
    const image = result.data.imaging;
    if (image.kind === "raw") {
      const mhz: number = image.info.samplingRate;
      const speed: number = image.info.vsound;
      const t: bigint = image.info.tm;
      void [mhz, speed, t];
    }
    if (image.kind === "spectral") {
      const period: number = image.info.period;
      void period;
      // @ts-expect-error The native spectral callback has no timestamp field.
      image.info.tm;
    }
  }
  const native: Promise<Uint8Array> = device.api
    .connection()
    .nativeReadback(1n, 2n);
  void native;
  for await (const r of device.stream("events")) {
    if (r.status === "ok" && r.data.events.kind === "imu") {
      const clock: bigint = r.data.events.position.tm;
      void clock;
    }
    break;
  }
  const mag = await device.getMagnetometer();
  if (mag.status === "ok") {
    const u: "earth-field-normalized" = mag.data.magnetometer.unit;
    void u;
  }
  // @ts-expect-error This receive workflow does not advertise a sleep metric.
  device.getSleep();
  // @ts-expect-error Host selection keeps concrete setup hints.
  device.start({ deviceId: 1 });
  // @ts-expect-error Native C timestamps must retain int64 exactness.
  captureClariusCastEvent({ kind: "ready", stream: 0, timestamp: 3, size: 4 });
  await device.disconnect();
}
void hints;
