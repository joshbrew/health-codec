import {
  nirxConfig,
  nirxDevice,
  type NirxPublisher,
} from "health-codec/local/nirx";
import { createHealthApi } from "health-codec/api";
import type { LslDescriptor } from "health-codec/bridges";
import type { NirsLslConnection } from "health-codec/local/nirs";
declare const observed: LslDescriptor,
  connection: NirsLslConnection & {
    clockCorrection(): Promise<{ offsetSeconds: number }>;
  };
const config = nirxConfig({
  uid: observed.metadata.uid,
  channels: [
    { key: "observed-key", unit: "observed-unit", quantity: "intensity" },
  ],
  publisher: {
    software: "Aurora",
    version: "host-version",
    descriptor: observed,
  },
} as const);
const d = createHealthApi({
  head: nirxDevice(config, { connect: () => connection }),
}).device("head");
async function hints() {
  const r = await d.getNirs();
  if (r.status === "ok") {
    const unit: "observed-unit" = r.data.nirs.channels[0].nirs.unit;
    const p: NirxPublisher | undefined = r.data.nirs.nirs.config.publisher;
    const raw: Float64Array = r.raw.timestamps;
    void [unit, p, raw];
  }
  const offset: number = (await d.api.connection().clockCorrection())
    .offsetSeconds;
  void offset;
}
if (config.publisher) {
  // @ts-expect-error exact nested publisher metadata is immutable
  config.publisher.descriptor.metadata.xml = "changed";
  // @ts-expect-error exact native descriptor rows are immutable
  config.publisher.descriptor.channels[0].unit = "changed";
}
const invalid: NirxPublisher = {
  // @ts-expect-error another vendor's acquisition software is not a NIRx declaration
  software: "OxySoft",
  version: "x",
  descriptor: observed,
};
void hints;
void invalid;
