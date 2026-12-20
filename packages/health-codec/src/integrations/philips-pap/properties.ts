import { createSource, type SourceIdentity } from "../../core/index.js";
import { pullDevice } from "../../api/pull.js";
import {
  createOwnedFileSession,
  type OwnedFileInput,
} from "../../files/owned-input.js";
import {
  HealthImportError,
  importInteger,
  utf8Length,
  binaryFile,
  fileBytes,
  checkImportAbort,
  type BinaryFileSource,
} from "../../files/binary.js";

export interface PhilipsPropertiesOptions {
  /** Default1MiB,hard16MiB,checked before copying or loading. Plaintext strict UTF8 only;PROP.BIN is not supported. */
  readonly maxBytes?: number;
  /** Default16384,hard131072 physical lines,including the uninterpreted suffix after a malformed line. */
  readonly maxLines?: number;
  /** Default64KiB,hard1MiB UTF8 bytes per physical line. */
  readonly maxLineBytes?: number;
}
export type PhilipsPropertiesLine = {
  readonly lineNumber: number;
  readonly text: string;
  readonly ending: "lf" | "crlf" | "cr" | "none";
} & (
  | {
      readonly kind: "entry";
      readonly key: string;
      readonly canonicalKey: string;
      readonly value: string;
    }
  | { readonly kind: "malformed" | "unparsed" }
);
export type PhilipsPropertiesEntry = Extract<
  PhilipsPropertiesLine,
  { kind: "entry" }
