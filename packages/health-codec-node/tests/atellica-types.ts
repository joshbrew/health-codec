import {
  atellicaDevice,
  atellicaResults,
} from "health-codec/clinical/atellica";
import { openTcpPort } from "health-codec-node/ports";
import { createHealthApi } from "health-codec/api";
function createLab() {
  return createHealthApi({
    lab: atellicaDevice({
      mode: "receiver",
      source: {
        targetUserId: "authorized-owner",
        connectionId: "configured-lis",
        deviceId: "configured-atellica",
        transport: "tcp",
      },
      openPort: (signal) =>
        openTcpPort({ host: "127.0.0.1", port: 5000, signal }),
      acceptFrame: async (frame, context) => {
        const native: Uint8Array = frame.raw;
        const owner: string = context.source.targetUserId;
        void [native, owner];
        return true;
      },
    }),
  }).device("lab");
}
const lab = createLab();
const report = await lab.getEvents();
if (report.status === "ok") {
  const result = atellicaResults(report.data.events)[0];
  const nativeValue: string | undefined = result.native.value.raw;
  const original: Uint8Array = report.raw.rawMessage.raw;
  const kind:
    "quality-control" | "calibration" | "patient-or-unspecified" | "ambiguous" =
    result.sampleKind;
  void [nativeValue, original, kind];
}
const stats = lab.api.connection().stats();
const count: number = stats.transport.link.duplicateFrames;
void count;
