import { createSource } from "../../core/index.js";
import {
  HealthImportError,
  importInteger,
  checkImportAbort,
} from "../../files/binary.js";
import { LocalDeviceError } from "../../api/callback.js";
import { pullDevice } from "../../api/pull.js";
import { connectPhilipsPrs1 } from "./device.js";
import { decodePhilipsReport } from "./reports.js";
import { philipsReportProfiles } from "./report-profiles.js";
import { philipsEventProfiles } from "./event-profiles.js";
import type { PhilipsPrs1Chunk, PhilipsPrs1Reading } from "./types.js";
import type {
  PhilipsReportProfile,
  PhilipsReportBatch,
} from "./report-types.js";
import type {
  PhilipsSessionOptions,
  PhilipsSessionHost,
  PhilipsSessionReport,
  PhilipsSessionAnchor,
  PhilipsSessionAnchorIssue,
  PhilipsSessionMaskWindow,
  PhilipsSessionFile,
  PhilipsSessionAssociation,
  PhilipsSessionsDeviceOptions,
  PhilipsSessionsConnection,
} from "./session-types.js";

const optionKeys = new Set([
  "anchorPaths",
  "paths",
  "clock",
  "signal",
  "parser",
  "timeoutMs",
  "closeTimeoutMs",
  "operationTimeoutMs",
  "maxFiles",
  "maxChunks",
  "maxNativeBytes",
  "maxReportRecords",
  "maxSettings",
  "maxAssociations",
  "maxComparisons",
]);
const parserRanges = Object.freeze({
  maxFileBytes: [0, Number.MAX_SAFE_INTEGER],
  maxChunks: [1, 1000000],
  maxChunkBytes: [18, 65535],
  maxHeaderBytes: [16, 4096],
  maxSignals: [0, 255],
  maxHeaderEntries: [0, 255],
} as const);
function own(input: object, keys: ReadonlySet<string>) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new HealthImportError("input");
  for (const key of Reflect.ownKeys(input))
    if (
      typeof key !== "string" ||
      !keys.has(key) ||
      !Object.getOwnPropertyDescriptor(input, key)?.enumerable ||
      (input as Record<string, unknown>)[key] === undefined
    )
      throw new HealthImportError("input");
}
/** Snapshot/validate exact host selections at registration as well as direct collection. No I/O or filename-session assumptions. */
export function preparePhilipsSessions(
  host: PhilipsSessionHost,
  input: PhilipsSessionOptions,
) {
  own(input, optionKeys);
  if (
    input.clock !== "shared-device-reported-seconds" ||
    !Array.isArray(input.anchorPaths) ||
    !input.anchorPaths.length ||
    (input.paths !== undefined && !Array.isArray(input.paths))
  )
    throw new HealthImportError("input");
  const maxFiles = importInteger(input.maxFiles ?? 128, 1, 2048),
    maxChunks = importInteger(input.maxChunks ?? 4096, 1, 65536),
    maxNativeBytes = importInteger(
      input.maxNativeBytes ?? 16 * 1024 ** 2,
      1,
      128 * 1024 ** 2,
    ),
    maxReportRecords = importInteger(
      input.maxReportRecords ?? 65536,
      1,
      262144,
    ),
    maxSettings = importInteger(input.maxSettings ?? 65536, 1, 262144),
    maxAssociations = importInteger(input.maxAssociations ?? 65536, 1, 1000000),
    maxComparisons = importInteger(
      input.maxComparisons ?? 1000000,
      1,
      10000000,
    ),
    timeoutMs = importInteger(input.timeoutMs ?? 5000, 1, 300000),
    closeTimeoutMs = importInteger(input.closeTimeoutMs ?? 2000, 1, 30000),
    operationTimeoutMs = importInteger(
      input.operationTimeoutMs ?? 30000,
      1,
      300000,
    );
  if (input.anchorPaths.length + (input.paths?.length ?? 0) > maxFiles)
    throw new HealthImportError("capacity");
  const anchorPaths = Object.freeze([...input.anchorPaths]),
    paths = Object.freeze([...(input.paths ?? [])]),
    all = [...anchorPaths, ...paths],
    inventory = new Map(host.inventory.map((f) => [f.path, f]));
  if (all.length > maxFiles) throw new HealthImportError("capacity");
  if (new Set(all).size !== all.length) throw new HealthImportError("input");
  let machinePath: string | undefined,
    total = 0;
  for (const [i, path] of all.entries()) {
    const file = inventory.get(path);
    if (
      typeof path !== "string" ||
      !file ||
      file.kind !== "prs1-chunks" ||
      !file.size ||
      file.machinePath === undefined ||
      file.extension === undefined ||
      (i < anchorPaths.length
        ? ![0, 1].includes(file.extension)
        : ![2, 5, 6].includes(file.extension))
    )
      throw new HealthImportError("input");
    if (machinePath === undefined) machinePath = file.machinePath;
    if (file.machinePath.toLowerCase() !== machinePath.toLowerCase())
      throw new HealthImportError("input");
    total += file.size;
    if (!Number.isSafeInteger(total) || total > maxNativeBytes)
      throw new HealthImportError("capacity");
  }
  const parser = { ...input.parser };
  if (input.parser !== undefined) {
    own(input.parser, new Set(Object.keys(parserRanges)));
    for (const [key, value] of Object.entries(input.parser)) {
      const range = parserRanges[key as keyof typeof parserRanges];
      importInteger(value!, range[0], range[1]);
    }
  }
  for (const path of all)
    if (inventory.get(path)!.size > (parser.maxFileBytes ?? maxNativeBytes))
      throw new HealthImportError("capacity");
  return Object.freeze({
    input: Object.freeze({
      ...input,
      anchorPaths,
      paths,
      parser: Object.freeze(parser),
    }),
    anchorPaths,
    paths,
    clock: input.clock,
    signal: input.signal,
    parser: Object.freeze(parser),
    maxFiles,
    maxChunks,
    maxNativeBytes,
    maxReportRecords,
    maxSettings,
    maxAssociations,
    maxComparisons,
    timeoutMs,
    closeTimeoutMs,
    operationTimeoutMs,
    machinePath: machinePath!,
    all: Object.freeze(all),
  });
}
type MutableAnchor = Omit<
  PhilipsSessionAnchor,
  "issues" | "overlappingAnchorIds"
