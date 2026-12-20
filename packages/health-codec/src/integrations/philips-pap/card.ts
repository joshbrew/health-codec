import {
  collectPhilipsSessions,
  preparePhilipsSessions,
  philipsSessionsDevice,
} from "./sessions.js";
import type {
  PhilipsSessionOptions,
  PhilipsSessionHost,
} from "./session-types.js";
import { createSource, type SourceIdentity } from "../../core/index.js";
import {
  HealthImportError,
  importInteger,
  utf8Length,
  checkImportAbort,
  fileBytes,
  binaryFile,
  type BinaryFileSource,
} from "../../files/binary.js";
import type { OwnedFileInput } from "../../files/owned-input.js";
import { connectPhilipsPrs1, philipsPrs1Device } from "./device.js";
import { prs1Selector } from "./selector.js";
import { philipsSignalsDevice } from "./signals.js";
import { philipsReportsDevice } from "./reports.js";
import { philipsEventsDevice } from "./events.js";
import type {
  PhilipsEventProfile,
  PhilipsEventDeviceOptions,
} from "./event-types.js";
import type {
  PhilipsReportKind,
  PhilipsReportProfileFor,
  PhilipsReportDeviceOptions,
} from "./report-types.js";
import type {
  PhilipsSignalKind,
  PhilipsSignalProfile,
  PhilipsSignalDeviceOptions,
} from "./signal-types.js";
import {
  loadPhilipsProperties,
  philipsPropertiesDevice,
  type PhilipsPropertiesReadOptions,
  type PhilipsPropertiesDeviceOptions,
} from "./properties.js";
import type {
  PhilipsPrs1Selector,
  PhilipsPrs1DeviceOptions,
  PhilipsPrs1Metadata,
} from "./types.js";

export interface PhilipsCardFile {
  /** Host-selected relative path,forward slashes only. Never interpreted as a filesystem path. */
  readonly path: string;
  readonly size: number;
  /** Exclusive selected file;close resolves only after native cleanup acknowledges. */
  readonly open: (
    signal: AbortSignal,
  ) => OwnedFileInput | Promise<OwnedFileInput>;
}
export interface PhilipsCardOptions {
  readonly source: SourceIdentity;
  /** Explicit outer folder removed from every path. No automatic disk scan/root selection. */
  readonly rootPrefix?: string;
  /** Default10000,hard100000. */ readonly maxFiles?: number;
  /** Default512,hard4096 UTF8 bytes;at most64 segments,255bytes/segment. */ readonly maxPathBytes?: number;
  /** Default64GiB,hard2^48 bytes. */ readonly maxTotalBytes?: number;
  /** Default8GiB,hardMAX_SAFE_INTEGER. */ readonly maxFileBytes?: number;
}
export type PhilipsCardKind =
  | "properties-text"
  | "properties-backup"
  | "properties-encrypted"
  | "prs1-chunks"
  | "encrypted-chunks"
  | "unknown";
export interface PhilipsCardItem {
  readonly path: string;
  readonly size: number;
  readonly availability: "present" | "empty";
  /** Filename/layout candidate only;does not assert file contents,model support or cryptographic integrity. */
  readonly kind: PhilipsCardKind;
  readonly machinePath?: string;
  readonly patientDirectory?: string;
  readonly extension?: number;
  /** Lexical filename stem only;properties.txt uses decimal names,PROP.TXT/PROP.BIN hexadecimal in the reference.
   * Neither interpretation authenticates the session;one file may contain different session IDs. */
  readonly filenameSession?: string;
  /** Explicit candidates only. An empty TXT does not trigger fallback or hide a malformed primary. */
  readonly backupCandidates?: readonly string[];
}
export interface PhilipsCardMachine {
  readonly path: string;
  readonly association: "same-selected-directory-only";
  readonly properties: readonly PhilipsCardItem[];
  readonly recordings: readonly PhilipsCardItem[];
}
export interface PhilipsCardInspectOptions extends Omit<
  PhilipsPrs1DeviceOptions<undefined>,
  "source" | "open"
