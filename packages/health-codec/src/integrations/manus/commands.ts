import {
  ManusDataError,
  manusFingerPowers,
  snapshotManusInput,
} from "./reader.js";
import {
  decodeManusVibrationReceipt,
  decodeManusStopReceipt,
  decodeManusHapticsStatus,
} from "./native-haptics.js";
import type {
  ManusVibrationReceipt,
  ManusStopReceipt,
} from "./native-haptics.js";
import type {
  ManusHapticsSetup,
  ManusHapticsHost,
  ManusOutputRequest,
  ManusStopRequest,
  ManusStatusRequest,
} from "./device-types.js";
import type { ManusDecodeOptions } from "./reader.js";
import type { ManusSdk } from "./types.js";
import { assertHapticsSignal } from "../../local/haptics-request.js";
import {
  ManusDeviceError,
  bounded,
  error,
  fields,
  number,
} from "./device-input.js";
/** Only map native queue-busy or fenced stale intents to this class. SDK/source failures must reject normally. */
export class ManusHostCommandError extends Error {
  constructor(readonly code: "busy" | "superseded") {
    super(`MANUS host command: ${code}`);
    this.name = "ManusHostCommandError";
  }
}
export function hapticsSetup(
  input: unknown,
  sessionId: number,
): ManusHapticsSetup {
  const r = fields(
    snapshotManusInput(input, { maxBytes: 32768, maxValues: 1024, maxDepth: 5 })
      .value,
    ["sessionId", "maxHoldMs", "maxPower", "gloves"],
  );
  if (number(r.sessionId, 1, 4294967295) !== sessionId) error("identity");
  if (
    typeof r.maxPower !== "number" ||
    !Number.isFinite(r.maxPower) ||
    r.maxPower <= 0 ||
    r.maxPower > 1 ||
    Math.fround(r.maxPower) === 0
  )
    error("format");
  if (!Array.isArray(r.gloves) || r.gloves.length < 1 || r.gloves.length > 32)
    error("format");
  const gloves = (r.gloves as unknown[]).map((x) => {
    const a = fields(x, [
      "id",
      "dongleID",
      "netDeviceID",
      "familyType",
      "side",
    ]);
    return Object.freeze({
      id: number(a.id, 1, 4294967295),
      dongleID: number(a.dongleID, 0, 4294967295),
      netDeviceID: number(a.netDeviceID, 0, 4294967295),
      familyType: number(a.familyType, -2147483648, 2147483647),
      side: number(a.side, 1, 2) as 1 | 2,
    });
  });
  if (new Set(gloves.map((g) => g.id)).size !== gloves.length) error("format");
  return Object.freeze({
    sessionId,
    maxHoldMs: number(r.maxHoldMs, 1, 10000),
    maxPower: Math.fround(r.maxPower as number),
    gloves: Object.freeze(gloves),
  });
}
/** One SDK lifetime. No timer owns actuation here:all holds/stops run in the native Service. */
export class ManusControls {
  private pending = new Set<number>();
  private stopping = new Map<number, Promise<ManusStopReceipt>>();
  private epochs = new Map<number, bigint>();
  private accepted = new Map<number, ManusVibrationReceipt>();
  private stops = new Map<number, ManusStopReceipt>();
  private statusBusy = false;
  private quarantineRequired = false;
  get requiresQuarantine() {
    return this.quarantineRequired;
  }
  constructor(
    readonly policy: ManusHapticsSetup,
    private host: ManusHapticsHost,
    private selected: readonly ManusSdk.GloveLandscapeData[],
    private signal: AbortSignal,
    private close: () => Promise<unknown>,
    private limits: ManusDecodeOptions,
    private timeoutMs: number,
    private closeTimeoutMs: number,
  ) {
    for (const g of selected) {
      const a = policy.gloves.find((a) => a.id === g.id);
      if (
        a &&
        (a.familyType !== g.familyType ||
          a.side !== g.side ||
          a.dongleID !== g.dongleID ||
          a.netDeviceID !== g.netDeviceID)
      )
        error("identity");
    }
  }
  get lastStops() {
    return Object.freeze([...this.stops.values()]);
  }
  private check(signal?: AbortSignal) {
    assertHapticsSignal(signal, () => new ManusDeviceError("input"));
    if (signal?.aborted) error("aborted");
    if (this.signal.aborted) error("closed");
  }
  private glove(id: unknown) {
    const n = number(id, 1, 4294967295),
      g = this.selected.find((g) => g.id === n);
    if (!g) error("input");
    if (!g!.isHaptics || !this.policy.gloves.some((a) => a.id === n))
      error("unsupported");
    return n;
  }
  private intent(id: number) {
    const previous = this.epochs.get(id) ?? 0n;
    if (previous === 18446744073709551615n) error("capacity");
    const next = previous + 1n;
    this.epochs.set(id, next);
    return next;
  }
  private async call<T>(
    fn: (signal: AbortSignal, remainingMs: number) => Promise<T>,
    signal?: AbortSignal,
    extra?: AbortSignal,
  ) {
    this.check(signal);
    this.check(extra);
    const combined = new AbortController(),
      abort = () => combined.abort(),
      expires = performance.now() + this.timeoutMs;
    signal?.addEventListener("abort", abort, { once: true });
    extra?.addEventListener("abort", abort, { once: true });
    this.signal.addEventListener("abort", abort, { once: true });
    if (signal?.aborted || extra?.aborted || this.signal.aborted) abort();
    try {
      return await bounded(
        (s) => fn(s, Math.max(1, Math.floor(expires - performance.now()))),
        combined.signal,
        this.timeoutMs,
      );
    } finally {
      signal?.removeEventListener("abort", abort);
      extra?.removeEventListener("abort", abort);
      this.signal.removeEventListener("abort", abort);
    }
  }
  private async failed(e: unknown): Promise<never> {
    await this.close();
    if (e instanceof ManusDeviceError) throw e;
    throw new ManusDeviceError(
      e instanceof ManusDataError ? "format" : "source",
    );
  }
  async output(input: ManusOutputRequest, signal?: AbortSignal) {
    this.check(signal);
    const r = fields(input, ["gloveId", "holdMs", "powers", "signal"]),
      id = this.glove(r.gloveId),
      holdMs = number(r.holdMs, 1, this.policy.maxHoldMs),
      original = manusFingerPowers(r.powers);
    this.check(r.signal as AbortSignal | undefined);
    if (original.some((p) => p > this.policy.maxPower)) error("input");
    const powers = manusFingerPowers(original.map(Math.fround));
    if (
      !powers.some((p) => p > 0) ||
      powers.some((p) => p > this.policy.maxPower)
    )
      error("input");
    if (this.pending.has(id) || this.stopping.has(id)) error("busy");
    const intent = this.intent(id);
    this.pending.add(id);
    try {
      const receipt = decodeManusVibrationReceipt(
        await this.call(
          (s, timeoutMs) =>
            this.host.output(Object.freeze({ gloveId: id, holdMs, powers }), {
              sessionId: this.policy.sessionId,
              intent,
              timeoutMs,
              signal: s,
            }),
          signal,
          r.signal as AbortSignal | undefined,
        ),
        this.limits,
      );
      const previous = this.accepted.get(id);
      if (
        receipt.gloveId !== id ||
        receipt.powers.some((p, i) => !Object.is(p, powers[i])) ||
        (previous && receipt.cueId <= previous.cueId) ||
        (receipt.replaced && receipt.replaced.cueId !== previous?.cueId)
      )
        error("identity");
      this.accepted.set(id, receipt);
      if (this.epochs.get(id) !== intent) {
        const stop = this.stopping.get(id);
        if (stop) await stop;
        error("superseded");
      }
      return receipt;
    } catch (e) {
      if (
        e instanceof ManusHostCommandError &&
        e.code === "busy" &&
        this.epochs.get(id) === intent
      )
        throw new ManusDeviceError("busy");
      if (
        (e instanceof ManusHostCommandError || e instanceof ManusDeviceError) &&
        e.code === "superseded" &&
        this.epochs.get(id) !== intent &&
        !this.signal.aborted
      ) {
        const stop = this.stopping.get(id);
        if (stop) await stop;
        if (!this.signal.aborted) throw new ManusDeviceError("superseded");
      }
      return this.failed(e);
    } finally {
      this.pending.delete(id);
    }
  }
  async stop(
    input: ManusStopRequest,
    signal?: AbortSignal,
  ): Promise<ManusStopReceipt> {
    this.check(signal);
    const r = fields(input, ["gloveId", "signal"]),
      id = this.glove(r.gloveId);
    this.check(r.signal as AbortSignal | undefined);
    const old = this.stopping.get(id);
    if (old) return old;
    const intent = this.intent(id);
    const task = Promise.resolve().then(async () => {
      try {
        const result = decodeManusStopReceipt(
          await bounded(
            () =>
              this.host.stop(id, { sessionId: this.policy.sessionId, intent }),
            undefined,
            this.closeTimeoutMs,
          ),
          this.limits,
        );
        if (result.gloveId !== id) error("identity");
        this.stops.set(id, result);
        if (result.outcome === "unconfirmed") {
          this.quarantineRequired = true;
          await this.close();
        }
        return result;
      } catch (e) {
        return this.failed(e);
      } finally {
        this.stopping.delete(id);
      }
    });
    this.stopping.set(id, task);
    return task;
  }
  async status(input: ManusStatusRequest | undefined, signal?: AbortSignal) {
    const request = fields(input ?? {}, ["signal"]);
    this.check(request.signal as AbortSignal | undefined);
    this.check(signal);
    if (this.statusBusy) error("busy");
    this.statusBusy = true;
    try {
      const status = decodeManusHapticsStatus(
        await this.call(
          (s, timeoutMs) =>
            this.host.status({
              sessionId: this.policy.sessionId,
              timeoutMs,
              signal: s,
            }),
          signal,
          request.signal as AbortSignal | undefined,
        ),
        this.limits,
      );
      if (
        !status.enabled ||
        [...status.active, ...status.lastStops].some(
          (g) => !this.policy.gloves.some((a) => a.id === g.gloveId),
        )
      )
        error("identity");
      if (status.quarantined || status.active.some((g) => g.uncertain)) {
        this.quarantineRequired = true;
        await this.close();
      }
      return status;
    } catch (e) {
      if (e instanceof ManusHostCommandError && e.code === "busy")
        throw new ManusDeviceError("busy");
      return this.failed(e);
    } finally {
      this.statusBusy = false;
    }
  }
}