> & { issues: PhilipsSessionAnchorIssue[]; overlappingAnchorIds: string[] };
function anchor(
  path: string,
  chunk: PhilipsPrs1Chunk,
  report: PhilipsReportBatch | null,
  profile: PhilipsReportProfile | null,
): MutableAnchor {
  const h = chunk.header,
    issues: PhilipsSessionAnchorIssue[] = [],
    masks: PhilipsSessionMaskWindow[] = [];
  const base = {
    id: JSON.stringify([path, chunk.index]),
    path,
    chunkIndex: chunk.index,
    sessionIdRaw: h.sessionId,
    family: h.family,
    familyVersion: h.familyVersion,
    fileVersion: h.fileVersion,
    profile,
    report,
    issues,
    overlappingAnchorIds: [] as string[],
  };
  if (!report)
    return { ...base, startRawSeconds: null, endRawSeconds: null, masks };
  if (!report.timeline.relativeOffsetsComplete)
    issues.push("unresolved-report-clock");
  let onCount = 0,
    offCount = 0,
    end: number | null = null,
    pending: { index: number; time: number } | null = null;
  for (const rec of report.records) {
    if (rec.kind === "equipment-on") {
      onCount++;
      if (rec.index !== 0) issues.push("equipment-sequence");
    }
    if (rec.kind === "equipment-on-candidate")
      issues.push("equipment-sequence");
    if (
      rec.kind === "equipment-off" ||
      rec.kind === "mask-on" ||
      rec.kind === "mask-off"
    ) {
      const t = rec.relativeSeconds;
      if (t === null || !Number.isSafeInteger(t) || t < 0) {
        if (!issues.includes("unresolved-report-clock"))
          issues.push("unresolved-report-clock");
        continue;
      }
      if (rec.kind === "equipment-off") {
        offCount++;
        end = t;
        if (pending) issues.push("mask-sequence");
      } else if (rec.kind === "mask-on") {
        if (pending || offCount) issues.push("mask-sequence");
        pending = { index: rec.index, time: t };
      } else if (!pending || offCount || t <= pending.time)
        issues.push("mask-sequence");
      else {
        masks.push(
          Object.freeze({
            onRecordIndex: pending.index,
            offRecordIndex: rec.index,
            startRawSeconds: h.timestampSeconds + pending.time,
            endRawSeconds: h.timestampSeconds + t,
          }),
        );
        pending = null;
      }
    }
  }
  if (onCount !== 1 || offCount !== 1) issues.push("equipment-sequence");
  if (pending) issues.push("mask-sequence");
  if (end === null || end <= 0) issues.push("nonpositive-equipment-span");
  if (
    end !== null &&
    report.records.some(
      (r) =>
        "relativeSeconds" in r &&
        r.relativeSeconds !== null &&
        r.relativeSeconds > end!,
    )
  )
    issues.push("record-outside-equipment");
  const candidateEnd = end === null ? null : h.timestampSeconds + end;
  if (
    candidateEnd !== null &&
    (candidateEnd > 0xffffffff ||
      masks.some(
        (m) =>
          m.endRawSeconds > candidateEnd ||
          m.startRawSeconds < h.timestampSeconds,
      ))
  )
    issues.push(
      candidateEnd > 0xffffffff ? "timestamp-word-overflow" : "mask-sequence",
    );
  return {
    ...base,
    startRawSeconds: issues.length ? null : h.timestampSeconds,
    endRawSeconds: issues.length ? null : candidateEnd,
    masks: Object.freeze(masks),
  };
}
const format = (c: {
  fileVersion: number;
  family: number;
  familyVersion: number;
}) => JSON.stringify([c.fileVersion, c.family, c.familyVersion]);
const nativeKey = (c: {
  fileVersion: number;
  family: number;
  familyVersion: number;
  sessionIdRaw: number;
}) =>
  JSON.stringify([c.fileVersion, c.family, c.familyVersion, c.sessionIdRaw]);
