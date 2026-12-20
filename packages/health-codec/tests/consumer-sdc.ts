import {
  decodeSdcMessage,
  decodeSdcElement,
  sdcDevice,
  SdcVersionTracker,
  type SdcPmNumericMetricState,
} from "../dist/clinical/sdc.js";
import { createHealthApi } from "../dist/api/index.js";
const decoded = await decodeSdcMessage("<x/>", { expected: "GetMdibResponse" });
const mds =
  decoded.message.elements.Mdib.elements.MdDescription?.elements.Mds[0];
const handle: string | undefined = mds?.attributes.Handle;
const state = await decodeSdcElement("<x/>", "pm:NumericMetricState");
const value: string | undefined =
  state.value.elements.MetricValue?.attributes.Value;
const native: SdcPmNumericMetricState = state.value;
const tracker = new SdcVersionTracker();
tracker.observe(decoded);
// @ts-expect-error Decimal XML scalars are exact lexical strings,not rounded numbers.
const rounded: number = state.value.elements.MetricValue!.attributes.Value;
// @ts-expect-error The expected MDIB response does not claim state report parts.
decoded.message.elements.ReportPart;
const def = sdcDevice({
  metrics: { heartRate: { handles: ["hr"], type: "pm:NumericMetricState" } },
  connect: async (_input: { url: string }, _signal) => {
    throw Error("fixture");
  },
});
// @ts-expect-error Old invented alias is absent.
def.specific;
const api = createHealthApi({ monitor: def });
const monitor = await api.start("monitor", { url: "http://127.0.0.1" });
const hr = await monitor.getHeartRate();
if (hr.status === "ok") {
  const result: string | undefined =
    hr.data.heartRate[0]?.elements.MetricValue?.attributes.Value;
}
void [handle, value, native, rounded];
