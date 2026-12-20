import { createHealthApi } from "health-codec/api";
import {
  moticonEndpointDeviceNode,
  createMoticonEndpointNode,
  type MoticonEndpointNodeOptions,
  type MoticonEndpointTcpStats,
} from "health-codec-node/moticon/endpoint";
declare const options: MoticonEndpointNodeOptions;
const d = createHealthApi({
  insole: moticonEndpointDeviceNode({ activity: true, profile: true }, options),
}).device("insole");
await d.start({});
const r = await d.getActivity();
if (r.status === "ok") {
  const raw: Uint8Array = r.raw.frame.raw;
  const opaque: Uint8Array = r.data.activity.frame.payload;
  void [raw, opaque];
}
const s: Readonly<MoticonEndpointTcpStats> = d.api.connection().tcp().stats();
void s;
const c = await createMoticonEndpointNode(options);
const schema: "not-provided" = c.metadata().schema;
void schema;
// @ts-expect-error Native transport is read-only.
c.tcp().write(new Uint8Array());
// @ts-expect-error Sensor schema is not provided;no pressure getter.
d.getPressure();
// @ts-expect-error Listener policy is fixed by the host.
await d.start({ tcp: { localPort: 9999 } });
// @ts-expect-error No alias for native tools.
d.specific;
// @ts-expect-error No recording controls invented.
c.startRecording();
