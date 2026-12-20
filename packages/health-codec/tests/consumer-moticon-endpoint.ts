import {
  createMoticonEndpointDecoder,
  openMoticonEndpoint,
  moticonEndpointDevice,
  type MoticonEndpointOptions,
  type MoticonEndpointReading,
} from "../dist/local/moticon-endpoint.js";
import { createHealthApi } from "../dist/api/index.js";
declare const options: MoticonEndpointOptions;
const c = await openMoticonEndpoint(options),
  r: MoticonEndpointReading = await c.read();
const payload: Uint8Array = r.frame.payload,
  seq: number = r.receivedPacketIndex;
void [payload, seq];
const d = createHealthApi({
  endpoint: moticonEndpointDevice(
    { activity: true, profile: true },
    {
      connect: async (_setup: {}, signal: AbortSignal) => {
        const c = await openMoticonEndpoint({ ...options, signal });
        return { ...c, customDecoder: (bytes: Uint8Array) => ({ bytes }) };
      },
    },
  ),
}).device("endpoint");
const a = await d.getActivity();
if (a.status === "ok") {
  const raw: Uint8Array = a.raw.frame.raw;
  void raw;
}
const decoded = d.api.connection().customDecoder(r.frame.payload);
void decoded;
// @ts-expect-error No guessed sensor getter without schema binding.
d.getPressure();
// @ts-expect-error Endpoint receive path grants no sensor commands.
c.startRecording();
// @ts-expect-error Canonical native tools use .api.
d.specific;
// @ts-expect-error Exact selected framing profile required.
createMoticonEndpointDecoder({ profile: "auto" });
