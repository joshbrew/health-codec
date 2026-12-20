import {
  openByteSession,
  runByteSessionIo,
} from "../../../local/byte-session.js";
import { createMentalabPacketDecoder, mwBytes } from "./codec.js";
import {
  MentalabWireError,
  type MentalabWirePacket,
  type MentalabWireInfo,
  type MentalabWireDiagnostics,
} from "./types.js";
import { mentalabNativeConfig } from "./native-config.js";
import { openMentalabNativePort, mentalabFifo } from "./native-port.js";
import {
  encodeMentalabCommand,
  mentalabCommandStamp,
  mentalabUsbStreamCommand,
} from "./commands.js";
import type {
  MentalabControl,
  MentalabNativeOptions,
  MentalabNativeConnection,
  MentalabNativeBatch,
  MentalabNativePort,
  MentalabNativeMetadata,
  MentalabNativeCloseResult,
  MentalabCommand,
  MentalabCommandReceipt,
  MentalabSampleRate,
} from "./native-types.js";

/** Native packet allocation accounting:each backing buffer once,plus conservative scalar/structure storage. Not a total JS/driver heap bound. */
function retained(value: unknown): number {
  const seen = new Set<object>(),
    buffers = new Set<ArrayBuffer>();
  let total = 0;
  function walk(v: unknown) {
    if (typeof v === "string") {
      total += v.length * 2 + 16;
      return;
    }
    if (!v || typeof v !== "object") {
      total += 8;
      return;
    }
    if (seen.has(v)) return;
    seen.add(v);
    total += 32;
    if (ArrayBuffer.isView(v)) {
      const buffer = v.buffer as ArrayBuffer;
      if (!buffers.has(buffer)) {
        buffers.add(buffer);
        total += buffer.byteLength;
      }
      return;
    }
    for (const [key, item] of Object.entries(v)) {
      total += key.length * 2 + 16;
      walk(item);
    }
  }
  walk(value);
  return total;
}
/** Owned live acquisition over selected GATT/USB or an explicit host duplex port.
 * Exactly one physical parser/reader;commands observe snapshots without draining the bounded raw FIFO.
 */
export async function connectMentalabNative<
  const G extends readonly MentalabControl[] = readonly [],
