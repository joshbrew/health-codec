import { nirsDevice, validateNirsConfig } from "./lsl.js";
import type {
  NirsConfig,
  NirsDeviceOptions,
  NirsLslConnection,
} from "./lsl.js";
import type { LslDescriptor } from "../../bridges/types.js";
/** Internal specification is fixed by a family facade,not selected from native labels. */
export interface ObservedNirsSpec {
  readonly vendor: string;
  readonly software: readonly string[];
}
/** Host-declared software/version and exact observed source;not a firmware/model handshake. */
export interface ObservedNirsPublisher<Software extends string> {
  readonly software: Software;
  readonly version: string;
  readonly descriptor: Readonly<
    Omit<LslDescriptor, "channels" | "metadata">
  > & {
    readonly channels: readonly Readonly<LslDescriptor["channels"][number]>[];
    readonly metadata: Readonly<LslDescriptor["metadata"]>;
  };
}
export interface ObservedNirsConfig<Software extends string> extends Omit<
  NirsConfig,
  "vendor"
> {
  readonly publisher?: ObservedNirsPublisher<Software>;
}
export type ObservedNirsMappedConfig<C, Spec extends ObservedNirsSpec> = Omit<
  C,
  "publisher" | "vendor"
> & {
  readonly vendor: Spec["vendor"];
  readonly publisher?: ObservedNirsPublisher<Spec["software"][number]>;
};
function text(v: unknown, max: number, empty = false): asserts v is string {
  if (
    typeof v !== "string" ||
    (!empty && !v.length) ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new TypeError("Invalid NIRS publisher text");
}
function publisher<Spec extends ObservedNirsSpec>(
  input: ObservedNirsPublisher<Spec["software"][number]>,
  uid: string,
  spec: Spec,
): ObservedNirsPublisher<Spec["software"][number]> {
  if (!input || !spec.software.includes(input.software))
    throw new TypeError("Invalid NIRS software");
  text(input.version, 128);
  const d = input.descriptor;
  if (
    !d ||
    d.kind !== "lsl" ||
    d.metadata?.uid !== uid ||
    !Array.isArray(d.channels) ||
    !d.channels.length ||
    d.channels.length > 4096
  )
    throw new TypeError("Invalid NIRS descriptor");
  text(d.id, 1024);
  text(d.name, 4096);
  text(d.clockId, 1024);
  text(d.metadata.sourceId, 4096, true);
  text(d.metadata.type, 4096, true);
  if (
    !Number.isFinite(d.sampleRateHz) ||
    d.sampleRateHz < 0 ||
    !Number.isSafeInteger(d.metadata.libraryVersion) ||
    d.metadata.libraryVersion < 0 ||
    d.metadata.libraryVersion > 1000000 ||
    ![
      "float32",
      "double64",
      "int8",
      "int16",
      "int32",
      "int64",
      "string",
    ].includes(d.metadata.format)
  )
    throw new TypeError("Invalid NIRS descriptor format/rate");
  const xml = d.metadata.xml;
  if (
    xml !== undefined &&
    (typeof xml !== "string" || xml.length > 131072 || xml.includes("\0"))
  )
    throw new TypeError("Invalid NIRS XML");
  let budget =
    d.id.length +
    d.name.length +
    d.clockId.length +
    d.metadata.sourceId.length +
    d.metadata.type.length +
    uid.length +
    (xml?.length ?? 0);
  const seen = new Set<string>(),
    channels = [];
  for (const c of d.channels) {
    text(c.key, 256);
    text(c.unit, 128, true);
    if (c.label !== undefined) text(c.label, 4096, true);
    if (seen.has(c.key)) throw new TypeError("Duplicate NIRS channel");
    seen.add(c.key);
    budget += c.key.length + c.unit.length + (c.label?.length ?? 0);
    if (budget > 131072)
      throw new RangeError("NIRS descriptor text budget exceeded");
    channels.push(
      Object.freeze({
        key: c.key,
        unit: c.unit,
        ...(c.label === undefined ? {} : { label: c.label }),
      }),
    );
  }
  if (budget > 131072)
    throw new RangeError("NIRS descriptor text budget exceeded");
  return Object.freeze({
    software: input.software,
    version: input.version,
    descriptor: Object.freeze({
      id: d.id,
      kind: "lsl" as const,
      name: d.name,
      sampleRateHz: d.sampleRateHz,
      clockId: d.clockId,
      channels: Object.freeze(channels),
      metadata: Object.freeze({
        uid,
        sourceId: d.metadata.sourceId,
        type: d.metadata.type,
        format: d.metadata.format,
        libraryVersion: d.metadata.libraryVersion,
        ...(xml === undefined ? {} : { xml }),
      }),
    }),
  });
}
/** Snapshot explicit semantics and optional observed publisher pins. Descriptor
 * lists/text are bounded before copying; XML stays opaque. Unknown quantities,
 * units, zeros, NaN and status are not repaired or interpreted by label. */
export function observedNirsConfig<
  const Spec extends ObservedNirsSpec,
  const C extends ObservedNirsConfig<Spec["software"][number]>,
>(input: C, spec: Spec): Readonly<ObservedNirsMappedConfig<C, Spec>> {
  const observed =
    input.publisher === undefined
      ? undefined
      : publisher(input.publisher, input.uid, spec);
  const { publisher: _ignored, ...base } = input;
  const config = validateNirsConfig({ ...base, vendor: spec.vendor });
  if (observed) {
    const keys = new Map(observed.descriptor.channels.map((c) => [c.key, c]));
    for (const ch of config.channels)
      if (keys.get(ch.key)?.unit !== ch.unit)
        throw new TypeError("NIRS channel/unit not in observed publisher");
  }
  return validateNirsConfig({
    ...config,
    ...(observed === undefined ? {} : { publisher: observed }),
  }) as Readonly<ObservedNirsMappedConfig<C, Spec>>;
}
function checkPublisher(
  expected: Readonly<LslDescriptor>,
  actual: Readonly<LslDescriptor>,
): void {
  if (
    expected.id !== actual.id ||
    expected.name !== actual.name ||
    expected.clockId !== actual.clockId ||
    expected.sampleRateHz !== actual.sampleRateHz ||
    expected.channels.length !== actual.channels.length ||
    ["uid", "sourceId", "type", "format", "libraryVersion", "xml"].some(
      (k) =>
        expected.metadata[k as keyof LslDescriptor["metadata"]] !==
        actual.metadata[k as keyof LslDescriptor["metadata"]],
    ) ||
    expected.channels.some((c, i) => {
      const a = actual.channels[i];
      return !a || c.key !== a.key || c.unit !== a.unit || c.label !== a.label;
    })
  )
    throw new TypeError("NIRS publisher differs from observed snapshot");
}
/** Shared observed-LSL factory used by family-owned facades. Optional publisher pins
 * check all labels/units,XML,name,rate,format and native clock during owned setup;
 * mismatch closes before waveform reads. Concrete native methods remain on
 * .api.connection();raw retains unselected channels. No vendor app,BLE decoder,
 * geometry inference or firmware attestation is supplied by this profile. */
export function observedNirsDevice<
  const Spec extends ObservedNirsSpec,
  const C extends ObservedNirsConfig<Spec["software"][number]>,
  Input,
  Connection extends NirsLslConnection,
>(config: C, options: NirsDeviceOptions<Input, Connection>, spec: Spec) {
  const snapshot = observedNirsConfig(config, spec),
    custom = options.validateDescriptor;
  if (custom !== undefined && typeof custom !== "function")
    throw new TypeError("Invalid NIRS descriptor validator");
  return nirsDevice(snapshot, {
    ...options,
    validateDescriptor: async (d) => {
      if (snapshot.publisher) checkPublisher(snapshot.publisher.descriptor, d);
      await custom?.(d);
    },
  });
}
