import { createSource, type SourceIdentity } from "../../core/index.js";
import { pullDevice, type PullRoute } from "../../api/pull.js";
import {
  HealthImportError,
  importInteger,
  utf8Length,
  fileBytes,
  binaryFile,
  checkImportAbort,
  type BinaryFileSource,
} from "../../files/binary.js";
import { parseBoundedJson, type LosslessJsonValue } from "../../files/json.js";
import {
  createOwnedFileSession,
  type OwnedFileInput,
} from "../../files/owned-input.js";

export type ResmedIdentificationKind = "json" | "tgt";
export type ResmedIdentificationText =
  | { readonly state: "absent"; readonly value: null }
  | {
      readonly state: "invalid-type";
      readonly value: null;
      readonly rawValue: LosslessJsonValue;
    }
  | {
      readonly state: "present";
      readonly value: string;
      readonly rawValue: string;
    };
export interface ResmedIdentificationReported {
  /** Reported by file, not an authenticated physical serial or host/device ownership pin. */ readonly serialNumber: ResmedIdentificationText;
  /** Original string, including leading zeros; numeric JSON fields are not converted to identifiers. */ readonly productCode: ResmedIdentificationText;
  /** Original spelling; no underscores/parentheses/S9 prefix or machine-family inference. */ readonly productName: ResmedIdentificationText;
}
export interface ResmedIdentificationProduct {
  /** Expected string; other native JSON types are retained and reported invalid-type. */ readonly SerialNumber?: LosslessJsonValue;
  readonly ProductCode?: LosslessJsonValue;
  readonly ProductName?: LosslessJsonValue;
  readonly [key: string]: LosslessJsonValue | undefined;
}
interface IdentificationBase {
  readonly kind: "resmed-identification";
  readonly raw: Uint8Array;
  /** Entire strict UTF8 source, preserving BOM, whitespace, line endings and numeric/escaped spellings. */ readonly sourceText: string;
  readonly recognized: boolean;
  readonly reported: ResmedIdentificationReported;
  readonly identity: "reported-file-fields-not-authenticated";
}
export interface ResmedJsonIdentification extends IdentificationBase {
  readonly format: "json";
  readonly document: LosslessJsonValue;
  /** Exact FlowGenerator.IdentificationProfiles.Product object or null; unknown fields retained. */ readonly product: ResmedIdentificationProduct | null;
}
export type ResmedIdentificationLine = {
  readonly lineNumber: number;
  readonly text: string;
  readonly ending: "lf" | "crlf" | "cr" | "none";
} & (
  | { readonly kind: "entry"; readonly key: string; readonly value: string }
  | { readonly kind: "blank" | "unrecognized" }
);
export interface ResmedTgtIdentification extends IdentificationBase {
  readonly format: "tgt";
  readonly lines: readonly ResmedIdentificationLine[];
  /** Original ordered declarations, including duplicates; original text stays in lines/raw. */ readonly entries: readonly Extract<
    ResmedIdentificationLine,
    { kind: "entry" }
  >[];
  /** Null-prototype, exact case-sensitive keys, last declaration wins, including unknown keys. */ readonly fields: Readonly<
    Record<string, string>
  >;
  readonly duplicateKeys: readonly string[];
}
export type ResmedIdentification =
  ResmedJsonIdentification | ResmedTgtIdentification;
export type ResmedIdentificationFor<K extends ResmedIdentificationKind> =
  K extends "json" ? ResmedJsonIdentification : ResmedTgtIdentification;
export interface ResmedIdentificationOptions {
  /** Default1MiB,hard16MiB; checked before loading a native file. */ readonly maxBytes?: number;
  /** JSON values+keys,default16384,hard131072. Unsafe lexical integers retained as bigint. */ readonly maxValues?: number;
  /** Default32,hard128, including unrecognized JSON fields. */ readonly maxDepth?: number;
  /** TGT default16384,hard131072 source lines. */ readonly maxLines?: number;
  /** TGT default64KiB,hard1MiB UTF8 bytes per line. */ readonly maxLineBytes?: number;
}
const settings = (o: ResmedIdentificationOptions) => ({
  maxBytes: importInteger(o.maxBytes ?? 1048576, 1, 16777216),
  maxValues: importInteger(o.maxValues ?? 16384, 1, 131072),
  maxDepth: importInteger(o.maxDepth ?? 32, 1, 128),
  maxLines: importInteger(o.maxLines ?? 16384, 1, 131072),
  maxLineBytes: importInteger(o.maxLineBytes ?? 65536, 1, 1048576),
});
const object = (
  v: LosslessJsonValue | undefined,
): v is Readonly<Record<string, LosslessJsonValue>> =>
  !!v && typeof v === "object" && !Array.isArray(v);