>(input: MentalabNativeOptions<G>): Promise<MentalabNativeConnection<G>> {
  const c = mentalabNativeConfig(input),
    decoder = createMentalabPacketDecoder(c.wire),
    life = new AbortController(),
    fifo = mentalabFifo<MentalabNativeBatch>(
      c.limits.maxQueuedPackets,
      c.limits.maxQueuedBytes,
    );
  let port: MentalabNativePort | undefined,
    inner:
      | Awaited<
          ReturnType<
            typeof openByteSession<
              MentalabWirePacket,
              MentalabWireDiagnostics,
              {
                packet: MentalabWirePacket;
                source: typeof c.source;
                receivedTimeMs: number;
                receivedPacketIndex: number;
                diagnostics: MentalabWireDiagnostics;
                done: false;
              },
              MentalabWireError
            >
          >
        >
      | undefined;
  let closed = false,
    terminal: MentalabWireError | undefined,
    closing: Promise<MentalabNativeCloseResult> | undefined,
    pump: Promise<void> | undefined,
    reading = false,
    commandBusy = false;
  let usbStartAttempted = false,
    writing = false;
  // A host duplex implementation need not serialize writes. Never overlap USB
  // cleanup with an unresolved setting/start write; disconnect and quarantine it.
  async function write(bytes: Uint8Array) {
    if (writing) throw new MentalabWireError("busy");
    writing = true;
    try {
      await port!.write(bytes);
    } finally {
      writing = false;
    }
  }
  let preparing = c.protocol === "usb",
    discardedStartupBytes = 0,
    lastDiscard = performance.now(),
    delivered = 0,
    discarded = 0,
    discardedCost = 0,
    operationIndex = 0;
  let latestInfo: MentalabWireInfo | null = null,
    observedInfoId: number | null = null,
    lastCommand:
      | {
          -readonly [
            K in keyof NonNullable<
              MentalabNativeMetadata["native"]["lastCommand"]
            >
          ]: NonNullable<MentalabNativeMetadata["native"]["lastCommand"]>[K];
        }
      | null = null;
  const prep =
    c.protocol === "usb"
      ? {
          stopWriteCompleted: false,
          discardedBytes: 0,
          minimumSettleMs: 1000 as const,
          requiredQuietMs: 100 as const,
          startWriteCompleted: false,
          deviceStoppedConfirmed: false as const,
        }
      : null;
  const cancels = new Set<(e: MentalabWireError) => void>(),
    wake = new Set<() => void>();
  let resolveInfo!: () => void, rejectInfo!: (e: unknown) => void;
  const infoReady = new Promise<void>((res, rej) => {
    resolveInfo = res;
    rejectInfo = rej;
  });
  void infoReady.catch(() => {});
  type Transaction = {
    encoded: ReturnType<typeof encodeMentalabCommand>;
    index: number;
    eligible: boolean;
    ack: Extract<MentalabWirePacket, { kind: "ack" }> | null;
    status: Extract<MentalabWirePacket, { kind: "command-status" }> | null;
    resolve: () => void;
    reject: (e: unknown) => void;
  };
  let tx: Transaction | undefined;
  const normalize = (e: unknown) =>
    e instanceof MentalabWireError ? e : new MentalabWireError("transport");
  const check = () => {
    if (closed) throw terminal ?? new MentalabWireError("closed");
  };
  function bounded<T>(fn: () => Promise<T>, ms: number): Promise<T> {
    return new Promise((resolve, reject) => {
      try {
        check();
      } catch (e) {
        reject(e);
        return;
      }
      let done = false;
      const finish = (e?: MentalabWireError, v?: T) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          cancels.delete(cancel);
          e ? reject(e) : resolve(v as T);
        },
        cancel = (e: MentalabWireError) => finish(e);
      const timer = setTimeout(() => {
        const e = new MentalabWireError("deadline");
        finish(e);
        fail(e);
      }, ms);
      cancels.add(cancel);
      Promise.resolve()
        .then(() => {
          check();
          return fn();
        })
        .then(
          (v) => finish(undefined, v),
          (e) => finish(normalize(e)),
        );
    });
  }
  function fail(e: unknown) {
    terminal ??= normalize(e);
    void close();
  }
  async function close(): Promise<MentalabNativeCloseResult> {
    if (closing) return closing;
    closed = true;
    c.signal?.removeEventListener("abort", aborted);
    rejectInfo(terminal ?? new MentalabWireError("closed"));
    tx?.reject(terminal ?? new MentalabWireError("closed"));
    for (const cancel of [...cancels])
      cancel(terminal ?? new MentalabWireError("closed"));
    for (const notify of wake) notify();
    wake.clear();
    const removed = fifo.clear();
    discarded += removed.count;
    discardedCost += removed.bytes;
    closing = (async () => {
      const start = performance.now();
      let stop: boolean | null = c.protocol === "usb" ? false : null;
      if (
        c.protocol === "usb" &&
        port &&
        inner &&
        !inner.closed &&
        !writing &&
        usbStartAttempted
      ) {
        let stopTimer: ReturnType<typeof setTimeout> | undefined;
        try {
          await Promise.race([
            runByteSessionIo(inner, () =>
              write(mentalabUsbStreamCommand(false)),
            ),
            new Promise(
              (_, reject) =>
                (stopTimer = setTimeout(
                  () => reject(new MentalabWireError("deadline")),
                  c.limits.closeTimeoutMs,
                )),
            ),
          ]);
          stop = true;
        } catch {
          /* Transport receipt remains false;hardware stop is never asserted. */
        } finally {
          clearTimeout(stopTimer);
        }
      }
      life.abort();
      const remaining = Math.max(
        1,
        c.limits.closeTimeoutMs - (performance.now() - start),
      );
      let timer: ReturnType<typeof setTimeout> | undefined;
      let report:
        Awaited<ReturnType<NonNullable<typeof inner>["close"]>> | undefined;
      try {
        report = await Promise.race([
          inner?.close(),
          new Promise<undefined>((resolve) => {
            timer = setTimeout(() => resolve(undefined), remaining);
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
      const forced =
        !report ||
        report.forced ||
        (c.protocol === "usb" && usbStartAttempted && stop !== true);
      return {
        forced,
        portClosed: report?.portClosed ?? port?.closed ?? false,
        partialBytes: report?.partialBytes ?? decoder.stats().pendingBytes,
        nativeAcquisitionStopped: false,
        usbStopWriteCompleted: stop,
        discardedPackets: discarded,
        discardedRetainedBytes: discardedCost,
        ...(terminal ? { failure: { code: terminal.code } } : {}),
      };
    })();
    return closing;
  }
  function aborted() {
    fail(new MentalabWireError("aborted"));
  }
  c.signal?.addEventListener("abort", aborted, { once: true });
  if (c.signal?.aborted) aborted();
  const gate = {
    stats: (): MentalabWireDiagnostics => ({
      ...decoder.stats(),
      receivedBytes: decoder.stats().receivedBytes + discardedStartupBytes,
    }),
    feed: (
      bytes: Uint8Array,
      emit: (p: MentalabWirePacket) => boolean | void,
    ) => {
      if (closed) return mwBytes(bytes).length;
      if (preparing) {
        const b = mwBytes(bytes);
        discardedStartupBytes += b.length;
        lastDiscard = performance.now();
        if (prep) prep.discardedBytes = discardedStartupBytes;
        return b.length;
      }
      return decoder.feed(bytes, emit);
    },
  };
  function inspect(packet: MentalabWirePacket) {
    if (packet.kind === "info") {
      const pin = c.expectedInfo;
      if (
        pin &&
        ((pin.id !== undefined && packet.id !== pin.id) ||
          (pin.firmwareWord !== undefined &&
            packet.data.firmwareWord !== pin.firmwareWord) ||
          (pin.boardId !== undefined && packet.data.boardId !== pin.boardId))
      )
        throw new MentalabWireError("ownership");
      latestInfo = structuredClone(packet.data);
      observedInfoId = packet.id;
    }
    const t = tx;
    if (
      !t?.eligible ||
      (packet.kind !== "ack" && packet.kind !== "command-status") ||
      packet.data.opcode !== t.encoded.opcode
    )
      return;
    if (packet.kind === "ack") {
      if (!t.ack) t.ack = structuredClone(packet);
    } else {
      if (!t.ack) throw new MentalabWireError("format");
      if (!t.status) t.status = structuredClone(packet);
    }
    if (lastCommand) {
      lastCommand.ack = t.ack;
      lastCommand.status = t.status;
    }
  }
  function currentMode() {
    return observedInfoId !== null && observedInfoId >= 98
      ? latestInfo?.impedanceMode
        ? ("observed-enabled" as const)
        : ("observed-disabled" as const)
      : ("unknown" as const);
  }
  function delay(ms: number) {
    return new Promise<void>((resolve, reject) => {
      check();
      const cancel = (e: MentalabWireError) => {
        clearTimeout(timer);
        cancels.delete(cancel);
        reject(e);
      };
      const timer = setTimeout(() => {
        cancels.delete(cancel);
        resolve();
      }, ms);
      cancels.add(cancel);
    });
  }

  try {
    check();
    inner = await openByteSession(
      {
        source: c.source,
        signal: life.signal,
        ...c.limits,
        openPort: async (signal) => {
          const p = await openMentalabNativePort(
            { ...input, source: c.source, transport: c.transport, ...c.limits },
            signal,
          );
          if (!p || typeof p.write !== "function")
            throw new MentalabWireError("input");
          port = p;
          return p;
        },
      },
      gate,
      (packet, meta) => ({ ...meta, packet, done: false as const }),
      1,
      MentalabWireError,
    );
    check();
    pump = (async () => {
      let packets = 0;
      while (!closed) {
        // A fast host or packed chunk can fulfill every read in microtasks.
        // Yield across packet boundaries too, not only inside fragmented reads.
        if (packets && packets % 128 === 0) {
          await delay(0);
          check();
        }
        const raw = await inner!.read();
        if (closed) break;
        inspect(raw.packet);
        const cost = retained(raw) + 512, // bounded native provenance/queue-entry allowance
          mode = currentMode();
        fifo.push(
          {
            ...raw,
            native: {
              transport: c.acquisition,
              protocol: c.protocol,
              retainedBytes: cost,
              impedanceMode: mode,
            },
          },
          cost,
        );
        if (raw.packet.kind === "info") resolveInfo();
        if (tx?.ack && tx.status) tx.resolve();
        for (const notify of wake) notify();
        wake.clear();
        packets++;
      }
    })().catch((e) => {
      if (!closed) fail(e);
    });
    if (preparing) {
      await runByteSessionIo(inner, () =>
        write(mentalabUsbStreamCommand(false)),
      );
      prep!.stopWriteCompleted = true;
      const stopAt = performance.now();
      while (true) {
        const ms = Math.max(
          stopAt + 1000 - performance.now(),
          lastDiscard + 100 - performance.now(),
        );
        if (ms <= 0) break;
        await delay(ms);
      }
      preparing = false;
      await runByteSessionIo(inner, () => {
        usbStartAttempted = true;
        return write(mentalabUsbStreamCommand(true));
      });
      prep!.startWriteCompleted = true;
    }
    await bounded(() => infoReady, c.limits.timeoutMs);
    check();
  } catch (e) {
    terminal ??= normalize(e);
    await close();
    if (inner) void inner.close();
    throw terminal;
  }
  async function execute(
    command: MentalabCommand,
  ): Promise<MentalabCommandReceipt> {
    check();
    if (commandBusy) throw new MentalabWireError("busy");
    const encoded = encodeMentalabCommand(command, new Uint8Array(4));
    try {
      encoded.bytes.set(mentalabCommandStamp(c.commandTimeNs()), 4);
    } catch {
      throw new MentalabWireError("input");
    }
    commandBusy = true;
    const index = operationIndex++;
    let resolve!: () => void, reject!: (e: unknown) => void;
    const replies = new Promise<void>((r, j) => {
      resolve = r;
      reject = j;
    });
    void replies.catch(() => {});
    const transaction: Transaction = {
      encoded,
      index,
      eligible: false,
      ack: null,
      status: null,
      resolve,
      reject,
    };
    tx = transaction;
    lastCommand = {
      command: structuredClone(encoded),
      operationIndex: index,
      state: "pending",
      ack: null,
      status: null,
    };
    try {
      await bounded(async () => {
        await runByteSessionIo(inner!, () => {
          transaction.eligible = true;
          return write(encoded.bytes.slice());
        });
        await replies;
      }, c.limits.commandTimeoutMs);
      check();
      if (!transaction.ack || !transaction.status)
        throw new MentalabWireError("format");
      lastCommand.state = "replies-received";
      return {
        ...encoded,
        operationIndex: index,
        transportWriteCompleted: true,
        ack: structuredClone(transaction.ack),
        status: structuredClone(transaction.status),
        applied: "not-established",
      };
    } catch (e) {
      lastCommand.state = "failed";
      fail(e);
      throw normalize(e);
    } finally {
      if (tx === transaction) tx = undefined;
      commandBusy = false;
    }
  }
  const methods: Record<string, unknown> = {};
  for (const grant of c.controls) {
    if (grant === "samplingRate")
      methods.setSamplingRate = (sampleRateHz: MentalabSampleRate) =>
        execute({ kind: "samplingRate", sampleRateHz });
    else if (grant === "impedance")
      methods.setImpedanceMode = (enabled: boolean) =>
        execute({ kind: "impedance", enabled });
    else if (grant === "testSignal")
      methods.setTestSignal = (channelMask: number) =>
        execute({ kind: "testSignal", channelMask });
    else if (grant === "formatMemory")
      methods.formatMemory = () => execute({ kind: "formatMemory" });
    else methods.resetSettings = () => execute({ kind: "resetSettings" });
  }
  return Object.freeze({
    source: c.source,
    get closed() {
      return closed;
    },
    get lastFailure() {
      return terminal;
    },
    close,
    stats: () => ({
      ...gate.stats(),
      failed: !!terminal || gate.stats().failed,
      queuedPackets: fifo.size,
      queuedBytes: fifo.bytes,
      peakQueuedPackets: fifo.peakCount,
      peakQueuedBytes: fifo.peakBytes,
      deliveredPackets: delivered,
      discardedPackets: discarded,
    }),
    metadata: () =>
      structuredClone({
        profile: c.wire.profile,
        timestampBytes: c.wire.timestampBytes,
        acquisition: c.acquisition,
        latestInfo,
        native: {
          protocol: c.protocol,
          observedInfoId,
          expectedInfo: c.expectedInfo ?? null,
          controls: c.controls,
          usbPreparation: prep,
          lastCommand,
        },
      }),
    async read() {
      check();
      if (reading) throw new MentalabWireError("busy");
      reading = true;
      try {
        return await bounded(async () => {
          while (!closed) {
            const batch = fifo.shift();
            if (batch) {
              delivered++;
              return batch;
            }
            await new Promise<void>((resolve) => wake.add(resolve));
          }
          check();
          throw new MentalabWireError("closed");
        }, c.limits.timeoutMs);
      } finally {
        reading = false;
      }
    },
    ...methods,
  }) as unknown as MentalabNativeConnection<G>;
}
