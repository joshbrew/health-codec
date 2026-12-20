import { DatexError as E, type DatexDecodeOptions } from "./types.js";
import {
  encodeDatexPhysiologyRequest,
  encodeDatexWaveformRequest,
  datexSerialSettings,
} from "./commands.js";
import { fields, bounded, integers, options } from "./validation.js";
import {
  openOwnedDatexFeed,
  snapshotDatexMetadata,
  snapshotDatexSource,
  type DatexReading,
} from "./session.js";
import type { DatexEncodedRecord as Encoded } from "./control-types.js";
import type {
  DatexActiveOptions,
  DatexActiveSession,
  DatexActiveCloseReport,
  DatexStartupCommand,
  DatexShutdownCommand,
  DatexWritePort,
} from "./active-types.js";
import { DatexStartupError } from "./active-types.js";
type Command = DatexStartupCommand | DatexShutdownCommand;
function items(value: unknown, min: number, max: number): unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max)
    throw new E("input");
  const out: unknown[] = [];
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d || !("value" in d)) throw new E("input");
    out.push(d.value);
  }
  if (
    Reflect.ownKeys(value).some(
      (k) =>
        k !== "length" &&
        (typeof k !== "string" ||
          !/^(0|[1-9][0-9]*)$/.test(k) ||
          Number(k) >= out.length),
    )
  )
    throw new E("input");
  return out;
}
function plan(
  value: unknown,
  profile: DatexDecodeOptions["profile"],
  phase: "startup" | "shutdown",
) {
  return Object.freeze(
    items(value, 1, 8).map((input) => {
      const c = fields(input, [
        "kind",
        "driLevel",
        "recordType",
        "intervalSeconds",
        "classMask",
        "requestType",
        "waveformIds",
        "sampleRatesHz",
      ]);
      let encoded: Encoded, command: Command;
      if (c.kind === "physiology") {
        if (
          Object.keys(c).some(
            (k) =>
              ![
                "kind",
                "driLevel",
                "recordType",
                "intervalSeconds",
                "classMask",
              ].includes(k),
          )
        )
          throw new E("input");
        const interval = bounded(
          c.intervalSeconds,
          phase === "startup" ? 1 : 0,
          phase === "startup" ? 32767 : 0,
        );
        const native = {
          profile,
          driLevel: c.driLevel as number,
          recordType: c.recordType as 1 | 2 | 3 | 4,
          intervalSeconds: interval,
          classMask: c.classMask as number,
        };
        encoded = encodeDatexPhysiologyRequest(native);
        const { profile: _, ...body } = native;
        command = Object.freeze({ kind: "physiology", ...body }) as Command;
      } else if (c.kind === "waveform") {
        if (
          Object.keys(c).some(
            (k) =>
              ![
                "kind",
                "driLevel",
                "requestType",
                "waveformIds",
                ...(phase === "startup" ? ["sampleRatesHz"] : []),
              ].includes(k),
          )
        )
          throw new E("input");
        if (c.requestType !== (phase === "startup" ? 0 : 1))
          throw new E("input");
        const ids = items(c.waveformIds, phase === "startup" ? 1 : 0, 8).map(
          (n) => bounded(n, phase === "startup" ? 1 : 0, 254),
        );
        const native = {
          profile,
          driLevel: c.driLevel as number,
          requestType: c.requestType as 0 | 1,
          waveformIds: Object.freeze(ids),
        };
        encoded = encodeDatexWaveformRequest(native);
        const { profile: _, ...body } = native;
        if (phase === "startup") {
          const rates = items(c.sampleRatesHz, 1, 8).map((n) =>
            bounded(n, 1, 600),
          );
          if (
            rates.length !== ids.length ||
            rates.reduce((a, b) => a + b, 0) > 600
          )
            throw new E("capacity");
          command = Object.freeze({
            kind: "waveform",
            ...body,
            sampleRatesHz: Object.freeze(rates),
          }) as Command;
        } else
          command = Object.freeze({ kind: "waveform", ...body }) as Command;
      } else throw new E("input");
      return { command, encoded };
    }),
  );
}
/** Explicit fixed observation-request plan over one canonical duplex byte owner.
 * Ready means host startup writes completed. It never infers monitor acceptance,identity,UTC or acquisition stop. */
