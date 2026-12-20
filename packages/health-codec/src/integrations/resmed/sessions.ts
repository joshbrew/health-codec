import { createSource, type SourceIdentity } from "../../core/index.js";
import { pullDevice } from "../../api/pull.js";
import {
  HealthImportError,
  importInteger,
  checkImportAbort,
} from "../../files/binary.js";
import {
  connectEdf,
  type EdfReading,
  type EdfContainer,
  type GzipOptions,
} from "../../files/edf-device.js";
import { connectResmedStr, type ResmedStrReading } from "./str.js";
import {
  resmedCivilDay,
  resmedCivilSeconds,
  resmedPrintedDate,
  resmedHeaderCalendarComparison,
} from "./calendar.js";
import type {
  ResmedSessionOptions,
  ResmedSessionHost,
  ResmedReportedSerial,
  ResmedSessionWindow,
  ResmedSessionMaskSlot,
  ResmedSessionFile,
  ResmedSessionSegment,
  ResmedSessionReport,
  ResmedSessionsConnection,
  ResmedSessionsDeviceOptions,
} from "./session-types.js";

/** Exact declared SRN tokens only. Unlike a substring search,absent/duplicate tokens never extract an unrelated identifier. */
function reportedSerial(recording: string): ResmedReportedSerial {
  const values = [...recording.matchAll(/(?:^| )SRN=([^ ]*)/g)].map(
    (m) => m[1],
  );
  return {
    values,
    state: !values.length
      ? "missing"
      : values.length > 1
        ? "ambiguous"
        : !values[0]
          ? "empty"
          : "present",
  };
}
const detailKinds = new Set(["BRP", "TCV", "PLD", "SAD", "SA2", "EVE", "CSL"]);
type Window = Omit<ResmedSessionWindow, "files" | "overlappingStrWindow"> & {
  files: string[];
  overlappingStrWindow: boolean;
};
/** Internal collector over the card's already pinned open/source/lease callbacks;all reads/cleanup use canonical owners. */
export async function collectResmedSessions(
  host: ResmedSessionHost,
  inputOptions: ResmedSessionOptions,
): Promise<ResmedSessionReport> {
  if (inputOptions.paths !== undefined && !Array.isArray(inputOptions.paths))
    throw new HealthImportError("input");
  const o = {
    ...inputOptions,
    paths: inputOptions.paths ? [...inputOptions.paths] : undefined,
    parser: { ...inputOptions.parser },
    identification: { ...inputOptions.identification },
    gzip:
      inputOptions.gzip === undefined ? undefined : { ...inputOptions.gzip },
  };
  if (
    o.clock !== "shared-device-local-civil" ||
    typeof o.strPath !== "string" ||
    (o.paths !== undefined && !Array.isArray(inputOptions.paths)) ||
    (o.identificationPath !== undefined &&
      o.identificationPath !== false &&
      typeof o.identificationPath !== "string")
  )
    throw new HealthImportError("input");
  const origin = resmedCivilSeconds(o.strStartDate, "12:00:00"),
    firstDay = resmedCivilDay(o.strStartDate);
  const maxFiles = importInteger(o.maxFiles ?? 1024, 1, 10000),
    maxStrRecords = importInteger(o.maxStrRecords ?? 366, 1, 4096),
    maxSlots = importInteger(o.maxMaskSlots ?? 8192, 1, 65536),
    maxEvents = importInteger(o.maxEventRecords ?? 4096, 1, 65536),
    maxNative = importInteger(
      o.maxNativeBytes ?? 16 * 1024 ** 2,
      256,
      128 * 1024 ** 2,
    ),
    maxAssociations = importInteger(o.maxAssociations ?? 65536, 1, 1000000),
    maxComparisons = importInteger(o.maxComparisons ?? 1000000, 1, 10000000),
    maxHeader = importInteger(o.maxHeaderBytes ?? 128 * 1024, 256, 1024 ** 2),
    allowance = importInteger(o.toleranceSeconds ?? 0, 0, 60),
    deadline = importInteger(o.operationTimeoutMs ?? 30000, 1, 300000);
  if (maxHeader < 512) throw new HealthImportError("capacity");
  const byPath = new Map(host.inventory.map((f) => [f.path, f])),
    strFile = byPath.get(o.strPath);
  if (!strFile || strFile.kind !== "STR" || !strFile.size)
    throw new HealthImportError("input");
  const paths =
    o.paths ??
    host.inventory.filter((f) => detailKinds.has(f.kind)).map((f) => f.path);
  if (paths.length > maxFiles) throw new HealthImportError("capacity");
  if (
    new Set(paths).size !== paths.length ||
    paths.some((p) => !byPath.has(p) || !detailKinds.has(byPath.get(p)!.kind))
  )
    throw new HealthImportError("input");
  const identificationPath =
    o.identificationPath === false
      ? undefined
      : (o.identificationPath ??
        host.inventory.find((f) => f.kind === "identification-json")?.path ??
        host.inventory.find((f) => f.kind === "identification-tgt")?.path);
  if (
    identificationPath !== undefined &&
    !["identification-json", "identification-tgt"].includes(
      byPath.get(identificationPath)?.kind ?? "",
    )
  )
    throw new HealthImportError("input");
  const life = new AbortController();
  let timedOut = false;
  const abort = () => life.abort();
  o.signal?.addEventListener("abort", abort, { once: true });
  if (o.signal?.aborted) abort();
  const until = performance.now() + deadline;
  const timer = setTimeout(() => {
    timedOut = true;
    life.abort();
  }, deadline);
  const check = () => {
    if (timedOut || performance.now() >= until) {
      timedOut = true;
      life.abort();
      throw new HealthImportError("deadline");
    }
    checkImportAbort(life.signal);
  };
  let nativeBytes = 0,
    eventRecords = 0,
    intervalChecks = 0,
    segmentsCount = 0,
    links = 0;
  const charge = (bytes: number) => {
    if (
      !Number.isSafeInteger(bytes) ||
      bytes < 0 ||
      nativeBytes + bytes > maxNative
    )
      throw new HealthImportError("capacity");
    nativeBytes += bytes;
  };
  const parser = {
    ...o.parser,
    maxSignals: Math.min(
      o.parser?.maxSignals ?? 512,
      Math.max(1, Math.floor(maxHeader / 256) - 1),
    ),
  };
  const shared = {
    parser,
    physical: false as const,
    timeoutMs: o.timeoutMs,
    closeTimeoutMs: o.closeTimeoutMs,
  };
  const gzipFor = (file: {
    compression: "none" | "gzip";
    size: number;
  }): GzipOptions | undefined => {
    if (file.compression !== "gzip") return undefined;
    const remaining = maxNative - nativeBytes - file.size;
    if (remaining < 1) throw new HealthImportError("capacity");
    return {
      ...o.gzip,
      maxCompressedBytes: Math.min(
        o.gzip?.maxCompressedBytes ?? 16 * 1024 ** 2,
        maxNative - nativeBytes,
      ),
      maxDecodedBytes: Math.min(
        o.gzip?.maxDecodedBytes ?? 64 * 1024 ** 2,
        remaining,
      ),
    };
  };
  const chargeContainer = (container: EdfContainer) => {
    if (container.metadata.kind === "gzip")
      charge(
        container.metadata.compressedBytes + container.metadata.decodedBytes,
      );
  };
  try {
    check();
    let identification: ResmedSessionReport["identification"] = null;
    if (identificationPath !== undefined) {
      const ident = byPath.get(identificationPath)!;
      if (ident.size * 2 > maxNative) throw new HealthImportError("capacity");
      identification = await host.identification(identificationPath, {
        ...o.identification,
        signal: life.signal,
        timeoutMs: o.timeoutMs,
        closeTimeoutMs: o.closeTimeoutMs,
      });
      charge(identification.data.raw.length * 2);
      check();
      if (!identification.complete) throw new HealthImportError("input");
    }
    const strSource = host.sourceFor(o.strPath),
      str = connectResmedStr(
        undefined,
        {
          ...shared,
          source: strSource,
          gzip: gzipFor(strFile),
          open: (_, signal) => host.open(o.strPath, true, maxHeader, signal),
          fromRecord: o.fromRecord,
          toRecord: o.toRecord,
        },
        life.signal,
      );
    let header, close, container;
    const records: ResmedStrReading[] = [];
    try {
      await str.ready;
      check();
      header = str.metadata();
      container = str.container();
      chargeContainer(container);
      const from = importInteger(o.fromRecord ?? 0, 0, header.records),
        to = importInteger(o.toRecord ?? header.records, from, header.records);
      if (to - from > maxStrRecords) throw new HealthImportError("capacity");
      // Preflight every selected native buffer before demanding any STR record payload.
      charge(
        header.headerBytes +
          (to - from) * (header.headerBytes + header.recordBytes * 2),
      );
      let done = false;
      while (!done) {
        check();
        const r = await str.read();
        if (r.data) records.push(r);
        done = r.done;
      }
    } finally {
      close = await str.close();
    }
    check();
    const serial = reportedSerial(header.recording);
    const clockIssue: ResmedSessionReport["str"]["clockIssue"] =
      header.recordDurationSeconds !== 86400 ||
      header.continuity === "discontinuous"
        ? "non-daily-or-discontinuous"
        : header.startDate !== resmedPrintedDate(o.strStartDate) ||
            header.startTime !== "12.00.00"
          ? "header-date-or-noon-conflict"
          : records.some(
                (r) =>
                  r.raw.record!.onsetSeconds !== r.data!.recordIndex * 86400,
              )
            ? "record-day-onset-conflict"
            : null;
    if (firstDay + header.records - 1 > resmedCivilDay("9999-12-31"))
      throw new HealthImportError("format");
    const sessions: Window[] = [],
      maskSlots: ResmedSessionMaskSlot[] = [],
      unresolvedStrRecords: ResmedSessionReport["unresolvedStrRecords"][number][] =
        [];
    for (const r of records) {
      check();
      const d = r.data!;
      if (d.mask.alignment !== "aligned") {
        unresolvedStrRecords.push({
          recordIndex: d.recordIndex,
          reason: d.mask.alignment,
        });
        continue;
      }
      const on = d.mask.fields.on![0].digital,
        off = d.mask.fields.off![0].digital;
      if (maskSlots.length + on.length > maxSlots)
        throw new HealthImportError("capacity");
      for (let slot = 0; slot < on.length; slot++) {
        if ((slot & 63) === 0) check();
        const a = on[slot],
          b = off[slot],
          state =
            a < 0 || b < 0
              ? "negative-sentinel"
              : a > 1440 || b > 1440
                ? "out-of-range"
                : a === 0 || b === 0
                  ? "zero-boundary-unresolved"
                  : a >= b
                    ? "nonpositive-span"
                    : "closed";
        const id =
          state === "closed" && !clockIssue
            ? JSON.stringify([o.strPath, d.recordIndex, slot])
            : null;
        maskSlots.push({
          recordIndex: d.recordIndex,
          slotIndex: slot,
          onMinute: a,
          offMinute: b,
          state,
          sessionId: id,
        });
        if (id)
          sessions.push({
            id,
            strRecordIndex: d.recordIndex,
            slotIndex: slot,
            onMinute: a,
            offMinute: b,
            startSeconds: d.recordIndex * 86400 + a * 60,
            endSeconds: d.recordIndex * 86400 + b * 60,
            overlappingStrWindow: false,
            files: [],
          });
      }
    }
    const sorted = [...sessions].sort(
      (a, b) => a.startSeconds - b.startSeconds || a.endSeconds - b.endSeconds,
    );
    let greatest: Window | undefined;
    const prefixEnds: number[] = [];
    for (const w of sorted) {
      if (greatest && w.startSeconds < greatest.endSeconds) {
        w.overlappingStrWindow = true;
        greatest.overlappingStrWindow = true;
      }
      if (!greatest || w.endSeconds > greatest.endSeconds) greatest = w;
      prefixEnds.push(greatest.endSeconds + allowance);
    }
    const windowsById = new Map(sessions.map((s) => [s.id, s]));
    const match = (
      start: number,
      end: number,
    ): Pick<ResmedSessionSegment, "status" | "sessionIds"> => {
      check();
      if (!Number.isFinite(start) || !Number.isFinite(end) || end < start)
        throw new HealthImportError("format");
      if (++segmentsCount > maxAssociations)
        throw new HealthImportError("capacity");
      let low = 0,
        high = sorted.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (prefixEnds[mid] <= start) low = mid + 1;
        else high = mid;
      }
      const candidates: Window[] = [];
      const point = start === end;
      for (let i = low; i < sorted.length; i++) {
        if ((intervalChecks & 255) === 0) check();
        if (++intervalChecks > maxComparisons)
          throw new HealthImportError("capacity");
        const w = sorted[i];
        if (
          point
            ? w.startSeconds - allowance > start
            : w.startSeconds - allowance >= end
        )
          break;
        if (
          w.endSeconds + allowance > start &&
          (point
            ? w.startSeconds - allowance <= start
            : w.startSeconds - allowance < end)
        ) {
          if (++links > maxAssociations)
            throw new HealthImportError("capacity");
          candidates.push(w);
        }
      }
      if (!candidates.length) return { status: "unmatched", sessionIds: [] };
      if (candidates.length > 1 || candidates[0].overlappingStrWindow)
        return { status: "ambiguous", sessionIds: candidates.map((w) => w.id) };
      const w = candidates[0];
      return {
        status:
          start >= w.startSeconds - allowance && end <= w.endSeconds + allowance
            ? "associated"
            : "overlap-only",
        sessionIds: [w.id],
      };
    };
    const files: ResmedSessionFile[] = [];
    const expected = identification?.data.reported.serialNumber;
    const strIdentityValid =
      serial.state === "present" &&
      (!identification ||
        (expected?.state === "present" &&
          !!expected.value &&
          expected.value === serial.values[0]));
    let complete = !close.forced;
    if (complete)
      for (const name of paths) {
        check();
        const file = byPath.get(name)!,
          source = host.sourceFor(name);
        if (!file.size) {
          files.push({
            file,
            source,
            header: null,
            container: null,
            reportedSerial: null,
            filenameHeaderCalendar: "unresolved",
            status: "blocked",
            issue: "empty-file",
            segments: [],
            records: [],
            close: null,
          });
          continue;
        }
        const events = file.kind === "EVE" || file.kind === "CSL";
        const c = connectEdf(
          undefined,
          {
            ...shared,
            source,
            gzip: gzipFor(file),
            format: "edf",
            open: (_, signal) => host.open(name, events, maxHeader, signal),
          },
          life.signal,
        );
        let h,
          fileContainer: EdfContainer | undefined,
          receipt,
          issue: ResmedSessionFile["issue"] = null,
          comparison: ResmedSessionFile["filenameHeaderCalendar"] =
            "unresolved",
          reported: ResmedReportedSerial | null = null;
        const native: EdfReading[] = [],
          segments: ResmedSessionSegment[] = [];
        try {
          await c.ready;
          check();
          h = c.metadata();
          fileContainer = c.container();
          chargeContainer(fileContainer);
          charge(h.headerBytes);
          comparison = resmedHeaderCalendarComparison(file, h);
          reported = reportedSerial(h.recording);
          if (comparison !== "same-printed-fields")
            issue =
              comparison === "different-printed-fields"
                ? "header-calendar-conflict"
                : "header-calendar-unresolved";
          else if (clockIssue) issue = "str-clock-unresolved";
          else if (!strIdentityValid)
            issue =
              serial.state === "present" &&
              expected?.state === "present" &&
              !!expected.value
                ? "serial-conflict"
                : "serial-unresolved";
          else if (reported.state !== "present") issue = "serial-unresolved";
          else if (reported.values[0] !== serial.values[0])
            issue = "serial-conflict";
          else if (!h.records) issue = "no-records";
          else if (!events && h.continuity === "discontinuous")
            issue = "discontinuous-numeric-recording";
          else if (events && !h.signals.some((s) => s.annotation))
            issue = "annotation-channel-missing";
          if (!issue) {
            const start =
              resmedCivilSeconds(
                file.filenameStart!.date,
                file.filenameStart!.time,
              ) - origin;
            if (!events) {
              const end = start + h.records * h.recordDurationSeconds;
              segments.push({
                kind: "recording",
                startSeconds: start,
                endSeconds: end,
                ...match(start, end),
              });
            } else {
              if (eventRecords + h.records > maxEvents)
                throw new HealthImportError("capacity");
              eventRecords += h.records;
              charge(h.records * (h.headerBytes + h.recordBytes * 2));
              let done = false;
              while (!done) {
                check();
                const r = await c.read();
                done = r.done;
                if (!r.record) continue;
                native.push(r);
                for (const block of r.record.signals)
                  for (const [annotationIndex, a] of (
                    block.annotations ?? []
                  ).entries())
                    if (a.texts.some((t) => t !== "")) {
                      const at = start + a.onsetSeconds,
                        end = at + (a.durationSeconds ?? 0);
                      segments.push({
                        kind: "annotation",
                        recordIndex: r.record.index,
                        signalIndex: block.signalIndex,
                        annotationIndex,
                        startSeconds: at,
                        endSeconds: end,
                        ...match(at, end),
                      });
                    }
              }
            }
          }
        } finally {
          receipt = await c.close();
        }
        check();
        if (receipt.forced) {
          issue = "cleanup-unacknowledged";
          segments.length = 0;
          complete = false;
        }
        const good = segments.filter((s) => s.status === "associated"),
          windowIds = new Set(good.flatMap((s) => s.sessionIds));
        const status: ResmedSessionFile["status"] = issue
          ? "blocked"
          : segments.some((s) => s.status === "ambiguous")
            ? "ambiguous"
            : good.length === segments.length && good.length
              ? windowIds.size > 1
                ? "partitioned"
                : "associated"
              : good.length
                ? "partial"
                : segments.some((s) => s.status === "overlap-only")
                  ? "partial"
                  : "unmatched";
        files.push({
          file,
          source,
          header: h,
          container: fileContainer!,
          reportedSerial: reported,
          filenameHeaderCalendar: comparison,
          status,
          issue,
          segments,
          records: native,
          close: receipt,
        });
        for (const id of windowIds) {
          const w = windowsById.get(id)!;
          if (!w.files.includes(name)) w.files.push(name);
        }
        if (!complete) break;
      }
    const recordingOverlaps: ResmedSessionReport["recordingOverlaps"][number][] =
      [];
    for (const kind of ["BRP", "TCV", "PLD", "SAD", "SA2"] as const) {
      check();
      const candidates = files
        .filter(
          (f) => f.file.kind === kind && f.segments[0]?.kind === "recording",
        )
        .sort(
          (a, b) => a.segments[0].startSeconds - b.segments[0].startSeconds,
        );
      for (let i = 0; i < candidates.length; i++)
        for (let j = i + 1; j < candidates.length; j++) {
          check();
          if (++intervalChecks > maxComparisons)
            throw new HealthImportError("capacity");
          const a = candidates[i],
            b = candidates[j],
            start = b.segments[0].startSeconds,
            end = Math.min(a.segments[0].endSeconds, b.segments[0].endSeconds);
          if (start >= a.segments[0].endSeconds) break;
          if (start < end) {
            if (++links > maxAssociations)
              throw new HealthImportError("capacity");
            recordingOverlaps.push({
              kind,
              firstPath: a.file.path,
              secondPath: b.file.path,
              startSeconds: start,
              endSeconds: end,
            });
          }
        }
    }
    check();
    return {
      kind: "resmed-session-report",
      source: createSource(host.source),
      clock: {
        model: "host-declared-shared-device-local-civil",
        origin: { date: o.strStartDate, time: "12:00:00" },
        unit: "s",
        toleranceSeconds: allowance,
      },
      str: {
        file: strFile,
        source: strSource,
        header,
        container,
        reportedSerial: serial,
        records,
        close,
        clockIssue,
      },
      identification,
      unresolvedStrRecords,
      maskSlots,
      sessions,
      recordingOverlaps,
      files,
      complete,
      allFilesAssociated:
        complete &&
        recordingOverlaps.length === 0 &&
        files.length > 0 &&
        files.length === paths.length &&
        files.every(
          (f) => f.status === "associated" || f.status === "partitioned",
        ),
      counts: { nativeBytes, intervalChecks, segments: segmentsCount, links },
    };
  } catch (error) {
    if (timedOut) throw new HealthImportError("deadline");
    throw error;
  } finally {
    clearTimeout(timer);
    o.signal?.removeEventListener("abort", abort);
  }
}