>;
/** Duplicate declarations remain visible even when identical. Conflicting values have no preferred identity value. */
export interface PhilipsReportedProperty {
  readonly state: "absent" | "single" | "repeated-identical" | "conflicting";
  readonly value: string | null;
  readonly values: readonly string[];
  readonly entryIndices: readonly number[];
}
export interface PhilipsReportedByte extends PhilipsReportedProperty {
  /** Explicit decimal unsigned8 or source-documented Family xPAP=0/Ventilator=3. Null for absent/conflicting/invalid values. */
  readonly number: number | null;
}
export interface PhilipsProperties {
  readonly kind: "philips-prs1-properties";
  readonly format: "plaintext-utf8";
  readonly identity: "reported-file-fields-not-authenticated";
  readonly raw: Uint8Array;
  /** Exact UTF8 including optional BOM and original line endings. Nothing is trimmed or rewritten. */
  readonly sourceText: string;
  readonly lines: readonly PhilipsPropertiesLine[];
  /** Only the syntactically accepted prefix. Like the reference loader,stop at the first line without exactly one '='. */
  readonly entries: readonly PhilipsPropertiesEntry[];
  /** Null-prototype canonical-key dictionary,explicit last-declaration-wins,including unknown keys. Raw entries remain authoritative. */
  readonly fields: Readonly<Record<string, string>>;
  readonly duplicateKeys: readonly string[];
  readonly stoppedAtLine: number | null;
  readonly syntaxComplete: boolean;
  readonly recognized: boolean;
  readonly reported: {
    readonly serialNumber: PhilipsReportedProperty;
    readonly modelNumber: PhilipsReportedProperty;
    readonly productType: PhilipsReportedProperty;
    readonly dataFormat: PhilipsReportedProperty;
    readonly dataFormatVersion: PhilipsReportedProperty;
    readonly family: PhilipsReportedByte;
    readonly familyVersion: PhilipsReportedByte;
    readonly softwareVersion: PhilipsReportedProperty;
  };
}
// Public field-name facts from the pinned PRS1 loader;not a model/support lookup.
const aliases: Readonly<Record<string, string>> = Object.freeze(
  Object.assign(Object.create(null), {
    SN: "SerialNumber",
    MN: "ModelNumber",
    PT: "ProductType",
    DF: "DataFormat",
    DFV: "DataFormatVersion",
    F: "Family",
    FV: "FamilyVersion",
    SV: "SoftwareVersion",
    FD: "FirstDate",
    LD: "LastDate",
    BK: "BasicKey",
    DK: "DetailsKey",
    EK: "ErrorKey",
    FN: "PatientFolderNum",
    PFN: "PatientFileNum",
    EFN: "EquipFileNum",
    DFN: "DFileNum",
    VC: "ValidCheck",
  }),
);
const limits = (o: PhilipsPropertiesOptions) => ({
  maxBytes: importInteger(o.maxBytes ?? 1048576, 1, 16777216),
  maxLines: importInteger(o.maxLines ?? 16384, 1, 131072),
  maxLineBytes: importInteger(o.maxLineBytes ?? 65536, 1, 1048576),
});
function parse(
  raw: Uint8Array,
  o: ReturnType<typeof limits>,
): PhilipsProperties {
  if (!raw.length) throw new HealthImportError("format");
  let sourceText: string;
  try {
    sourceText = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true,
    }).decode(raw);
  } catch {
    throw new HealthImportError("format");
  }
  const text = sourceText.startsWith("\ufeff")
    ? sourceText.slice(1)
    : sourceText;
  const lines: PhilipsPropertiesLine[] = [],
    entries: PhilipsPropertiesEntry[] = [],
    fields: Record<string, string> = Object.create(null),
    duplicates = new Set<string>(),
    byKey = new Map<string, { values: string[]; indices: number[] }>();
  let start = 0,
    stoppedAtLine: number | null = null;
  for (let at = 0; at <= text.length; at++) {
    if (at < text.length && text[at] !== "\r" && text[at] !== "\n") continue;
    if (at === text.length && start === at) break;
    if (lines.length >= o.maxLines) throw new HealthImportError("capacity");
    const line = text.slice(start, at);
    if (utf8Length(line) > o.maxLineBytes)
      throw new HealthImportError("capacity");
    const ending =
      at === text.length
        ? "none"
        : text[at] === "\n"
          ? "lf"
          : text[at + 1] === "\n"
            ? "crlf"
            : "cr";
    const base = { lineNumber: lines.length + 1, text: line, ending } as const;
    const split = line.indexOf("=");
    if (stoppedAtLine !== null)
      lines.push(Object.freeze({ ...base, kind: "unparsed" }));
    else if (split < 0 || line.indexOf("=", split + 1) >= 0) {
      stoppedAtLine = base.lineNumber;
      lines.push(Object.freeze({ ...base, kind: "malformed" }));
    } else {
      const key = line.slice(0, split),
        value = line.slice(split + 1),
        canonicalKey = aliases[key] ?? key;
      const entry = Object.freeze({
        ...base,
        kind: "entry" as const,
        key,
        canonicalKey,
        value,
      });
      if (Object.hasOwn(fields, canonicalKey)) duplicates.add(canonicalKey);
      fields[canonicalKey] = value;
      let values = byKey.get(canonicalKey);
      if (!values) {
        values = { values: [], indices: [] };
        byKey.set(canonicalKey, values);
      }
      values.values.push(value);
      values.indices.push(entries.length);
      lines.push(entry);
      entries.push(entry);
    }
    if (ending === "crlf") at++;
    start = at + 1;
  }
  function field(key: string): PhilipsReportedProperty {
    const found = byKey.get(key),
      values = Object.freeze(found?.values ?? []),
      entryIndices = Object.freeze(found?.indices ?? []);
    const state = !values.length
      ? "absent"
      : values.length === 1
        ? "single"
        : values.every((v) => v === values[0])
          ? "repeated-identical"
          : "conflicting";
    return Object.freeze({
      state,
      value: state === "absent" || state === "conflicting" ? null : values[0],
      values,
      entryIndices,
    });
  }
  function byte(key: string): PhilipsReportedByte {
    const f = field(key),
      v = f.value;
    const n =
      key === "Family" && v === "xPAP"
        ? 0
        : key === "Family" && v === "Ventilator"
          ? 3
          : v !== null && /^[0-9]{1,3}$/.test(v)
            ? Number(v)
            : null;
    return Object.freeze({ ...f, number: n !== null && n <= 255 ? n : null });
  }
  const reported = Object.freeze({
    serialNumber: field("SerialNumber"),
    modelNumber: field("ModelNumber"),
    productType: field("ProductType"),
    dataFormat: field("DataFormat"),
    dataFormatVersion: field("DataFormatVersion"),
    family: byte("Family"),
    familyVersion: byte("FamilyVersion"),
    softwareVersion: field("SoftwareVersion"),
  });
  return Object.freeze({
    kind: "philips-prs1-properties",
    format: "plaintext-utf8",
    identity: "reported-file-fields-not-authenticated",
    raw,
    sourceText,
    lines: Object.freeze(lines),
    entries: Object.freeze(entries),
    fields: Object.freeze(fields),
    duplicateKeys: Object.freeze([...duplicates]),
    stoppedAtLine,
    syntaxComplete: stoppedAtLine === null,
    recognized: Object.values(reported).some((f) => f.state !== "absent"),
    reported,
  });
}
/** Read selected plaintext properties;no BIN decryption,model lookup,identity assignment,stale backup fallback or calendar conversion. */
export function readPhilipsProperties(
  input: Uint8Array | string,
  options: PhilipsPropertiesOptions = {},
): PhilipsProperties {
  const o = limits(options);
  if (typeof input === "string") {
    if (utf8Length(input) > o.maxBytes) throw new HealthImportError("capacity");
    return parse(new TextEncoder().encode(input), o);
  }
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer))
    throw new HealthImportError("input");
  if (input.length > o.maxBytes) throw new HealthImportError("capacity");
  return parse(new Uint8Array(input), o);
}
export interface PhilipsPropertiesReadOptions extends PhilipsPropertiesOptions {
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
}
export interface PhilipsPropertiesDeviceOptions<
  Input = undefined,