function field(
  fields: Readonly<Record<string, LosslessJsonValue | undefined>>,
  key: string,
): ResmedIdentificationText {
  if (!Object.hasOwn(fields, key)) return { state: "absent", value: null };
  const rawValue = fields[key]!;
  return typeof rawValue === "string"
    ? { state: "present", value: rawValue, rawValue }
    : { state: "invalid-type", value: null, rawValue };
}
function parseOwned(
  kind: ResmedIdentificationKind,
  raw: Uint8Array,
  o: ReturnType<typeof settings>,
): ResmedIdentification {
  if (!["json", "tgt"].includes(kind)) throw new HealthImportError("input");
  if (raw.length < 1 || raw.length > o.maxBytes)
    throw new HealthImportError("capacity");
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
      : sourceText,
    base = {
      kind: "resmed-identification" as const,
      raw,
      sourceText,
      identity: "reported-file-fields-not-authenticated" as const,
    };
  if (kind === "json") {
    const document = parseBoundedJson(
        text,
        o.maxValues,
        o.maxDepth,
        (code) => new HealthImportError(code),
        { unsafeIntegers: "bigint" },
      ),
      flow = object(document) ? document.FlowGenerator : undefined,
      profiles = object(flow) ? flow.IdentificationProfiles : undefined,
      product =
        object(profiles) && object(profiles.Product) ? profiles.Product : null,
      fields = product ?? Object.create(null);
    return {
      ...base,
      format: "json",
      document,
      product,
      recognized: !!product,
      reported: {
        serialNumber: field(fields, "SerialNumber"),
        productCode: field(fields, "ProductCode"),
        productName: field(fields, "ProductName"),
      },
    };
  }
  const lines: ResmedIdentificationLine[] = [],
    entries: Extract<ResmedIdentificationLine, { kind: "entry" }>[] = [],
    fields: Record<string, string> = Object.create(null),
    duplicates = new Set<string>();
  let start = 0;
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
              : "cr",
      trimmed = line.replace(/^[ \t\v\f]+|[ \t\v\f]+$/g, ""),
      match = /^#([^\s#]+)(?: (.*))?$/.exec(trimmed),
      info = { lineNumber: lines.length + 1, text: line, ending } as const;
    if (match) {
      const entry = {
        ...info,
        kind: "entry" as const,
        key: match[1],
        value: match[2] ?? "",
      };
      if (Object.hasOwn(fields, entry.key)) duplicates.add(entry.key);
      fields[entry.key] = entry.value;
      lines.push(entry);
      entries.push(entry);
    } else lines.push({ ...info, kind: trimmed ? "unrecognized" : "blank" });
    if (ending === "crlf") at++;
    start = at + 1;
  }
  return {
    ...base,
    format: "tgt",
    lines,
    entries,
    fields: Object.freeze(fields),
    duplicateKeys: Object.freeze([...duplicates]),
    recognized: ["SRN", "PCD", "PNA"].some((k) => Object.hasOwn(fields, k)),
    reported: {
      serialNumber: field(fields, "SRN"),
      productCode: field(fields, "PCD"),
      productName: field(fields, "PNA"),
    },
  };
}
/** Independent explicit JSON/TGT identification reader; no model guessing, label repair, account lookup or patient assignment. */
export function readResmedIdentification<
  const K extends ResmedIdentificationKind,
>(
  kind: K,
  input: Uint8Array | string,
  options: ResmedIdentificationOptions = {},
): ResmedIdentificationFor<K> {
  const o = settings(options);
  let raw: Uint8Array;
  if (typeof input === "string") {
    if (utf8Length(input) > o.maxBytes) throw new HealthImportError("capacity");
    raw = new TextEncoder().encode(input);
  } else {
    if (
      !(input instanceof Uint8Array) ||
      !(input.buffer instanceof ArrayBuffer)
    )
      throw new HealthImportError("input");
    if (input.length > o.maxBytes) throw new HealthImportError("capacity");
    raw = new Uint8Array(input);
  }
  return parseOwned(kind, raw, o) as ResmedIdentificationFor<K>;
}
export interface ResmedIdentificationReadOptions extends ResmedIdentificationOptions {
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  readonly signal?: AbortSignal;
}
export interface ResmedIdentificationDeviceOptions<
  Input = undefined,