/** Finite session-evidence profile over a host-owned collector. All file closes must acknowledge before common readiness.
 * Pass the same definition to a worker/HTTP/socket registry;no disk paths or clock/owner selection are accepted from remote setup.
 */
export function resmedSessionsDevice(options: ResmedSessionsDeviceOptions) {
  const source = createSource(options.source),
    load = options.load;
  if (source.transport !== "file" || typeof load !== "function")
    throw new HealthImportError("input");
  const routes = {
    profile: {
      read: async (c: ResmedSessionsConnection) => c.reading,
      select: (r: ResmedSessionReport): ResmedSessionReport => r,
    },
  };
  return pullDevice<
    undefined,
    ResmedSessionsConnection,
    ResmedSessionReport,
    typeof routes
  >({
    id: "resmed:sessions:selected-card",
    transport: "file",
    routes,
    isDone: () => true,
    connect: async (_, signal) => {
      const reading = await load(signal);
      checkImportAbort(signal);
      if (
        !reading.complete ||
        reading.str.close.forced ||
        (reading.identification !== null &&
          (!reading.identification.complete ||
            reading.identification.close.forced)) ||
        reading.files.some((f) => f.close?.forced) ||
        Object.keys(source).some(
          (k) =>
            source[k as keyof SourceIdentity] !==
            reading.source[k as keyof SourceIdentity],
        )
      )
        throw new HealthImportError("input");
      let closed = false;
      return {
        reading,
        get closed() {
          return closed;
        },
        metadata: () => reading,
        async close() {
          closed = true;
        },
      };
    },
  });
}
