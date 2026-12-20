import { createHealthApi } from "../dist/api/index.js";
import {
  readResmedIdentification,
  resmedIdentificationDevice,
  createResmedCard,
  type ResmedIdentificationText,
} from "../dist/files/resmed.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "card",
  deviceId: "selected-pap",
  transport: "file",
};
const json = readResmedIdentification("json", bytes),
  product = json.product,
  document = json.document;
const tgt = readResmedIdentification("tgt", bytes),
  line = tgt.lines[0],
  duplicate: readonly string[] = tgt.duplicateKeys;
if (line.kind === "entry") {
  const key: string = line.key,
    value: string = line.value;
  void [key, value];
}
const text: ResmedIdentificationText = json.reported.serialNumber;
if (text.state === "present") {
  const exact: string = text.value;
  void exact;
}
if (text.state === "invalid-type") {
  const absent: null = text.value;
  void absent;
}
const d = createHealthApi({
  p: resmedIdentificationDevice("json", {
    source,
    open: () => ({ input: bytes }),
  }),
}).device("p");
await d.start(undefined);
const r = await d.getProfile();
if (r.status === "ok") {
  const format: "json" = r.data.profile.format;
  const same = r.data.profile.product;
  void [format, same];
}
const native = d.api.connection().metadata().product;
// @ts-expect-error Reported device metadata does not establish sleep measurements.
d.getSleep();
// @ts-expect-error JSON does not pretend to be TGT lines.
json.lines;
// @ts-expect-error No inferred/authenticated machine family.
json.series;
// @ts-expect-error One canonical native tools property.
d.specific;
const card = createResmedCard(
    [
      {
        path: "Identification.json",
        size: bytes.length,
        open: () => ({ input: bytes }),
      },
    ],
    { source },
  ),
  identified = await card.identification(),
  definition = card.identificationDevice();
const complete: boolean = identified.complete,
  forced: boolean = identified.close.forced;
void [product, document, duplicate, native, definition, complete, forced];
await d.disconnect();
