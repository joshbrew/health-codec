import {
  artinisConfig,
  artinisDevice,
  type ArtinisPublisher,
} from "health-codec/local/artinis";
import { createHealthApi } from "health-codec/api";
import type { LslDescriptor } from "health-codec/bridges";
import type { NirsLslConnection } from "health-codec/local/nirs";
declare const observed: LslDescriptor;
declare const connection: NirsLslConnection & {
  clockCorrection(): Promise<{ offsetSeconds: number }>;
};
const profile = artinisConfig({
  uid: observed.metadata.uid,
  channels: [
    { key: "observed-key", quantity: "oxyHemoglobin", unit: "observed-unit" },
  ],
  publisher: {
    software: "OxySoft",
    version: "host-declared",
    descriptor: observed,
  },
} as const);
const board = createHealthApi({
  head: artinisDevice(profile, {
    connect: () => connection,
    validateDescriptor: (d) => {
      const xml: string | undefined = d.metadata.xml;
      void xml;
    },
  }),
}).device("head");
async function hints() {
  const r = await board.getNirs();
  if (r.status === "ok") {
    const p: ArtinisPublisher | undefined = r.data.nirs.nirs.config.publisher;
    const unit: "observed-unit" = r.data.nirs.channels[0].nirs.unit;
    const raw: Float64Array = r.raw.timestamps;
    void [p, unit, raw];
  }
  const n: number = (await board.api.connection().clockCorrection())
    .offsetSeconds;
  void n;
}
void hints;
const invalid: ArtinisPublisher = {
  // @ts-expect-error software names remain explicit
  software: "automatic",
  version: "",
  descriptor: observed,
};
void invalid;
if (profile.publisher) {
  // @ts-expect-error publisher metadata snapshot is immutable
  profile.publisher.descriptor.metadata.xml = "changed";
  // @ts-expect-error publisher channel rows are immutable
  profile.publisher.descriptor.channels[0].unit = "changed";
}