export async function openDatexSession(
  input: DatexActiveOptions,
): Promise<DatexActiveSession> {
  const o = fields(input, [
    "profile",
    "maxRecordBytes",
    "maxSubrecords",
    "mode",
    "source",
    "openPort",
    "startup",
    "shutdown",
    "expectedDriLevels",
    "expectedPlugIds",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
  ]);
  if (
    o.mode !== "active-host-reviewed-requests" ||
    typeof o.openPort !== "function" ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new E("input");
  const decoded = options({
      profile: o.profile,
      maxRecordBytes: o.maxRecordBytes,
      maxSubrecords: o.maxSubrecords,
    } as DatexDecodeOptions),
    source = snapshotDatexSource(o.source),
    startup = plan(o.startup, decoded.profile, "startup"),
    shutdown = plan(o.shutdown, decoded.profile, "shutdown");
  const seen = new Set<string>();
  let declared = 0;
  for (const { command: c } of startup) {
    const key =
      c.kind +
      ":" +
      c.driLevel +
      ":" +
      (c.kind === "physiology" ? c.recordType : "wave");
    if (seen.has(key)) throw new E("input");
    seen.add(key);
    if (
      c.kind === "physiology" &&
      (c.recordType === 2 || c.recordType === 3) &&
      !startup
        .slice(
          0,
          startup.findIndex((p) => p.command === c),
        )
        .some(
          (p) =>
            p.command.kind === "physiology" &&
            p.command.recordType === 1 &&
            p.command.driLevel === c.driLevel,
        )
    )
      throw new E("input");
    if (c.kind === "waveform") {
      if (declared) throw new E("input");
      declared = (
        c as Extract<DatexStartupCommand, { kind: "waveform" }>
      ).sampleRatesHz.reduce((a, b) => a + b, 0);
    }
    if (
      !shutdown.some(
        (p) => p.command.kind === c.kind && p.command.driLevel === c.driLevel,
      )
    )
      throw new E("input");
  }
  const expectedDriLevels = integers(o.expectedDriLevels, 0, 255),
    expectedPlugIds =
      o.expectedPlugIds === undefined
        ? undefined
        : integers(o.expectedPlugIds, 0, 65535),
    timeout = bounded(o.timeoutMs ?? 15000, 1, 300000),
    closeBudget = bounded(o.closeTimeoutMs ?? 2000, 30, 30000),
    stopBudget = Math.min(500, Math.floor(closeBudget / 3)),
    portBudget = closeBudget - stopBudget;
  const metadata = snapshotDatexMetadata({
    profile: decoded.profile,
    maxRecordBytes: decoded.maxRecordBytes,
    maxSubrecords: decoded.maxSubrecords,
    maxChunkBytes: o.maxChunkBytes,
    mode: o.mode,
    readiness: "host-writes-completed",
    startupRequests: startup.length,
    shutdownRequests: shutdown.length,
    expectedDriLevels,
    expectedPlugIds,
    declaredWaveformSamplesPerSecond: declared,
  }) as ReturnType<DatexActiveSession["metadata"]>;
  const callerSignal = o.signal as AbortSignal | undefined;
  if (callerSignal?.aborted) throw new E("aborted");
  const life = new AbortController();
  let owned: Awaited<ReturnType<typeof openOwnedDatexFeed>> | undefined,
    opening:
      Promise<Awaited<ReturnType<typeof openOwnedDatexFeed>>> | undefined,
    port: DatexWritePort | undefined;
  let closed = false,
    reading = false,
    writing = false,
    stopsAllowed = false,
    terminal: E | undefined,
    closing: Promise<DatexActiveCloseReport> | undefined,
    setupTimer: ReturnType<typeof setTimeout> | undefined;
  let startupAttempted = 0,
    startupCompleted = 0,
    stopAttempted = 0,
    stopCompleted = 0,
    observedRecords = 0,
    lateWriteCompletions = 0;
  const normalize = (e: unknown) => (e instanceof E ? e : new E("transport"));
  const check = () => {
    if (closed || owned?.session.closed)
      throw terminal ?? new E(callerSignal?.aborted ? "aborted" : "closed");
  };
  async function write(encoded: Encoded, phase: "startup" | "shutdown") {
    if (!owned) throw new E("closed");
    await owned.runIo(async () => {
      if (phase === "startup") check();
      else if (!stopsAllowed || owned!.session.closed) throw new E("closed");
      if (writing) throw new E("busy");
      writing = true;
      if (phase === "startup") startupAttempted++;
      else stopAttempted++;
      try {
        await port!.write(encoded.serial.slice());
        if (
          (phase === "startup" && !closed && !owned!.session.closed) ||
          (phase === "shutdown" && stopsAllowed && !owned!.session.closed)
        ) {
          if (phase === "startup") startupCompleted++;
          else stopCompleted++;
        } else lateWriteCompletions++;
      } finally {
        writing = false;
      }
    });
  }
  const aborted = () => {
    terminal = new E("aborted");
    void close();
  };
  function close(): Promise<DatexActiveCloseReport> {
    if (closing) return closing;
    closed = true;
    clearTimeout(setupTimer);
    callerSignal?.removeEventListener("abort", aborted);
    closing = (async () => {
      let failure: DatexActiveCloseReport["stopFailure"] = "none";
      if (!owned) {
        life.abort();
        let timer: ReturnType<typeof setTimeout> | undefined;
        let receipt;
        try {
          receipt = await Promise.race([
            opening?.then((v) => v.session.close()).catch(() => undefined),
            new Promise<undefined>((resolve) => {
              timer = setTimeout(() => resolve(undefined), closeBudget);
            }),
          ]);
        } finally {
          clearTimeout(timer);
        }
        return Object.freeze({
          ...(receipt ?? {
            forced: true,
            portClosed: false,
            partialBytes: 0,
            nativeAcquisitionStopped: false as const,
          }),
          startupWritesAttempted: startupAttempted,
          startupWritesCompleted: startupCompleted,
          stopWritesAttempted: stopAttempted,
          stopWritesCompleted: stopCompleted,
          stopWritesSkipped: startupAttempted
            ? shutdown.length - stopCompleted
            : 0,
          stopFailure: startupAttempted ? "closed" : "none",
          nativeRequestAcknowledged: false as const,
        });
      }
      const needed = startupAttempted > 0;
      if (needed) {
        if (writing) failure = "in-flight";
        else if (owned.session.closed) failure = "closed";
        else {
          stopsAllowed = true;
          let timer: ReturnType<typeof setTimeout> | undefined;
          const stops = (async () => {
            for (const p of shutdown) {
              if (!stopsAllowed) throw new E("closed");
              await write(p.encoded, "shutdown");
            }
          })();
          try {
            await Promise.race([
              stops,
              new Promise<never>((_, reject) => {
                timer = setTimeout(() => {
                  stopsAllowed = false;
                  reject(new E("deadline"));
                }, stopBudget);
              }),
            ]);
          } catch (error) {
            failure =
              error instanceof E && error.code === "deadline"
                ? "deadline"
                : error instanceof E && error.code === "closed"
                  ? "closed"
                  : "transport";
          } finally {
            stopsAllowed = false;
            clearTimeout(timer);
          }
        }
      }
      const receipt = await owned.session.close();
      life.abort();
      return Object.freeze({
        ...receipt,
        forced: receipt.forced || failure !== "none",
        startupWritesAttempted: startupAttempted,
        startupWritesCompleted: startupCompleted,
        stopWritesAttempted: stopAttempted,
        stopWritesCompleted: stopCompleted,
        stopWritesSkipped: needed ? shutdown.length - stopCompleted : 0,
        stopFailure: failure,
        nativeRequestAcknowledged: false as const,
      });
    })();
    return closing;
  }
  callerSignal?.addEventListener("abort", aborted, { once: true });
  setupTimer = setTimeout(() => {
    terminal = new E("deadline");
    void close();
  }, timeout);
  opening = openOwnedDatexFeed({
    profile: decoded.profile,
    maxRecordBytes: decoded.maxRecordBytes,
    maxSubrecords: decoded.maxSubrecords,
    maxChunkBytes: metadata.maxChunkBytes,
    mode: "passive-authorized-serial",
    source,
    signal: life.signal,
    timeoutMs: timeout,
    closeTimeoutMs: portBudget,
    openPort: async (signal) => {
      const p = await (o.openPort as DatexActiveOptions["openPort"])(
        Object.freeze({
          signal,
          settings: datexSerialSettings,
          timeoutMs: timeout,
          closeTimeoutMs: portBudget,
        }),
      );
      // Ownership is acquired by the shared owner before command dispatch. A missing writer is rejected without closing somebody else's port.
      port = p;
      return p;
    },
  });
  try {
    owned = await opening;
    check();
    if (typeof port?.write !== "function") throw new E("input");
    for (const p of startup) {
      check();
      await write(p.encoded, "startup");
    }
    check();
    clearTimeout(setupTimer);
    return Object.freeze({
      source,
      get closed() {
        return closed || owned!.session.closed;
      },
      metadata: () => metadata,
      plan: () =>
        Object.freeze({
          startup: Object.freeze(
            startup.map((p) => p.command as DatexStartupCommand),
          ),
          shutdown: Object.freeze(
            shutdown.map((p) => p.command as DatexShutdownCommand),
          ),
        }),
      stats: () =>
        Object.freeze({
          ...owned!.session.stats(),
          observedRecords,
          startupWritesAttempted: startupAttempted,
          startupWritesCompleted: startupCompleted,
          stopWritesAttempted: stopAttempted,
          stopWritesCompleted: stopCompleted,
          writing,
          lateWriteCompletions,
        }),
      async read(): Promise<DatexReading> {
        check();
        if (reading) throw new E("busy");
        reading = true;
        try {
          const r = await owned!.session.read();
          check();
          if (!expectedDriLevels.includes(r.frame.record.header.driLevel))
            throw new E("capability");
          if (
            expectedPlugIds &&
            !expectedPlugIds.includes(r.frame.record.header.plugId)
          )
            throw new E("ownership");
          observedRecords++;
          return r;
        } catch (error) {
          terminal ??= normalize(error);
          await close();
          throw terminal;
        } finally {
          reading = false;
        }
      },
      close,
    });
  } catch (error) {
    terminal ??= normalize(error);
    const receipt = Object.freeze(await close());
    throw new DatexStartupError(terminal.code, receipt);
  }
}
