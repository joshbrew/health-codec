import { createSource, type SourceIdentity } from "../../core/index.js";
import {
  connectEdf,
  type EdfOwnedInput,
  type EdfInput,
  type EdfContainer,
  type GzipOptions,
} from "../../files/edf-device.js";
import type { EdfHeader, EdfOptions } from "../../files/edf.js";
import {
  HealthImportError,
  importInteger,
  utf8Length,
  checkImportAbort,
  fileBytes,
  binaryFile,
  type BinaryFileSource,
} from "../../files/binary.js";
import {
  resmedEdfDevice,
  type ResmedEdfKind,
  type ResmedEdfChannel,
  type ResmedEdfOptions,
} from "./device.js";
import {
  loadResmedIdentification,
  resmedIdentificationDevice,
  type ResmedIdentificationReadOptions,
  type ResmedIdentificationDeviceOptions,
} from "./identification.js";
import { resmedStrDevice, type ResmedStrOptions } from "./str.js";
import {
  resmedCivilSeconds,
  resmedHeaderCalendarComparison,
} from "./calendar.js";
import { collectResmedSessions, resmedSessionsDevice } from "./sessions.js";
import type {
  ResmedSessionOptions,
  ResmedSessionHost,
} from "./session-types.js";
import {
  loadResmedChecksum,
  type ResmedChecksumOptions,
  type ResmedChecksumReading,
} from "./sidecar.js";

export interface ResmedCardFile {
  /** Host-supplied relative path;forward slashes only. Never opened as a filesystem path by this module. */
  readonly path: string;
  readonly size: number;
  /** Exclusively owned range-readable handle;resolve close only after native cleanup acknowledges. No device/account lookup. */
  readonly open: (
    signal: AbortSignal,
  ) => EdfOwnedInput | Promise<EdfOwnedInput>;
}
export interface ResmedCardOptions {
  readonly source: SourceIdentity;
  /** Explicit outer folder removed from every path,e.g. browser selection's `SDCARD`. No automatic root guessing. */
  readonly rootPrefix?: string;
  readonly maxFiles?: number;
  readonly maxPathBytes?: number;
  readonly maxTotalBytes?: number;
  readonly maxFileBytes?: number;
}
export interface ResmedFilenameCalendar {
  readonly date: string;
  readonly time: string;
  readonly clock: "filename-local-no-timezone";
}
export type ResmedCardKind =
  | ResmedEdfKind
  | "AEV"
  | "STR"
  | "identification-json"
  | "identification-tgt"
  | "checksum"
  | "unknown";
export interface ResmedCardItem {
  readonly path: string;
  readonly size: number;
  readonly kind: ResmedCardKind;
  readonly availability: "present" | "empty";
  /** Filename-declared wrapper only,not a content/integrity assertion. Unknown files are never automatically decoded. */
  readonly compression: "none" | "gzip";
  /** Candidate grouping only,not a verified session. Folder context stays part of the key. */
  readonly groupId?: string;
  readonly filenameStart?: ResmedFilenameCalendar;
  readonly folderDate?: string;
  /** Filename-related candidates only;no algorithm,verification or preferred copy is inferred. */
  readonly checksumCandidates?: readonly string[];
}
export interface ResmedCardGroup {
  readonly id: string;
  readonly association: "same-folder-and-filename-stamp-only";
  readonly filenameStart: ResmedFilenameCalendar;
  readonly files: readonly ResmedCardItem[];
}
export interface ResmedCardInspectOptions {
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  /** Upper limit on any EDF header byte range;default128KiB,256..1MiB. Samples are never read. */
  readonly maxHeaderBytes?: number;
  readonly parser?: Omit<EdfOptions, "signal">;
  /** Compressed exports require a complete bounded expansion even for header inspection;no random seek inside DEFLATE is invented. */
  readonly gzip?: GzipOptions;
}
export interface ResmedCardInspection {
  readonly file: ResmedCardItem;
  readonly header: EdfHeader;
  readonly container: EdfContainer;
  /** Comparison of printed fields only;no epoch,timezone or clock synchronization assertion. */
  readonly filenameHeaderCalendar:
    "same-printed-fields" | "different-printed-fields" | "unresolved";
  /** Sum of nominal record durations,not elapsed session duration;does not include EDF+D gaps. */
  readonly nominalRecordedSeconds: number;
  readonly close: { readonly forced: boolean };
}

