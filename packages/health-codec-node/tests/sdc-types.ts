import {
  sdcDevice,
  connectSdc,
  type SdcNodeConnection,
} from "health-codec-node/sdc";
import { createHealthApi } from "health-codec/api";
const c: SdcNodeConnection = await connectSdc({
  pythonPath: "C:/python.exe",
  providerUrl: "http://127.0.0.1/device",
  allowInsecureDemo: true,
});
const v: "GetMdibResponse" = c.initial.name;
const mds =
  c.initial.message.elements.Mdib.elements.MdDescription?.elements.Mds[0];
const b: "sdc11073-python" = c.backend.kind;
await c.getContextStates(["patient-context"]);
const api = createHealthApi({
  monitor: sdcDevice({
    metrics: {
      ecg: { handles: ["wave"], type: "pm:RealTimeSampleArrayMetricState" },
    },
  }),
});
const device = await api.start("monitor", {
  pythonPath: "C:/python.exe",
  providerUrl: "http://127.0.0.1/device",
  allowInsecureDemo: true,
});
const result = await device.getEcg();
if (result.status === "ok") {
  const samples: readonly string[] | undefined =
    result.data.ecg[0]?.elements.MetricValue?.attributes.Samples;
}
const native: SdcNodeConnection | undefined = device.api.connection();
// @ts-expect-error No invented legacy alias.
device.specific;
connectSdc({
  pythonPath: "C:/python.exe",
  providerUrl: "http://127.0.0.1/device",
  // @ts-expect-error SDK3 has no ObservedValueStream subscription;core codec only.
  reports: ["ObservedValueStream"],
});
void [v, mds, b, native];