/** Full strict-EOF collection through card-pinned canonical file owners. No rescan,merge,dedup,UTC repair or properties-to-owner assignment. */
export async function collectPhilipsSessions(
  host: PhilipsSessionHost,
  input: PhilipsSessionOptions,
): Promise<PhilipsSessionReport> {
  const o = preparePhilipsSessions(host, input),
    source = createSource(host.source),
    inventory = new Map(host.inventory.map((f) => [f.path, f])),
    life = new AbortController();
  let timedOut = false;
  const abort = () => life.abort();
  o.signal?.addEventListener("abort", abort, { once: true });
  if (o.signal?.aborted) abort();
  const until = performance.now() + o.operationTimeoutMs,
    timer = setTimeout(() => {
      timedOut = true;
      life.abort();
    }, o.operationTimeoutMs);
  const check = () => {
    if (timedOut || performance.now() >= until) {
      timedOut = true;
      life.abort();
      throw new HealthImportError("deadline");
    }
    checkImportAbort(life.signal);
  };
  let nativeBytes = 0,
    chunks = 0,
    reportRecords = 0,
    settings = 0,
    comparisons = 0,
    links = 0;
  const compare = () => {
    check();
    if (++comparisons > o.maxComparisons)
      throw new HealthImportError("capacity");
  };
  const link = (n = 1) => {
    if (links + n > o.maxAssociations) throw new HealthImportError("capacity");
    links += n;
  };
  const files: PhilipsSessionFile[] = [],
    anchors: MutableAnchor[] = [],
    details: { path: string; chunk: PhilipsPrs1Chunk }[] = [];
  const selectedAnchors = new Set(o.anchorPaths);
  try {
    for (const path of o.all) {
      check();
      if (chunks >= o.maxChunks) throw new HealthImportError("capacity");
      const file = inventory.get(path)!,
        readings: PhilipsPrs1Reading[] = [];
      const c = connectPhilipsPrs1(
        undefined,
        {
          ...o.parser,
          source: host.sourceFor(path),
          open: (_, signal) => host.open(path, signal),
          expected: { extension: file.extension! },
          consistency: "per-chunk",
          timeoutMs: o.timeoutMs,
          closeTimeoutMs: o.closeTimeoutMs,
        },
        life.signal,
      );
      let close: { readonly forced: boolean };
      try {
        await c.ready;
        check();
        let done = false;
        while (!done) {
          check();
          if (chunks >= o.maxChunks) throw new HealthImportError("capacity");
          const remaining = o.maxNativeBytes - nativeBytes,
            meta = c.metadata();
          // No selected remaining file can exceed the preflight native byte budget;also bound each demanded chunk before retention.
          if (meta.nextOffset >= meta.bytes) break;
          const r = await c.read();
          check();
          done = r.done;
          if (!r.chunk) continue;
          if (r.chunk.raw.length > remaining)
            throw new HealthImportError("capacity");
          nativeBytes += r.chunk.raw.length;
          chunks++;
          readings.push(r);
          if (selectedAnchors.has(path)) {
            const h = r.chunk.header,
              key = `f${h.family}v${h.familyVersion}`,
              kind = file.extension === 0 ? "compliance" : "summary";
            const known = Object.hasOwn(philipsReportProfiles, key)
                ? (key as PhilipsReportProfile)
                : null,
              spec = known === null ? null : philipsReportProfiles[known];
            let report: PhilipsReportBatch | null = null,
              profile: PhilipsReportProfile | null = null;
            if (
              spec &&
              h.fileVersion === spec.fileVersion &&
              h.headerType === spec.headerType &&
              (spec.kinds as readonly string[]).includes(kind)
            ) {
              profile = known;
              report = decodePhilipsReport(kind, known!, r.chunk, {
                maxRecords: Math.min(65535, o.maxReportRecords - reportRecords),
                maxSettings: Math.min(32767, o.maxSettings - settings),
              });
              reportRecords += report.records.length;
              settings += report.settingsEntries;
            }
            const a = anchor(path, r.chunk, report, profile);
            if (!report) a.issues.push("unsupported-report-format");
            anchors.push(a);
          } else details.push({ path, chunk: r.chunk });
        }
      } finally {
        close = await c.close();
      }
      check();
      if (close.forced) throw new HealthImportError("input");
      files.push(
        Object.freeze({
          file,
          source: host.sourceFor(path),
          readings: Object.freeze(readings),
          close: Object.freeze({ forced: false }),
        }),
      );
    }
    const formats = new Map<string, MutableAnchor[]>(),
      buckets = new Map<
        string,
        {
          all: MutableAnchor[];
          valid: MutableAnchor[];
          prefix: number[];
          ids: readonly string[];
          unresolved: boolean;
        }
      >();
    for (const a of anchors) {
      const k = nativeKey(a);
      if (!buckets.has(k))
        buckets.set(k, {
          all: [],
          valid: [],
          prefix: [],
          ids: [],
          unresolved: false,
        });
      buckets.get(k)!.all.push(a);
      if (a.startRawSeconds !== null && a.endRawSeconds !== null) {
        const f = format(a);
        if (!formats.has(f)) formats.set(f, []);
        formats.get(f)!.push(a);
      }
    }
    for (const group of formats.values()) {
      group.sort((a, b) => a.startRawSeconds! - b.startRawSeconds!);
      for (let i = 0; i < group.length; i++)
        for (let j = i + 1; j < group.length; j++) {
          compare();
          if (group[j].startRawSeconds! >= group[i].endRawSeconds!) break;
          link(2);
          for (const [a, b] of [
            [group[i], group[j]],
            [group[j], group[i]],
          ]) {
            a.overlappingAnchorIds.push(b.id);
            if (!a.issues.includes("overlapping-anchor"))
              a.issues.push("overlapping-anchor");
          }
        }
    }
    for (const bucket of buckets.values()) {
      check();
      bucket.ids = Object.freeze(bucket.all.map((a) => a.id));
      link(bucket.ids.length);
      bucket.valid = bucket.all
        .filter((a) => a.startRawSeconds !== null && a.endRawSeconds !== null)
        .sort((a, b) => a.startRawSeconds! - b.startRawSeconds!);
      bucket.unresolved = bucket.valid.length !== bucket.all.length;
      let end = -1;
      bucket.prefix = bucket.valid.map(
        (a) => (end = Math.max(end, a.endRawSeconds!)),
      );
    }
    type Association = Omit<
      PhilipsSessionAssociation,
      "status" | "competingChunks"
    > & {
      status: PhilipsSessionAssociation["status"];
      competingChunks: { path: string; chunkIndex: number }[];
    };
    const associations: Association[] = [],
      competing = new Map<string, Association[]>();
    for (const detail of details) {
      check();
      const h = detail.chunk.header,
        k = nativeKey({ ...h, sessionIdRaw: h.sessionId }),
        bucket = buckets.get(k),
        matched: MutableAnchor[] = [];
      if (bucket) {
        let low = 0,
          high = bucket.valid.length;
        while (low < high) {
          compare();
          const mid = (low + high) >>> 1;
          if (bucket.valid[mid].startRawSeconds! <= h.timestampSeconds)
            low = mid + 1;
          else high = mid;
        }
        for (
          let i = low - 1;
          i >= 0 && bucket.prefix[i] > h.timestampSeconds;
          i--
        ) {
          compare();
          const a = bucket.valid[i];
          if (a.endRawSeconds! > h.timestampSeconds) matched.push(a);
        }
      }
      const nominal = h.interval?.nominalDurationSeconds ?? null,
        nominalEnd = nominal === null ? null : h.timestampSeconds + nominal;
      const profile = `f${h.family}v${h.familyVersion}`,
        eventSpec = Object.hasOwn(philipsEventProfiles, profile)
          ? philipsEventProfiles[profile as keyof typeof philipsEventProfiles]
          : null;
      const supportedRole =
        h.extension === 2
          ? eventSpec !== null &&
            eventSpec.headerType === h.headerType &&
            eventSpec.fileVersion === h.fileVersion
          : h.headerType === 1 && h.interval !== null && h.interval.seconds > 0;
      let status: Association["status"] = !bucket
        ? "unmatched"
        : !matched.length
          ? bucket.unresolved
            ? "anchor-unresolved"
            : "outside-anchor"
          : matched.length > 1 ||
              matched.some((a) => a.overlappingAnchorIds.length)
            ? "ambiguous"
            : bucket.unresolved
              ? "anchor-unresolved"
              : nominalEnd !== null &&
                  (nominalEnd > matched[0].endRawSeconds! ||
                    nominalEnd > 0xffffffff)
                ? "nominal-extent-outside-anchor"
                : "associated";
      if (!supportedRole) status = "unsupported-role-layout";
      link(matched.length);
      const a: Association = {
        path: detail.path,
        chunkIndex: detail.chunk.index,
        sessionIdRaw: h.sessionId,
        family: h.family,
        familyVersion: h.familyVersion,
        fileVersion: h.fileVersion,
        extension: h.extension,
        reportedOriginWord: h.timestampSeconds,
        status,
        nativeAnchorIds: bucket?.ids ?? Object.freeze([]),
        anchorIds: Object.freeze(matched.map((a) => a.id)),
        nominalDurationSeconds: nominal,
        nominalEndRawSeconds: nominalEnd,
        verifiedDurationSeconds: null,
        competingChunks: [],
      };
      associations.push(a);
      if (status === "associated") {
        const key = JSON.stringify([
          a.anchorIds[0],
          h.extension,
          h.timestampSeconds,
        ]);
        if (!competing.has(key)) competing.set(key, []);
        competing.get(key)!.push(a);
      }
    }
    for (const group of competing.values())
      if (group.length > 1)
        for (const a of group) {
          a.status = "competing-support";
          for (const b of group)
            if (a !== b) {
              compare();
              link();
              a.competingChunks.push(
                Object.freeze({ path: b.path, chunkIndex: b.chunkIndex }),
              );
            }
        }
    check();
    return Object.freeze({
      kind: "philips-session-report",
      source,
      clock: Object.freeze({
        model: "host-declared-shared-device-reported-seconds",
        unit: "s",
        epoch: null,
      }),
      scope: Object.freeze({
        machinePath: o.machinePath,
        anchorPaths: o.anchorPaths,
        paths: o.paths,
      }),
      files: Object.freeze(files),
      anchors: Object.freeze(
        anchors.map((a) =>
          Object.freeze({
            ...a,
            issues: Object.freeze([...new Set(a.issues)]),
            overlappingAnchorIds: Object.freeze(a.overlappingAnchorIds),
          }),
        ),
      ),
      associations: Object.freeze(
        associations.map((a) =>
          Object.freeze({
            ...a,
            competingChunks: Object.freeze(a.competingChunks),
          }),
        ),
      ),
      complete: true,
      allDetailsAssociated:
        associations.length > 0 &&
        associations.every((a) => a.status === "associated"),
      counts: Object.freeze({
        nativeBytes,
        chunks,
        reportRecords,
        settings,
        comparisons,
        links,
      }),
    });
  } catch (error) {
    if (timedOut) throw new HealthImportError("deadline");
    throw error;
  } finally {
    clearTimeout(timer);
    o.signal?.removeEventListener("abort", abort);
  }
}
/** Finite getProfile plus canonical native connection;load is host-pinned,not remote setup. All selected file cleanup acknowledges before readiness. */
export function philipsSessionsDevice(options: PhilipsSessionsDeviceOptions) {
  const source = createSource(options.source),
    load = options.load;
  if (source.transport !== "file" || typeof load !== "function")
    throw new HealthImportError("input");
  const routes = {
    profile: {
      read: (c: PhilipsSessionsConnection) => c.read(),
      select: (r: PhilipsSessionReport) => r,
    },
  };
  return pullDevice<
    undefined,
    PhilipsSessionsConnection,
    PhilipsSessionReport,
    typeof routes
  >({
    id: "philips-prs1:sessions:selected-card",
    transport: "file",
    routes,
    isDone: () => true,
    connect: async (_, signal) => {
      let report: PhilipsSessionReport | undefined = await load(signal);
      checkImportAbort(signal);
      if (
        !report.complete ||
        report.files.some((f) => f.close.forced) ||
        Object.keys(source).some(
          (k) =>
            source[k as keyof typeof source] !==
            report!.source[k as keyof typeof source],
        )
      )
        throw new HealthImportError("input");
      let closed = false,
        read = false;
      return {
        get closed() {
          return closed;
        },
        metadata() {
          if (!report || closed) throw new LocalDeviceError("closed");
          return report;
        },
        async read() {
          if (!report || closed || read) throw new LocalDeviceError("closed");
          read = true;
          return report;
        },
        async close() {
          closed = true;
          report = undefined;
          return { forced: false as const };
        },
      };
    },
  });
}