const details = new Set([
  "BRP",
  "TCV",
  "PLD",
  "SAD",
  "SA2",
  "EVE",
  "CSL",
  "AEV",
]);
function calendar(date: string, time: string): ResmedFilenameCalendar {
  resmedCivilSeconds(
    date.slice(0, 4) + "-" + date.slice(4, 6) + "-" + date.slice(6, 8),
    time.slice(0, 2) + ":" + time.slice(2, 4) + ":" + time.slice(4, 6),
  );
  return Object.freeze({
    date: date.slice(0, 4) + "-" + date.slice(4, 6) + "-" + date.slice(6, 8),
    time: time.slice(0, 2) + ":" + time.slice(2, 4) + ":" + time.slice(4, 6),
    clock: "filename-local-no-timezone",
  });
}
function path(value: string, max: number): string {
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
function classify(name: string, size: number): ResmedCardItem {
  if (/\.edf\.gz$/i.test(name)) {
    const plain = classify(name.slice(0, -3), size);
    if (details.has(plain.kind) || plain.kind === "STR")
      return Object.freeze({ ...plain, path: name, compression: "gzip" });
  }
  const base = {
    path: name,
    size,
    availability: size ? ("present" as const) : ("empty" as const),
    compression: "none" as const,
  };
  const match =
    /^(DATALOG\/(?:\d{8}\/)?)(\d{8})_(\d{6})_(BRP|TCV|PLD|SAD|SA2|EVE|CSL|AEV)\.(edf|crc)$/i.exec(
      name,
    );
  if (match) {
    const filenameStart = calendar(match[2], match[3]),
      folder = match[1].split("/")[1];
    if (folder) calendar(folder, "000000");
    const groupId = match[1] + match[2] + "_" + match[3],
      kind = match[4].toUpperCase() as ResmedCardKind;
    return Object.freeze({
      ...base,
      kind: match[5].toLowerCase() === "crc" ? "checksum" : kind,
      groupId,
      filenameStart,
      ...(folder
        ? {
            folderDate:
              folder.slice(0, 4) +
              "-" +
              folder.slice(4, 6) +
              "-" +
              folder.slice(6, 8),
          }
        : {}),
      ...(match[5].toLowerCase() === "crc"
        ? {
            checksumCandidates: Object.freeze([
              name.slice(0, -3) + "edf",
              name.slice(0, -3) + "edf.gz",
            ]),
          }
        : {}),
    });
  }
  if (
    /^STR\.edf$/i.test(name) ||
    /^(?:STR_Backup\/)?STR_\d{8}\.edf$/i.test(name)
  )
    return Object.freeze({ ...base, kind: "STR" });
  if (/^STR\.crc$/i.test(name))
    return Object.freeze({
      ...base,
      kind: "checksum",
      checksumCandidates: Object.freeze([
        name.slice(0, -3) + "edf",
        name.slice(0, -3) + "edf.gz",
      ]),
    });
  if (/^Identification\.crc$/i.test(name))
    return Object.freeze({
      ...base,
      kind: "checksum",
      checksumCandidates: Object.freeze([
        name.slice(0, -3) + "json",
        name.slice(0, -3) + "tgt",
      ]),
    });
  if (/^Identification\.json$/i.test(name))
    return Object.freeze({ ...base, kind: "identification-json" });
  if (/^Identification\.tgt$/i.test(name))
    return Object.freeze({ ...base, kind: "identification-tgt" });
  return Object.freeze({ ...base, kind: "unknown" });
}
function sourceSize(input: EdfInput) {
  return input instanceof Uint8Array ? input.byteLength : input?.size;
}
/** Header inspection must not snapshot an entire in-memory recording just to read its header. */
function boundedHeader(
  input: EdfInput,
  size: number,
  max: number,
): BinaryFileSource {
  let source: BinaryFileSource;
  if (input instanceof Uint8Array) {
    if (!(input.buffer instanceof ArrayBuffer))
      throw new HealthImportError("input");
    source = {
      size,
      async read(offset, length, signal) {
        checkImportAbort(signal);
        return input.slice(offset, offset + length);
      },
    };
  } else
    source =
      typeof Blob !== "undefined" && input instanceof Blob
        ? binaryFile(input)
        : (input as BinaryFileSource);
  if (!source || typeof source.read !== "function")
    throw new HealthImportError("input");
  return {
    size,
    read(offset, length, signal) {
      importInteger(offset, 0, size);
      importInteger(length, 0, size - offset);
      if (offset + length > max) throw new HealthImportError("capacity");
      return fileBytes(source, offset, length, signal);
    },
  };
}
/** Bounded metadata-only index of a host-selected card/export. Does not scan disks,read samples,merge sessions or install backends.
 * Exact filename groups and independently inspected headers stay separate. Each file is leased until acknowledged cleanup.
 */
export function createResmedCard(
  input: readonly ResmedCardFile[],
  options: ResmedCardOptions,
) {
  const source = createSource(options.source);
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
        : path(options.rootPrefix, maxPath) + "/",
    entries = new Map<
      string,
      { item: ResmedCardItem; open: ResmedCardFile["open"] }
    >(),
    folded = new Set<string>(),
    groups = new Map<string, ResmedCardItem[]>();
  let totalBytes = 0;
  for (const file of input) {
    if (!file || typeof file.open !== "function")
      throw new HealthImportError("input");
    const rawPath = path(file.path, maxPath);
    if (prefix && !rawPath.startsWith(prefix))
      throw new HealthImportError("input");
    const relative = path(rawPath.slice(prefix.length), maxPath),
      key = relative.toLowerCase();
    if (folded.has(key)) throw new HealthImportError("input");
    folded.add(key);
    const size = importInteger(file.size, 0, maxFile);
    totalBytes += size;
    if (!Number.isSafeInteger(totalBytes) || totalBytes > maxTotal)
      throw new HealthImportError("capacity");
    const item = classify(relative, size);
    entries.set(relative, { item, open: file.open });
    if (item.groupId) {
      const k = item.groupId.toLowerCase();
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(item);
    }
  }
  const inventory = Object.freeze(
    [...entries.values()]
      .map((e) => e.item)
      .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)),
  );
  const recordingGroups = Object.freeze(
    [...groups.values()]
      .map((files) =>
        Object.freeze({
          id: files[0].groupId!,
          association: "same-folder-and-filename-stamp-only" as const,
          filenameStart: files[0].filenameStart!,
          files: Object.freeze(
            files.sort((a, b) =>
              a.path < b.path ? -1 : a.path > b.path ? 1 : 0,
            ),
          ),
        }),
      )
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
  );
  const leases = new Set<string>();
  function selected(name: string) {
    const file = entries.get(name);
    if (!file || !file.item.size) throw new HealthImportError("input");
    return file;
  }
  function open(file: ReturnType<typeof selected>, maxHeader?: number) {
    return async (
      _input: undefined,
      signal: AbortSignal,
    ): Promise<EdfOwnedInput> => {
      checkImportAbort(signal);
      if (leases.has(file.item.path)) throw new HealthImportError("input");
      leases.add(file.item.path);
      let owned: EdfOwnedInput | undefined, closing: Promise<void> | undefined;
      const close = () =>
        (closing ??= Promise.resolve().then(async () => {
          const receipt = await owned?.close?.();
          if (
            receipt &&
            typeof receipt === "object" &&
            "forced" in receipt &&
            receipt.forced !== false
          )
            throw new Error("Unacknowledged cleanup");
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
        if (sourceSize(owned.input) !== file.item.size)
          throw new HealthImportError("format");
        // Return even after abort so the canonical EDF owner can acknowledge late-open cleanup.
        return {
          input:
            maxHeader === undefined || file.item.compression === "gzip"
              ? owned.input
              : boundedHeader(owned.input, file.item.size, maxHeader),
          close,
        };
      } catch (error) {
        if (owned && typeof owned.close === "function") await close();
        else if (!owned || owned.close === undefined)
          leases.delete(file.item.path);
        throw error instanceof HealthImportError
          ? error
          : new HealthImportError("input");
      }
    };
  }
  const fileSource = (name: string) =>
    createSource({
      ...source,
      connectionId: JSON.stringify([source.connectionId, name]),
    });
  function identificationFile(name?: string, maxBytes = 1048576) {
    importInteger(maxBytes, 1, 16777216);
    const chosen =
      name ??
      inventory.find((f) => f.kind === "identification-json")?.path ??
      inventory.find((f) => f.kind === "identification-tgt")?.path;
    if (!chosen) throw new HealthImportError("unsupported");
    const file = selected(chosen);
    if (!["identification-json", "identification-tgt"].includes(file.item.kind))
      throw new HealthImportError("unsupported");
    if (file.item.size > maxBytes) throw new HealthImportError("capacity");
    return {
      file,
      kind:
        file.item.kind === "identification-json"
          ? ("json" as const)
          : ("tgt" as const),
    };
  }
  async function inspect(
    name: string,
    inspection: ResmedCardInspectOptions = {},
  ): Promise<ResmedCardInspection> {
    const file = selected(name);
    if (!details.has(file.item.kind) && file.item.kind !== "STR")
      throw new HealthImportError("unsupported");
    const maxHeader = importInteger(
        inspection.maxHeaderBytes ?? 128 * 1024,
        256,
        1024 ** 2,
      ),
      signal = inspection.signal ?? new AbortController().signal;
    const connection = connectEdf(
      undefined,
      {
        source: fileSource(name),
        open: open(file, maxHeader),
        format: "edf",
        timeoutMs: inspection.timeoutMs,
        closeTimeoutMs: inspection.closeTimeoutMs,
        parser: {
          ...inspection.parser,
          maxSignals: Math.min(
            inspection.parser?.maxSignals ?? 512,
            Math.max(1, Math.floor(maxHeader / 256) - 1),
          ),
        },
        gzip:
          file.item.compression === "gzip"
            ? (inspection.gzip ?? {})
            : undefined,
      },
      signal,
    );
    let header: EdfHeader;
    try {
      await connection.ready;
      header = connection.metadata();
    } catch (error) {
      await connection.close();
      throw error;
    }
    const container = connection.container(),
      close = await connection.close(),
      nominalRecordedSeconds = header.records * header.recordDurationSeconds;
    if (!Number.isFinite(nominalRecordedSeconds))
      throw new HealthImportError("format");
    return {
      file: file.item,
      header,
      container,
      filenameHeaderCalendar: resmedHeaderCalendarComparison(file.item, header),
      nominalRecordedSeconds,
      close,
    };
  }
  /** Reported file identity only. JSON wins when present;no silent stale-file fallback. */
  async function identification(
    name?: string,
    inspection: ResmedIdentificationReadOptions = {},
  ) {
    const { file, kind } = identificationFile(name, inspection.maxBytes);
    return {
      file: file.item,
      ...(await loadResmedIdentification(
        kind,
        undefined,
        { ...inspection, source: fileSource(file.item.path), open: open(file) },
        inspection.signal ?? new AbortController().signal,
      )),
    };
  }
  const sessionHost: ResmedSessionHost = {
    source,
    inventory,
    sourceFor: fileSource,
    open: (name, payload, maxHeader, signal) =>
      open(selected(name), payload ? undefined : maxHeader)(undefined, signal),
    identification,
  };
  const sessions = (settings: ResmedSessionOptions) =>
    collectResmedSessions(sessionHost, settings);
  return Object.freeze({
    source,
    inventory,
    groups: recordingGroups,
    totalBytes,
    inspect,
    /** Bounded sequential STR/identity/detail evidence. Requires an explicit full-date anchor and shared civil-clock declaration. */
    sessions,
    /** Same finite evidence as getProfile();host pins every path/clock option before remote setup. Cleanup must acknowledge before readiness. */
    sessionsDevice(settings: Omit<ResmedSessionOptions, "signal">) {
      const pinned = {
        ...settings,
        paths: settings.paths === undefined ? undefined : [...settings.paths],
        parser: { ...settings.parser },
        identification: { ...settings.identification },
        gzip: settings.gzip === undefined ? undefined : { ...settings.gzip },
      };
      return resmedSessionsDevice({
        source,
        load: (signal) => sessions({ ...pinned, signal }),
      });
    },
    identification,
    /** Bounded original .crc bytes. Verification remains explicitly unknown;filename companions are not checksum/ownership proof. */
    async checksum(
      name: string,
      settings: ResmedChecksumOptions = {},
    ): Promise<ResmedChecksumReading> {
      const file = selected(name),
        max = importInteger(settings.maxBytes ?? 65536, 1, 1024 ** 2);
      if (file.item.kind !== "checksum")
        throw new HealthImportError("unsupported");
      if (file.item.size > max) throw new HealthImportError("capacity");
      const read = await loadResmedChecksum(
        (signal) => open(file)(undefined, signal),
        { ...settings, maxBytes: max },
      );
      const keys = new Set(
        file.item.checksumCandidates!.map((p) => p.toLowerCase()),
      );
      return {
        file: file.item,
        source: fileSource(name),
        data: {
          kind: "resmed-checksum-sidecar",
          verification: "unverified-vendor-format",
          raw: read.raw,
        },
        companions: inventory.filter((f) => keys.has(f.path.toLowerCase())),
        close: read.close,
        complete: !read.close.forced,
      };
    },
    /** Same indexed file/source/lease,finite getProfile(); requires acknowledged native close before common readiness. */
    identificationDevice(
      name?: string,
      settings: Omit<
        ResmedIdentificationDeviceOptions<undefined>,
        "source" | "open"
      > = {},
    ) {
      const { file, kind } = identificationFile(name, settings.maxBytes);
      return resmedIdentificationDevice(kind, {
        ...settings,
        source: fileSource(file.item.path),
        open: open(file),
      });
    },
    /** Explicit STR/backup path; no newest-file guess or backup merging. Shares the card's pinned source and exclusive native-close lease. */
    strDevice(
      name: string,
      settings: Omit<ResmedStrOptions<undefined>, "source" | "open"> = {},
    ) {
      const file = selected(name);
      if (file.item.kind !== "STR") throw new HealthImportError("input");
      return resmedStrDevice({
        ...settings,
        gzip:
          file.item.compression === "gzip" ? (settings.gzip ?? {}) : undefined,
        source: fileSource(name),
        open: open(file),
      });
    },
    /** Sequential header-only evidence for one filename group. Stops after failed/forced cleanup;never opens the next file while native cleanup is unresolved. */
    async inspectGroup(id: string, inspection: ResmedCardInspectOptions = {}) {
      const group = recordingGroups.find((g) => g.id === id);
      if (!group) throw new HealthImportError("input");
      const configuration = { ...inspection, parser: { ...inspection.parser } };
      const files: ResmedCardInspection[] = [];
      for (const file of group.files) {
        if (file.kind === "checksum" || !file.size) continue;
        const result = await inspect(file.path, configuration);
        files.push(result);
        if (result.close.forced) break;
      }
      return {
        group,
        files,
        association: "filename-group-with-independent-header-evidence" as const,
        complete:
          files.length > 0 &&
          files.length ===
            group.files.filter((f) => f.kind !== "checksum" && !!f.size)
              .length &&
          files.every((f) => !f.close.forced),
      };
    },
    /** Familiar typed getter handle over an exact indexed file;kind is checked against its filename profile. */
    device<
      const K extends ResmedEdfKind,
      const C extends readonly ResmedEdfChannel<K>[],
    >(
      name: string,
      kind: K,
      channels: C,
      settings: Omit<ResmedEdfOptions<undefined>, "source" | "open"> = {},
    ) {
      const file = selected(name);
      if (file.item.kind !== kind) throw new HealthImportError("input");
      return resmedEdfDevice(kind, channels, {
        ...settings,
        gzip:
          file.item.compression === "gzip" ? (settings.gzip ?? {}) : undefined,
        source: fileSource(name),
        open: open(file),
      });
    },
  });
}
