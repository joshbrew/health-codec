import { createHealthApi } from "health-codec/api";
import { smartingLslDevice } from "health-codec-node/smarting";
import { smartingLslMarkerDevice } from "health-codec-node/smarting";
import type { SmartingLslMarkerConfig } from "health-codec/local/smarting";
import type { SmartingLslConfig } from "health-codec/local/smarting";
declare const pins: Omit<SmartingLslConfig, "format" | "eeg">;
const api = createHealthApi({
  board: smartingLslDevice(
    { ...pins, format: "double64", eeg: { rows: ["channel:0"], unit: "uV" } },
    {
      libraryPath: "host-supplied",
      source: {
        targetUserId: "owner",
        connectionId: "session",
        deviceId: "board",
        transport: "lsl",
      },
    },
  ),
});
const r = await api.device("board").getEeg();
if (r.status === "ok") {
  const data: Float64Array = r.data.eeg.channels[0].values;
  void data;
}
api.device("board").api.connection().clockCorrection();
declare const markerPins: Omit<SmartingLslMarkerConfig, "format">;
const markers = createHealthApi({
  markers: smartingLslMarkerDevice(
    { ...markerPins, format: "string" },
    {
      libraryPath: "host-supplied",
      source: {
        targetUserId: "owner",
        connectionId: "markers",
        deviceId: "marker-outlet",
        transport: "lsl",
      },
    },
  ),
}).device("markers");
const events = await markers.getEvents();
if (events.status === "ok") {
  const code: string = events.data.events[0].code.value;
  void code;
}
markers.api.connection().clockCorrection();
// @ts-expect-error Irregular marker inlet has no gyroscope.
markers.getGyroscope();
// @ts-expect-error Inlet cannot insert a hardware marker.
api.device("board").api.connection().insertMarker(1);
// @ts-expect-error No gyroscope selection was supplied.
api.device("board").getGyroscope();
