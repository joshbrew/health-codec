import {
  connectDatagramFeed,
  type DatagramFeed,
  type SourceDatagram,
} from "../../local/datagrams.js";
import { fields, integer } from "./binary.js";
import {
  IntellivueError as E,
  type IntellivueDataExportFrame,
} from "./types.js";
import { decodeIntellivueDataExport } from "./codec.js";
import {
  encodeIntellivueAssociationRequest,
  decodeIntellivueAssociation,
  negotiateIntellivueAssociation,
  encodeIntellivueAssociationControl,
} from "./association.js";
import {
  decodeIntellivueMdsCreate,
  encodeIntellivueMdsCreateResult,
  encodeIntellivuePollRequest,
  type IntellivueMdsCreate,
  type IntellivuePollRequestOptions,
} from "./commands.js";
import { createIntellivueTransactionTracker } from "./transactions.js";
import {
  snapshotIntellivueSource,
  snapshotIntellivueMetadata,
  type IntellivueSessionMetadata,
  type IntellivueReading,
} from "./session.js";
import type {
  IntellivueAssociationFrame,
  IntellivueAssociationRequestOptions,
  IntellivueNegotiatedAssociation,
} from "./association-types.js";
import type {
  IntellivueActiveOptions,
  IntellivueActivePoll,
  IntellivueActiveSession,
  IntellivueActiveCloseReport,
} from "./active-types.js";
type Packet = {
  readonly index: number;
  readonly receivedTimeMs: number;
  readonly peer: Readonly<{ address: string; port: number }>;
} & (
  | { readonly kind: "data"; readonly frame: IntellivueDataExportFrame }
  | { readonly kind: "control"; readonly frame: IntellivueAssociationFrame }
);
const classes: Readonly<Record<string, number>> = Object.freeze({
  numerics: 6,
  waves: 9,
  alerts: 54,
  "patient-demographics": 42,
  mds: 33,
});
/** Internal canonical IP comparison,never DNS. */
export function intellivuePeerAddress(value: unknown): string {
  if (typeof value !== "string" || !value.length || value.length > 64)
    throw new E("input");
  if (value.includes(":")) {
    if (!/^[0-9a-fA-F:.]+$/.test(value)) throw new E("input");
    try {
      const host = new URL("http://[" + value + "]/").hostname;
      if (host === "[::]" || host.startsWith("[ff")) throw new E("input");
      return host;
    } catch {
      throw new E("input");
    }
  }
  const parts = value.split(".");
  if (
    parts.length !== 4 ||
    parts.some((v) => !/^(0|[1-9][0-9]{0,2})$/.test(v) || Number(v) > 255) ||
    Number(parts[0]) >= 224 ||
    value === "0.0.0.0"
  )
    throw new E("input");
  return value;
}
function polls(input: unknown): readonly IntellivueActivePoll[] {
  if (!Array.isArray(input) || !input.length || input.length > 8)
    throw new E("input");
  const out: IntellivueActivePoll[] = [];
  for (let i = 0; i < input.length; i++) {
    const d = Object.getOwnPropertyDescriptor(input, String(i));
    if (!d || !("value" in d)) throw new E("input");
    const p = fields(d.value, [
      "kind",
      "objectType",
      "attributeGroup",
      "intervalMs",
      "activePeriodTicks125us",
      "maximumObjects",
    ]);
    if (
      (p.kind !== "single" && p.kind !== "extended") ||
      typeof p.objectType !== "string" ||
      !Object.hasOwn(classes, p.objectType)
    )
      throw new E("input");
    if (
      p.kind === "single" &&
      (p.activePeriodTicks125us !== undefined || p.maximumObjects !== undefined)
    )
      throw new E("input");
    if (
      p.kind === "extended" &&
      !["numerics", "waves", "alerts"].includes(p.objectType)
    )
      throw new E("input");
    out.push(
      Object.freeze({
        ...p,
        attributeGroup: integer(p.attributeGroup, 0, 65535),
        intervalMs: integer(p.intervalMs ?? 1000, 1000, 300000),
        ...(p.activePeriodTicks125us !== undefined
          ? {
              activePeriodTicks125us: integer(
                p.activePeriodTicks125us,
                1,
                0xffffffff,
              ),
            }
          : {}),
        ...(p.maximumObjects !== undefined
          ? { maximumObjects: integer(p.maximumObjects, 1, 65535) }
          : {}),
      }) as IntellivueActivePoll,
    );
  }
  for (const key of Reflect.ownKeys(input))
    if (
      key !== "length" &&
      (typeof key !== "string" ||
        !/^(0|[1-9][0-9]*)$/.test(key) ||
        Number(key) >= input.length)
    )
      throw new E("input");
  if (
    new Set(out.map((p) => p.objectType + ":" + p.attributeGroup)).size !==
    out.length
  )
    throw new E("input");
  return Object.freeze(out);
}
/** One source-owned read-only association. Maintenance writes run only while a consumer is waiting;no background reader,reconnect or automatic discovery. */
export async function openIntellivueSession(
  input: IntellivueActiveOptions,
): Promise<IntellivueActiveSession> {
  const o = fields(input, [
    "mode",
    "source",
    "peer",
    "association",
    "polls",
    "resultClock",
    "openDatagrams",
    "signal",
    "timeoutMs",
    "closeTimeoutMs",
    "replyTimeoutMs",
    "maxItems",
    "maxFramesPerReply",
    "maxReplyBytes",
    "maxRequests",
  ]);
  if (
    o.mode !== "active-read-only" ||
    typeof o.openDatagrams !== "function" ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new E("input");
  const source = snapshotIntellivueSource(o.source),
    peer = fields(o.peer, ["address", "port"]),
    address = intellivuePeerAddress(peer.address),
    port = integer(peer.port, 1, 65535);
  const original = fields(o.association, [
    "profile",
    "minPollPeriodTicks125us",
    "receiveMtu",
    "transmitMtu",
    "extension",
  ]);
  const offer = Object.freeze({
    ...original,
    ...(original.extension !== undefined
      ? {
          extension: Object.freeze(
            fields(original.extension, [
              "numericPeriod",
              "waveforms",
              "enumerations",
              "dynamicModalities",
            ]),
          ),
        }
      : {}),
  }) as unknown as IntellivueAssociationRequestOptions;
  const request = encodeIntellivueAssociationRequest(offer),
    selected = polls(o.polls),
    clock = fields(o.resultClock, ["kind", "nowTicks125us"]);
  if (
    (clock.kind !== "client-monotonic" && clock.kind !== "host-supplied") ||
    (clock.kind === "client-monotonic" && clock.nowTicks125us !== undefined) ||
    (clock.kind === "host-supplied" &&
      typeof clock.nowTicks125us !== "function")
  )
    throw new E("input");
  const timeout = integer(o.timeoutMs ?? 15000, 1, 300000),
    closeTimeout = integer(o.closeTimeoutMs ?? 2000, 1, 30000),
    replyTimeout = integer(o.replyTimeoutMs ?? 5000, 1, 300000),
    maxItems = integer(o.maxItems ?? 1024, 1, 16384),
    maxRequests = integer(o.maxRequests ?? 32, 1, 64);
  const tracker = createIntellivueTransactionTracker({
    maxTransactions: maxRequests,
    maxFramesPerTransaction: integer(o.maxFramesPerReply ?? 64, 2, 256),
    maxBufferedBytes: integer(o.maxReplyBytes ?? 1048576, 16, 16777216),
    maxLifetimeMs: replyTimeout,
  });
  const life = new AbortController(),
    started = performance.now(),
    signal = o.signal as AbortSignal | undefined;
  let feed: DatagramFeed<Packet> | undefined,
    closed = false,
    busy = false,
    closing: Promise<IntellivueActiveCloseReport> | undefined,
    idle: ReturnType<typeof setTimeout> | undefined,
    terminal: E | undefined;
  let accepted: IntellivueNegotiatedAssociation | undefined,
    metadata: IntellivueSessionMetadata | undefined,
    latest: IntellivueMdsCreate | undefined,
    initial: IntellivueReading | undefined,
    control: IntellivueAssociationFrame | undefined;
  let released = false,
    abortSent = false,
    discarded = 0,
    sent = 0,
    pollCount = 0,
    keepalives = 0,
    lastSend = performance.now(),
    counter = 0;
  let remoteError:
      Extract<IntellivueDataExportFrame, { kind: "error" }> | undefined,
    heartbeatFailed = false;
  type Plan = {
    definition: IntellivueActivePoll;
    current?: number;
    failed: boolean;
  };
  type Pending = {
    plan?: Plan;
    objectCode: number;
    group: number;
    number: number;
    kind: "single" | "extended";
    period?: number;
    expires: number;
    refresh: number;
    first: boolean;
    deadline: number;
    sequence: number;
    groupSequence?: number;
  };
  const plans: Plan[] = selected.map((definition) => ({
      definition,
      failed: false,
    })),
    pending = new Map<number, Pending>(),
    lastObjectSend = new Map<number, number>();
  const check = () => {
    if (closed || life.signal.aborted) throw terminal ?? new E("closed");
  };
  function retire() {
    tracker.close();
    pending.clear();
    clearTimeout(idle);
    signal?.removeEventListener("abort", aborted);
  }
  function fail(e: unknown) {
    if (!terminal) terminal = e instanceof E ? e : new E("transport");
    closed = true;
    retire();
    life.abort();
    void feed?.close();
  }
  const aborted = () => {
    if (accepted && metadata && !busy && !closed) void close();
    else if (!closing) fail(new E("aborted"));
  };
  signal?.addEventListener("abort", aborted, { once: true });
  if (signal?.aborted) {
    aborted();
    throw terminal;
  }
  const nowTicks = () =>
    clock.kind === "client-monotonic"
      ? Math.floor((performance.now() - started) * 8) >>> 0
      : integer((clock.nowTicks125us as () => number)(), 0, 0xffffffff);
  const reading = (p: Extract<Packet, { kind: "data" }>): IntellivueReading =>
    Object.freeze({
      source,
      frame: p.frame,
      receivedTimeMs: p.receivedTimeMs,
      receivedDatagramIndex: p.index,
      peer: p.peer,
    });
  function armIdle() {
    clearTimeout(idle);
    if (accepted && !closed)
      idle = setTimeout(
        () => fail(new E("deadline")),
        Math.max(
          1,
          lastSend + accepted.associationTimeoutMs - performance.now(),
        ),
      );
  }
  async function write(bytes: Uint8Array) {
    check();
    await feed!.write(bytes);
    check();
    sent++;
    lastSend = performance.now();
    armIdle();
  }
  async function operate<T>(fn: () => Promise<T>): Promise<T> {
    check();
    if (busy) throw new E("busy");
    busy = true;
    let timer: ReturnType<typeof setTimeout>;
    try {
      return await Promise.race([
        Promise.resolve().then(fn),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            const e = new E("deadline");
            fail(e);
            reject(e);
          }, timeout);
        }),
      ]);
    } catch (e) {
      if (
        !closed &&
        !metadata &&
        control?.kind === "accepted" &&
        feed &&
        !feed.closed
      ) {
        let stop: ReturnType<typeof setTimeout> | undefined;
        try {
          await Promise.race([
            feed.write(encodeIntellivueAssociationControl("abort")).then(() => {
              abortSent = true;
            }),
            new Promise<void>((resolve) => {
              stop = setTimeout(resolve, closeTimeout);
            }),
          ]);
        } catch {
        } finally {
          clearTimeout(stop);
        }
      }
      fail(e);
      await close(false);
      throw terminal;
    } finally {
      clearTimeout(timer!);
      busy = false;
    }
  }
  function snapshotPacket(d: SourceDatagram, index: number): Packet {
    if (
      !Number.isSafeInteger(index + 1) ||
      !d.peer ||
      intellivuePeerAddress(d.peer.address) !== address ||
      d.peer.port !== port
    )
      throw new E("format");
    const base = {
      index,
      receivedTimeMs: d.receivedTimeMs,
      peer: Object.freeze({ address: d.peer.address, port: d.peer.port }),
    };
    if (d.bytes[0] !== 0xe1)
      return Object.freeze({
        ...base,
        kind: "control",
        frame: decodeIntellivueAssociation(d.bytes, {
          profile: offer.profile,
          maxItems,
        }),
      });
    // The largest documented SP/RO/linked envelope is16bytes;also fence error/unknown operations before decoding their bodies.
    if (accepted && d.bytes.length > accepted.receiveMtu + 16) throw new E('capacity');
    const frame = decodeIntellivueDataExport(d.bytes, {
      profile: offer.profile,
      contextId: 2,
      maxItems,
    });
    if (
      accepted &&
      (frame.kind === "invoke" ||
        frame.kind === "result" ||
        frame.kind === "linked-result") &&
      frame.commandLength > accepted.receiveMtu
    )
      throw new E("capacity");
    return Object.freeze({ ...base, kind: "data", frame });
  }
  async function acknowledge(p: Extract<Packet, { kind: "data" }>) {
    latest = decodeIntellivueMdsCreate(p.frame, { maxItems });
    await write(encodeIntellivueMdsCreateResult(latest, nowTicks()));
  }
  async function handleControl(
    p: Extract<Packet, { kind: "control" }>,
  ): Promise<never> {
    control = p.frame;
    if (control.kind === "release-request") {
      await write(encodeIntellivueAssociationControl("release-response"));
      released = true;
    }
    fail(new E(control.kind === "abort" ? "association-aborted" : "closed"));
    throw terminal;
  }
  function interval(plan: Plan) {
    return Math.max(
      plan.definition.intervalMs ?? 1000,
      accepted!.minPollPeriodTicks125us / 8,
    );
  }
  function nextId() {
    for (let n = 0; n < 65536; n++) {
      counter = (counter + 1) & 65535;
      if (!pending.has(counter)) return counter;
    }
    throw new E("capacity");
  }
  async function issue(plan?: Plan) {
    if (pending.size >= maxRequests) throw new E("capacity");
    const def = plan?.definition ?? {
      kind: "single" as const,
      objectType: "alerts" as const,
      attributeGroup: 0x0811,
    };
    const id = nextId(),
      time = performance.now(),
      period =
        def.activePeriodTicks125us === undefined
          ? undefined
          : def.activePeriodTicks125us / 8;
    const state: Pending = {
      plan,
      objectCode: classes[def.objectType],
      group: def.attributeGroup,
      number: id,
      kind: def.kind,
      period,
      expires: period === undefined ? Infinity : time + period + replyTimeout,
      refresh: period === undefined ? Infinity : time + period * 0.75,
      first: true,
      deadline: time + replyTimeout,
      sequence: 0,
    };
    const { intervalMs: _, ...wire } = def;
    const bytes = encodeIntellivuePollRequest({
      ...wire,
      profile: offer.profile,
      mds: latest!,
      invokeId: id,
      pollNumber: id,
      negotiated: accepted,
    } as IntellivuePollRequestOptions);
    pending.set(id, state);
    if (plan) plan.current = id;
    // intervalMs is coordinator policy,not a wire field.
    await write(bytes);
    lastObjectSend.set(state.objectCode, performance.now());
    pollCount++;
    if (!plan) keepalives++;
  }
  function dueTime(plan: Plan) {
    const p =
      plan.current === undefined ? undefined : pending.get(plan.current);
    return Math.max(
      p?.refresh ?? 0,
      (lastObjectSend.get(classes[plan.definition.objectType]) ?? -Infinity) +
        interval(plan),
    );
  }
  async function maintain() {
    check();
    if (heartbeatFailed || (plans.every((p) => p.failed) && pending.size === 0))
      throw new E("remote-error");
    const now = performance.now();
    tracker.check(now);
    for (const [id, p] of pending) {
      if (p.first && now >= p.deadline) throw new E("deadline");
      if (now >= p.expires) {
        pending.delete(id);
        if (p.plan?.current === id) p.plan.current = undefined;
      }
    }
    for (const plan of plans)
      if (!plan.failed && performance.now() >= dueTime(plan)) await issue(plan);
    const heartbeat = lastSend + accepted!.associationTimeoutMs / 2;
    if (
      performance.now() >= heartbeat &&
      ![...pending.values()].some((p) => !p.plan) &&
      performance.now() >= (lastObjectSend.get(54) ?? -Infinity) + 1000
    )
      await issue();
  }
  function nextMaintenance() {
    const now = performance.now(),
      times = [lastSend + accepted!.associationTimeoutMs / 2];
    for (const plan of plans) if (!plan.failed) times.push(dueTime(plan));
    for (const p of pending.values()) {
      if (p.first) times.push(p.deadline);
      if (Number.isFinite(p.expires)) times.push(p.expires);
    }
    // A heartbeat already outstanding or rate-limited waits for its actual deadline/slot.
    if (times[0] <= now)
      times[0] = Math.max(now + 100, (lastObjectSend.get(54) ?? 0) + 1000);
    return Math.max(
      1,
      Math.min(...times.filter((t) => Number.isFinite(t))) - now,
    );
  }
  async function nextPacket(): Promise<Packet> {
    await maintain();
    check();
    let delivered: Packet | undefined,
      error: unknown,
      wake: (() => void) | undefined;
    // Exactly one handler on the native read;maintenance never adds promise listeners or starts another reader.
    void feed!.read().then(
      (p) => {
        delivered = p;
        wake?.();
      },
      (e) => {
        error = e;
        wake?.();
      },
    );
    for (;;) {
      if (error) throw error;
      check();
      if (delivered) return delivered;
      let timer: ReturnType<typeof setTimeout> | undefined;
      await new Promise<void>((resolve) => {
        wake = resolve;
        timer = setTimeout(resolve, nextMaintenance());
      });
      clearTimeout(timer);
      wake = undefined;
      if (error) throw error;
      check();
      if (delivered) return delivered;
      await maintain();
    }
  }
  function correlate(frame: IntellivueDataExportFrame) {
    if (
      frame.kind !== "result" &&
      frame.kind !== "linked-result" &&
      frame.kind !== "error"
    )
      throw new E("format");
    const p = pending.get(frame.invokeId);
    if (!p) throw new E("format");
    if (frame.kind === "error") {
      remoteError = frame;
      pending.delete(frame.invokeId);
      if (p.plan) {
        p.plan.failed = true;
        p.plan.current = undefined;
      } else heartbeatFailed = true;
      return;
    }
    const c = frame.command;
    if (
      frame.commandType !== 7 ||
      c.kind !== "action" ||
      !c.poll ||
      c.actionType !== (p.kind === "single" ? 3094 : 61755) ||
      (["objectClass", "contextId", "handle"] as const).some(
        (k) => c.object[k] !== latest!.object[k],
      ) ||
      c.poll.pollNumber !== p.number ||
      c.poll.polledObjectType.partition !== 1 ||
      c.poll.polledObjectType.code !== p.objectCode ||
      c.poll.polledAttributeGroup !== p.group
    )
      throw new E("format");
    if (
      p.kind === "extended" &&
      c.poll.sequenceNumber !== (p.groupSequence ?? p.sequence)
    )
      throw new E("format");
    const result = tracker.push(frame);
    if (result.kind === "pending") {
      p.groupSequence = c.poll.sequenceNumber ?? undefined;
      return;
    }
    p.groupSequence = undefined;
    p.first = false;
    p.sequence = (p.sequence + 1) & 65535;
    if (p.period === undefined) {
      pending.delete(frame.invokeId);
      if (p.plan?.current === frame.invokeId) p.plan.current = undefined;
    }
  }
  async function close(graceful = true): Promise<IntellivueActiveCloseReport> {
    if (closing) return closing;
    const wasBusy = busy,
      canRelease = graceful && !closed && accepted !== undefined;
    terminal ??= new E("closed");
    closed = true;
    retire();
    closing = (async () => {
      const stopAt = performance.now() + closeTimeout;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const exchange = async () => {
        if (!canRelease) return;
        if (wasBusy) {
          try {
            await feed!.write(encodeIntellivueAssociationControl("abort"));
            abortSent = true;
          } catch {}
          return;
        }
        try {
          await feed!.write(
            encodeIntellivueAssociationControl("release-request"),
          );
          for (let n = 0; n < 256; n++) {
            const p = await feed!.read();
            if (p.kind === "control") {
              control = p.frame;
              if (control.kind === "release-response") {
                released = true;
                return;
              }
              if (control.kind === "release-request") {
                await feed!.write(
                  encodeIntellivueAssociationControl("release-response"),
                );
                released = true;
                return;
              }
              if (control.kind === "abort") return;
            }
            discarded++;
          }
        } catch {}
      };
      await Promise.race([
        exchange(),
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, Math.max(1, stopAt - performance.now()));
        }),
      ]);
      clearTimeout(timer);
      life.abort();
      const cleanup = feed?.close();
      let report:
        Awaited<ReturnType<NonNullable<typeof feed>["close"]>> | undefined;
      if (cleanup) {
        let t: ReturnType<typeof setTimeout> | undefined;
        report = await Promise.race([
          cleanup,
          new Promise<undefined>((resolve) => {
            t = setTimeout(
              () => resolve(undefined),
              Math.max(0, stopAt - performance.now()),
            );
          }),
        ]);
        clearTimeout(t);
      }
      return Object.freeze({
        forced:
          !report || report.forced || (!released && accepted !== undefined),
        portClosed: report?.portClosed ?? false,
        nativeAcquisitionStopped: false,
        associationReleased: released,
        abortSent,
        discardedDuringClose: discarded,
      });
    })();
    return closing;
  }
  await operate(async () => {
    feed = await connectDatagramFeed(
      {
        source,
        openDatagrams:
          o.openDatagrams as IntellivueActiveOptions["openDatagrams"],
        signal: life.signal,
        timeoutMs: timeout,
        closeTimeoutMs: closeTimeout,
        maxDatagramBytes: 1380,
        maxPacketsPerDatagram: 1,
        allowWrites: true,
      },
      E,
      (d, c) => ({
        batch: snapshotPacket(d, c.index),
        packetCount: d.bytes[0] === 0xe1 ? 1 : 0,
      }),
    );
    check();
    await write(request);
    const response = await feed.read();
    if (response.kind !== "control") throw new E("format");
    control = response.frame;
    if (control.kind === "refused") throw new E("association-refused");
    if (control.kind === "abort") throw new E("association-aborted");
    accepted = negotiateIntellivueAssociation(offer, control);
    for (const plan of plans) {
      const d = plan.definition;
      // Validate all negotiated features before acknowledging readiness or sending a poll.
      if (
        (d.kind === "extended" && !accepted.extension) ||
        (d.objectType === "waves" && !accepted.extension?.waveforms)
      )
        throw new E("capability");
      if (
        d.activePeriodTicks125us !== undefined &&
        d.activePeriodTicks125us / 8 < interval(plan) * 2
      )
        throw new E("input");
    }
    const created = await feed.read();
    if (created.kind !== "data") throw new E("format");
    await acknowledge(created);
    initial = reading(created);
    metadata = snapshotIntellivueMetadata({
      mode: "active-read-only",
      profile: offer.profile,
      contextId: 2,
      maxPacketBytes: 1380,
      maxItems,
      initialDatagramIndex: feed.stats().datagrams,
    });
    armIdle();
  });
  return Object.freeze({
    source,
    get closed() {
      return closed || feed!.closed;
    },
    metadata() {
      check();
      return metadata!;
    },
    association: () => accepted!,
    mds: () => latest!,
    initialCreate: () => initial!,
    lastControl: () => control!,
    lastRemoteError: () => remoteError,
    stats: () =>
      Object.freeze({
        ...feed!.stats(),
        sent,
        polls: pollCount,
        keepalives,
        requests: pending.size,
        retainedReplyBytes: tracker.stats().bufferedBytes,
      }),
    read: () =>
      operate(async () => {
        const p = await nextPacket();
        if (p.kind === "control") return handleControl(p);
        if (
          p.frame.kind === "invoke" &&
          p.frame.commandType === 1 &&
          p.frame.command.kind === "event" &&
          p.frame.command.eventType === 3334
        )
          await acknowledge(p);
        else correlate(p.frame);
        return reading(p);
      }),
    close: () => close(),
  });
}
