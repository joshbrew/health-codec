import {
  arrusDevice,
  connectArrus,
  arrusExporterPath,
} from "health-codec-node/arrus";
import { createHealthApi } from "health-codec/api";
import type { UltrasoundFrame } from "health-codec/clinical/arrus";
const c = await connectArrus({
  endpoint: {
    security: "tls",
    host: "localhost",
    port: 2000,
    ca: "explicit trusted CA",
  },
});
const length: number = c.api.source.socket.readableLength;
const api = createHealthApi({ us: arrusDevice() }),
  us = await api.start("us", {
    endpoint: { security: "plain", host: "127.0.0.1", port: 2000 },
  });
const reading = await us.getImaging();
if (reading.status === "ok") {
  const data: UltrasoundFrame | null = reading.data.imaging;
  void data;
}
// @ts-expect-error no invented heart-rate getter on an RF/IQ source.
us.getHeartRate();
void [length, arrusExporterPath];