> extends PhilipsPropertiesOptions {
  readonly source: SourceIdentity;
  readonly open: (
    input: Input,
    signal: AbortSignal,
  ) => OwnedFileInput | Promise<OwnedFileInput>;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
}
export interface PhilipsPropertiesReading {
  readonly source: Readonly<SourceIdentity>;
  readonly data: PhilipsProperties;
  readonly close: { readonly forced: boolean };
  /** Complete syntax plus acknowledged cleanup;not authenticated identity or vendor integrity. */
  readonly complete: boolean;
}
/** Bounded one-shot read with the canonical file owner's deadline,abort,late-open cleanup and close acknowledgement. */
export async function loadPhilipsProperties<Input>(
  input: Input,
  inputOptions: PhilipsPropertiesDeviceOptions<Input>,
  signal: AbortSignal,
): Promise<PhilipsPropertiesReading> {
  const options = {
      ...inputOptions,
      source: createSource(inputOptions.source),
    },
    o = limits(options);
  if (options.source.transport !== "file") throw new HealthImportError("input");
  const session = createOwnedFileSession(
    input,
    {
      open: options.open,
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs,
      initialize: async (native, life) => {
        checkImportAbort(life);
        const size = importInteger(
          native instanceof Uint8Array ? native.byteLength : native?.size,
          1,
          o.maxBytes,
        );
        if (native instanceof Uint8Array)
          return readPhilipsProperties(native, o);
        const src =
          typeof Blob !== "undefined" && native instanceof Blob
            ? binaryFile(native)
            : (native as BinaryFileSource);
        if (!src || typeof src.read !== "function")
          throw new HealthImportError("input");
        const source = { size, read: src.read.bind(src) };
        const bytes = await fileBytes(source, 0, size, life);
        return readPhilipsProperties(bytes, o);
      },
    },
    signal,
  );
  let data: PhilipsProperties;
  try {
    await session.ready;
    data = session.state();
  } catch (e) {
    await session.close();
    throw e;
  }
  const close = await session.close();
  return {
    source: options.source,
    data,
    close,
    complete: data.syntaxComplete && !close.forced,
  };
}
export interface PhilipsPropertiesConnection {
  readonly closed: boolean;
  readonly reading: PhilipsPropertiesReading;
  metadata(): PhilipsProperties;
  close(): Promise<void>;
}
/** Familiar finite getProfile/stream('profile'),native .api.connection().metadata(). Incomplete syntax/cleanup rejects readiness. */
export function philipsPropertiesDevice<Input = undefined>(
  inputOptions: PhilipsPropertiesDeviceOptions<Input>,
) {
  const options = {
    ...inputOptions,
    source: createSource(inputOptions.source),
  };
  limits(options);
  if (options.source.transport !== "file" || typeof options.open !== "function")
    throw new HealthImportError("input");
  const routes = {
    profile: {
      read: async (c: PhilipsPropertiesConnection) => c.reading,
      select: (r: PhilipsPropertiesReading) => r.data,
    },
  };
  return pullDevice<
    Input,
    PhilipsPropertiesConnection,
    PhilipsPropertiesReading,
    typeof routes
  >({
    id: "philips-prs1:properties",
    transport: "file",
    routes,
    isDone: () => true,
    connect: async (input, signal) => {
      const reading = await loadPhilipsProperties(input, options, signal);
      if (!reading.complete) throw new HealthImportError("format");
      let closed = false;
      return {
        reading,
        get closed() {
          return closed;
        },
        metadata: () => reading.data,
        async close() {
          closed = true;
        },
      };
    },
  });
}