> extends ResmedIdentificationOptions {
  readonly source: SourceIdentity;
  readonly open: (
    input: Input,
    signal: AbortSignal,
  ) => OwnedFileInput | Promise<OwnedFileInput>;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
}
export interface ResmedIdentificationReading<
  D extends ResmedIdentification = ResmedIdentification,
> {
  readonly source: SourceIdentity;
  readonly data: D;
  readonly close: { readonly forced: boolean };
  readonly complete: boolean;
}
/** Internal one-shot native loader over the same owner used by EDF. Parsing does not change the host's user/device assignment. */
export async function loadResmedIdentification<
  const K extends ResmedIdentificationKind,
  Input,
>(
  kind: K,
  input: Input,
  inputOptions: ResmedIdentificationDeviceOptions<Input>,
  signal: AbortSignal,
): Promise<ResmedIdentificationReading<ResmedIdentificationFor<K>>> {
  const options = {
      ...inputOptions,
      source: createSource(inputOptions.source),
    },
    o = settings(options);
  if (!["json", "tgt"].includes(kind) || options.source.transport !== "file")
    throw new HealthImportError("input");
  const session = createOwnedFileSession(
    input,
    {
      open: options.open,
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs,
      initialize: async (native, life) => {
        checkImportAbort(life);
        const size =
          native instanceof Uint8Array ? native.byteLength : native?.size;
        importInteger(size, 1, o.maxBytes);
        let raw: Uint8Array;
        if (native instanceof Uint8Array) {
          if (!(native.buffer instanceof ArrayBuffer))
            throw new HealthImportError("input");
          raw = new Uint8Array(native);
        } else {
          const source =
            typeof Blob !== "undefined" && native instanceof Blob
              ? binaryFile(native)
              : (native as BinaryFileSource);
          if (!source || typeof source.read !== "function")
            throw new HealthImportError("input");
          raw = await fileBytes(source, 0, size, life);
        }
        checkImportAbort(life);
        return parseOwned(kind, raw, o);
      },
    },
    signal,
  );
  let data: ResmedIdentification;
  try {
    await session.ready;
    data = session.state();
  } catch (error) {
    await session.close();
    throw error;
  }
  const close = await session.close();
  return {
    source: options.source,
    data: data as ResmedIdentificationFor<K>,
    close,
    complete: !close.forced,
  };
}
export interface ResmedIdentificationConnection<
  D extends ResmedIdentification = ResmedIdentification,
> {
  readonly closed: boolean;
  readonly reading: ResmedIdentificationReading<D>;
  metadata(): D;
  close(): Promise<void>;
}
/** Finite getProfile() and one shared native .api; one bounded load/acknowledged close before readiness, no automatic fallback or polling. */
export function resmedIdentificationDevice<
  const K extends ResmedIdentificationKind,
  Input = undefined,
>(kind: K, inputOptions: ResmedIdentificationDeviceOptions<Input>) {
  const options = {
    ...inputOptions,
    source: createSource(inputOptions.source),
  };
  settings(options);
  if (
    !["json", "tgt"].includes(kind) ||
    options.source.transport !== "file" ||
    typeof options.open !== "function"
  )
    throw new HealthImportError("input");
  const routes = {
    profile: {
      read: async (
        c: ResmedIdentificationConnection<ResmedIdentificationFor<K>>,
      ) => c.reading,
      select: (
        r: ResmedIdentificationReading<ResmedIdentificationFor<K>>,
      ): ResmedIdentificationFor<K> => r.data,
    },
  } satisfies {
    profile: PullRoute<
      ResmedIdentificationConnection<ResmedIdentificationFor<K>>,
      ResmedIdentificationReading<ResmedIdentificationFor<K>>
    >;
  };
  return pullDevice<
    Input,
    ResmedIdentificationConnection<ResmedIdentificationFor<K>>,
    ResmedIdentificationReading<ResmedIdentificationFor<K>>,
    typeof routes
  >({
    id: "resmed:identification:" + kind,
    transport: "file",
    routes,
    isDone: () => true,
    connect: async (input, signal) => {
      const reading = await loadResmedIdentification(
        kind,
        input,
        options,
        signal,
      );
      if (!reading.complete) throw new HealthImportError("input");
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
