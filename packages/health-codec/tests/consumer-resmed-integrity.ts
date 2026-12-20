import { createHealthApi } from "../dist/api/index.js";
import {
  createResmedCard,
  type GzipOptions,
  type EdfContainer,
  type ResmedEdfChannel,
} from "../dist/files/resmed.js";
import { decodeGzip } from "../dist/files/edf-device.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "card",
  deviceId: "pap",
  transport: "file",
};
const gzip: GzipOptions = {
  maxCompressedBytes: 1024 ** 2,
  maxDecodedBytes: 8 * 1024 ** 2,
  maxExpansionRatio: 1024,
};
const path = "DATALOG/20261001_120000_SA2.edf.gz";
const card = createResmedCard(
  [
    { path, size: bytes.length, open: () => ({ input: bytes }) },
    { path: "STR.crc", size: bytes.length, open: () => ({ input: bytes }) },
  ],
  { source },
);
const d = createHealthApi({
  p: card.device(
    path,
    "SA2",
    [{ role: "pulse", label: "Pulse.1s", signalIndex: 0 }],
    { gzip },
  ),
}).device("p");
await d.start(undefined);
const r = await d.getHeartRate();
if (r.status === "ok" && r.raw.container.kind === "gzip") {
  const integrity: "matched" = r.raw.container.integrity.status;
  const algorithm: "gzip-trailer-crc32-and-isize" =
    r.raw.container.integrity.algorithm;
  const trailer: Uint8Array = r.raw.container.trailer;
  // @ts-expect-error Full compressed bytes are native container data,not repeated in every record's wrapper metadata.
  r.raw.container.raw;
  void [integrity, algorithm, trailer];
}
const container: EdfContainer = d.api.connection().container();
const original: Uint8Array | null = container.raw;
await d.disconnect();
const inspected = await card.inspect(path, { gzip });
const same: EdfContainer = inspected.container;
const checksum = await card.checksum("STR.crc");
const unverified: "unverified-vendor-format" = checksum.data.verification;
const raw: Uint8Array = checksum.data.raw;
const candidates: readonly string[] | undefined =
  checksum.file.checksumCandidates;
// @ts-expect-error One canonical candidate-list format,no single preferred companion alias.
checksum.file.checksumFor;
const native: ResmedEdfChannel<"PLD"> = {
  role: "spontaneousTriggerRatio",
  label: "TRRatio.2s",
  signalIndex: 0,
};
const respiratory: ResmedEdfChannel<"BRP"> = {
  role: "respiratoryEventCodes",
  label: "Resp Event",
  signalIndex: 0,
};
const tcv: ResmedEdfChannel<"TCV"> = {
  role: "respiratoryEventCodes",
  label: "TrigCycEvt.40ms",
  signalIndex: 0,
};
const inflated = await decodeGzip(bytes, gzip);
const decoded: Uint8Array = inflated.bytes;
// @ts-expect-error Vendor sidecars are not guessed numeric CRC values.
checksum.data.crc16;
// @ts-expect-error AEV has no claimed signal/event profile.
card.device("DATALOG/20261001_120000_AEV.edf", "AEV", []);
// @ts-expect-error An oximetry file is not raw PPG.
d.getPpg();
void [original, same, unverified, raw, native, respiratory, decoded];
await d.disconnect();