> {
  readonly signal?: AbortSignal;
}
export interface PhilipsCardInspection {
  readonly file: PhilipsCardItem;
  readonly source: Readonly<SourceIdentity>;
  /** Header only;no payload CRC/body read. Filename extension is an enforced selector,but filename session is not. */
  readonly metadata: PhilipsPrs1Metadata;
  readonly filenameFirstSession:
    "same-numeric-value" | "different-numeric-value" | "unresolved";
  /** Explicitly caller-selected radix;there is no automatic properties-file choice or root/device reassignment. */
  readonly filenameRadix: 10 | 16 | null;
  readonly close: { readonly forced: boolean };
}
function relative(value: string, max: number): string {
  if (
    typeof value !== "string" ||
    !value.length ||
    utf8Length(value) > max ||
    /[\x00-\x1f\x7f\\:"<>|?*]/.test(value) ||
    value.startsWith("/")
  )
    throw new HealthImportError("input");
  const parts = value.split("/");
  if (
    parts.length > 64 ||
    parts.some(
      (p) =>
        !p ||
        p === "." ||
        p === ".." ||
        p.endsWith(".") ||
        p.endsWith(" ") ||
        utf8Length(p) > 255,
    )
  )
    throw new HealthImportError("input");
  return value;
}
function classify(path: string, size: number): PhilipsCardItem {
  const base = {
    path,
    size,
    availability: size ? ("present" as const) : ("empty" as const),
  };
  const props = /^(?:(.*)\/)?(properties|prop)\.(txt|bak|bin)$/i.exec(path);
  if (
    props &&
    (props[3].toLowerCase() !== "bin" || props[2].toLowerCase() === "prop")
  ) {
    const suffix = props[3].toLowerCase();
    return Object.freeze({
      ...base,
      kind:
        suffix === "bin"
          ? "properties-encrypted"
          : suffix === "bak"
            ? "properties-backup"
            : "properties-text",
      machinePath: props[1] ?? "",
    });
  }
  const chunk =
    /^(?:(.*)\/)?(p[0-9]+)\/([0-9a-f]+)\.([0-9]{3}|b[0-9]{2})$/i.exec(path);
  const encrypted = chunk?.[4].toLowerCase().startsWith("b") ?? false;
  const extension = chunk
    ? Number(encrypted ? chunk[4].slice(1) : chunk[4])
    : NaN;
  if (chunk && extension <= 255)
    return Object.freeze({
      ...base,
      kind: encrypted ? "encrypted-chunks" : "prs1-chunks",
      machinePath: chunk[1] ?? "",
      patientDirectory: chunk[2],
      filenameSession: chunk[3],
      extension,
    });
  return Object.freeze({ ...base, kind: "unknown" });
}
/** Metadata-only index of host-selected card/export handles. Exact paths,independent file leases and canonical parser/owner;
 * no filesystem scan,backup preference,properties-to-owner assignment,session merge,body inference or DS2 decryption.
 */
export function createPhilipsCard(
  input: readonly PhilipsCardFile[],
  configuration: PhilipsCardOptions,
) {
  const options = { ...configuration },
    source = createSource(options.source);
  if (source.transport !== "file") throw new HealthImportError("input");
  const maxFiles = importInteger(options.maxFiles ?? 10000, 1, 100000),
    maxPath = importInteger(options.maxPathBytes ?? 512, 32, 4096),
    maxTotal = importInteger(
      options.maxTotalBytes ?? 64 * 1024 ** 3,
      1,
      2 ** 48,
    ),
    maxFile = importInteger(
      options.maxFileBytes ?? 8 * 1024 ** 3,
      1,
      Number.MAX_SAFE_INTEGER,
    );
  if (!Array.isArray(input) || input.length > maxFiles)
    throw new HealthImportError("capacity");
  const prefix =
    options.rootPrefix === undefined
      ? ""
      : relative(options.rootPrefix, maxPath) + "/";
  const entries = new Map<
      string,
      { item: PhilipsCardItem; open: PhilipsCardFile["open"] }
    >(),
    folded = new Map<string, string>();
  let totalBytes = 0;
  for (const file of input) {
    if (!file || typeof file.open !== "function")
      throw new HealthImportError("input");
    const original = relative(file.path, maxPath);
    if (prefix && !original.startsWith(prefix))
      throw new HealthImportError("input");
    const path = relative(original.slice(prefix.length), maxPath),
      key = path.toLowerCase();
    if (folded.has(key)) throw new HealthImportError("input");
    folded.set(key, path);
    const size = importInteger(file.size, 0, maxFile);
    totalBytes += size;
    if (!Number.isSafeInteger(totalBytes) || totalBytes > maxTotal)
      throw new HealthImportError("capacity");
    entries.set(path, {
      item: classify(path, size),
      open: file.open.bind(file),
    });
  }
  for (const entry of entries.values()) {
    if (entry.item.kind !== "properties-text") continue;
    const candidate = entry.item.path.slice(0, -3) + "bak";
    const exact = folded.get(candidate.toLowerCase());
    entry.item = Object.freeze({
      ...entry.item,
      backupCandidates: Object.freeze(exact === undefined ? [] : [exact]),
    });
  }
  const inventory = Object.freeze(
    [...entries.values()]
      .map((e) => e.item)
      .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)),
  );
  const grouped = new Map<
    string,
    {
      path: string;
      properties: PhilipsCardItem[];
      recordings: PhilipsCardItem[];
    }
  >();
  for (const item of inventory) {
    if (item.machinePath === undefined) continue;
    const key = item.machinePath.toLowerCase();
    if (!grouped.has(key))
      grouped.set(key, {
        path: item.machinePath,
        properties: [],
        recordings: [],
      });
    const g = grouped.get(key)!;
    if (item.kind.startsWith("properties-")) g.properties.push(item);
    else g.recordings.push(item);
  }
  const machines: readonly PhilipsCardMachine[] = Object.freeze(
    [...grouped.values()].map((g) =>
      Object.freeze({
        ...g,
        association: "same-selected-directory-only" as const,
        properties: Object.freeze(g.properties),
        recordings: Object.freeze(g.recordings),
      }),
    ),
  );
  const leases = new Set<string>();
  function selected(path: string) {
    const file = entries.get(path);
    if (!file || !file.item.size) throw new HealthImportError("input");
    return file;
  }
  const sourceFor = (path: string) =>
    createSource({
      ...source,
      connectionId: JSON.stringify([source.connectionId, path]),
    });
  function opener(file: ReturnType<typeof selected>, headerOnly = false) {
    return async (
      _input: undefined,
      signal: AbortSignal,
    ): Promise<OwnedFileInput> => {
      checkImportAbort(signal);
      if (leases.has(file.item.path)) throw new HealthImportError("input");
      leases.add(file.item.path);
      let owned: OwnedFileInput | undefined, closing: Promise<void> | undefined;
      const close = () =>
        (closing ??= Promise.resolve().then(async () => {
          const receipt = await owned?.close?.();
          if (
            receipt &&
            typeof receipt === "object" &&
            "forced" in receipt &&
            receipt.forced !== false
          )
            throw new HealthImportError("input");
          leases.delete(file.item.path);
        }));
      try {
        owned = await file.open(signal);
        if (
          !owned ||
          !("input" in owned) ||
          (owned.close !== undefined && typeof owned.close !== "function")
        )
          throw new HealthImportError("input");
        const native = owned.input,
          size =
            native instanceof Uint8Array ? native.byteLength : native?.size;
        if (size !== file.item.size) throw new HealthImportError("format");
        let input = native;
        if (headerOnly) {
          // Avoid an entire in-memory recording snapshot for first-header inspection.
          let range: BinaryFileSource;
          if (native instanceof Uint8Array) {
            if (!(native.buffer instanceof ArrayBuffer))
              throw new HealthImportError("input");
            range = {
              size,
              async read(offset, length, life) {
                checkImportAbort(life);
                return new Uint8Array(native.subarray(offset, offset + length));
              },
            };
          } else
            range =
              typeof Blob !== "undefined" && native instanceof Blob
                ? binaryFile(native)
                : (native as BinaryFileSource);
          if (!range || typeof range.read !== "function")
            throw new HealthImportError("input");
          const read = range.read.bind(range);
          input = {
            size,
            read: (offset, length, life) =>
              fileBytes({ size, read }, offset, length, life),
          };
        }
        return { input, close };
      } catch (e) {
        if (owned && typeof owned.close === "function") await close();
        else if (!owned || owned.close === undefined)
          leases.delete(file.item.path);
        throw e instanceof HealthImportError
          ? e
          : new HealthImportError("input");
      }
    };
  }
  function propertiesFile(path: string, maxBytes = 1048576) {
    const file = selected(path);
    if (
      file.item.kind !== "properties-text" &&
      file.item.kind !== "properties-backup"
    )
      throw new HealthImportError("unsupported");
    importInteger(maxBytes, 1, 16777216);
    if (file.item.size > maxBytes) throw new HealthImportError("capacity");
    return file;
  }
  function recording<const S extends PhilipsPrs1Selector>(
    path: string,
    settings: Omit<PhilipsPrs1DeviceOptions<undefined, S>, "source" | "open">,
  ) {
    const file = selected(path);
    if (file.item.kind !== "prs1-chunks")
      throw new HealthImportError("unsupported");
    const pins = prs1Selector(settings.expected);
    if (pins.extension !== undefined && pins.extension !== file.item.extension)
      throw new HealthImportError("input");
    return {
      file,
      expected: {
        ...pins,
        extension: file.item.extension!,
      } as S & { readonly extension: number },
    };
  }
  const sessionHost: PhilipsSessionHost = Object.freeze({
    source,
    inventory,
    sourceFor,
    open: async (path: string, signal: AbortSignal) => {
      const { file } = recording(path, {});
      return opener(file)(undefined, signal);
    },
  });
  return Object.freeze({
    /** Explicit selected anchors/details,strict all-chunk CRC/EOF/cleanup and native-header/time evidence. No implicit scan,owner assignment or filename-ID joins. */
    sessions(settings: PhilipsSessionOptions) {
      return collectPhilipsSessions(sessionHost, settings);
    },
    /** Familiar finite getProfile/native api,with paths and common-clock assertion pinned at registration for worker/HTTP use. */
    sessionsDevice(settings: Omit<PhilipsSessionOptions, "signal">) {
      const pinned = preparePhilipsSessions(sessionHost, settings).input;
      if (Object.hasOwn(settings, "signal"))
        throw new HealthImportError("input");
      return philipsSessionsDevice({
        source,
        load: (signal) =>
          collectPhilipsSessions(sessionHost, { ...pinned, signal }),
      });
    },
    source,
    inventory,
    machines,
    totalBytes,
    /** Exact selected .002 native event profile;no automatic properties/session or clinical code-system lookup. */
    eventsDevice<
      const P extends PhilipsEventProfile,
      const S extends PhilipsPrs1Selector = {},
    >(
      path: string,
      profile: P,
      settings: Omit<
        PhilipsEventDeviceOptions<undefined, S>,
        "source" | "open"
      > = {},
    ) {
      const { file, expected } = recording(path, settings);
      return philipsEventsDevice(profile, {
        ...settings,
        expected,
        source: sourceFor(path),
        open: opener(file),
      });
    },
    /** Exact .000/.001 selected report;reported settings do not acquire physiological getter aliases. */
    reportsDevice<
      const K extends PhilipsReportKind,
      const P extends PhilipsReportProfileFor<K>,
      const S extends PhilipsPrs1Selector = {},
    >(
      path: string,
      kind: K,
      profile: P,
      settings: Omit<
        PhilipsReportDeviceOptions<undefined, S>,
        "source" | "open"
      > = {},
    ) {
      const { file, expected } = recording(path, settings);
      return philipsReportsDevice(kind, profile, {
        ...settings,
        expected,
        source: sourceFor(path),
        open: opener(file),
      });
    },
    /** Exact selected plaintext TXT/BAK only. Malformed prefix and forced cleanup are returned with complete:false. */
    async properties(
      path: string,
      settings: PhilipsPropertiesReadOptions = {},
    ) {
      const pinned = { ...settings },
        file = propertiesFile(path, pinned.maxBytes);
      return {
        file: file.item,
        ...(await loadPhilipsProperties(
          undefined,
          { ...pinned, source: sourceFor(path), open: opener(file) },
          pinned.signal ?? new AbortController().signal,
        )),
      };
    },
    /** Same properties through common getProfile(),with host-pinned path and no remote path access. */
    propertiesDevice(
      path: string,
      settings: Omit<PhilipsPropertiesDeviceOptions, "source" | "open"> = {},
    ) {
      const file = propertiesFile(path, settings.maxBytes);
      return philipsPropertiesDevice({
        ...settings,
        source: sourceFor(path),
        open: opener(file),
      });
    },
    /** One header-only inspection;caller may explicitly choose decimal/hex filename comparison. No properties/body reads. */
    async inspect(
      path: string,
      settings: PhilipsCardInspectOptions & {
        readonly filenameRadix?: 10 | 16;
      } = {},
    ): Promise<PhilipsCardInspection> {
      const pinned = { ...settings, expected: prs1Selector(settings.expected) },
        { file, expected } = recording(path, pinned);
      const radix = pinned.filenameRadix ?? null;
      if (radix !== null && radix !== 10 && radix !== 16)
        throw new HealthImportError("input");
      const fileSource = sourceFor(path),
        connection = connectPhilipsPrs1(
          undefined,
          { ...pinned, expected, source: fileSource, open: opener(file, true) },
          pinned.signal ?? new AbortController().signal,
        );
      let metadata: PhilipsPrs1Metadata;
      try {
        await connection.ready;
        metadata = connection.metadata();
      } catch (e) {
        await connection.close();
        throw e;
      }
      const close = await connection.close(),
        stem = file.item.filenameSession!,
        syntax = radix === 10 ? /^[0-9]{1,10}$/ : /^[0-9a-f]{1,8}$/i;
      const value =
        radix !== null && syntax.test(stem) ? parseInt(stem, radix) : NaN;
      const filenameFirstSession =
        Number.isSafeInteger(value) &&
        value <= 0xffffffff &&
        metadata.firstHeader
          ? value === metadata.firstHeader.sessionId
            ? "same-numeric-value"
            : "different-numeric-value"
          : "unresolved";
      return {
        file: file.item,
        source: fileSource,
        metadata,
        filenameRadix: radix,
        filenameFirstSession,
        close,
      };
    },
    /** Familiar finite chunk getter,exact file+extension pinned at registration;session stem and reported identity are never implicitly enforced. */
    device<const S extends PhilipsPrs1Selector = {}>(
      path: string,
      settings: Omit<
        PhilipsPrs1DeviceOptions<undefined, S>,
        "source" | "open"
      > = {},
    ) {
      const { file, expected } = recording(path, settings);
      return philipsPrs1Device({
        ...settings,
        expected,
        source: sourceFor(path),
        open: opener(file),
      });
    },
    /** Exact card-selected .005/.006 signals through the same file lease/owner. Profile/mode/extension are explicit host registration choices. */
    signalsDevice<
      const K extends PhilipsSignalKind,
      const P extends PhilipsSignalProfile,
      const S extends PhilipsPrs1Selector = {},
    >(
      path: string,
      kind: K,
      profile: P,
      settings: Omit<
        PhilipsSignalDeviceOptions<undefined, S>,
        "source" | "open"
      > = {},
    ) {
      const { file, expected } = recording(path, settings);
      return philipsSignalsDevice(kind, profile, {
        ...settings,
        expected,
        source: sourceFor(path),
        open: opener(file),
      });
    },
  });
}
