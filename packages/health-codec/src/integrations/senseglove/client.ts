import { ownCueSession } from "../../local/haptics-cue-session.js";
import { assertHapticsSignal } from "../../local/haptics-request.js";
import {
  SenseGloveError,
  fields,
  integer,
  text,
  model,
  readSenseGloveProfile,
  readSenseGloveOpened,
  readSenseGloveFrame,
  readSenseGloveOutput,
  readSenseGloveReceipt,
  readSenseGloveStop,
  readSenseGloveClose,
  snapshot,
} from "./input.js";
import type {
  SenseGloveHost,
  SenseGloveModel,
  SenseGloveOptions,
  SenseGloveSelection,
  SenseGloveOpened,
  SenseGloveFrame,
  SenseGloveProfile,
  SenseGloveOutput,
  SenseGloveNativeClose,
} from "./types.js";
const scopes = new WeakMap<object, Map<string, object>>();
function scope(host: object, id: string) {
  let map = scopes.get(host);
  if (!map) {
    map = new Map();
    scopes.set(host, map);
  }
  let value = map.get(id);
  if (!value) {
    if (map.size >= 128) throw new SenseGloveError("busy");
    value = {};
    map.set(id, value);
  }
  const target = value;
  return {
    target,
    released() {
      // Uncertain owners keep their entry. A late acknowledgement may retire it,
      // but a historical owner must never remove a newer reservation.
      if (map!.get(id) === target) map!.delete(id);
    },
  };
}
/** Exact-device native session; no native runtime, worker, timer poll or server is installed implicitly. */
export async function connectSenseGlove<
  H extends SenseGloveHost,
  M extends SenseGloveModel,
>(
  options: SenseGloveOptions<H, M>,
  selection: Omit<SenseGloveSelection<M>, "model">,
  signal?: AbortSignal,
) {
  const o = fields(options, [
      "host",
      "model",
      "signal",
      "requestTimeoutMs",
      "closeTimeoutMs",
      "maxPendingRequests",
      "maxHoldMs",
      "idleTimeoutMs",
      "clock",
    ]),
    s = fields(selection, ["deviceId", "hand"]),
    selected = model(o.model),
    id = text(s.deviceId);
  if (s.hand !== "left" && s.hand !== "right")
    throw new SenseGloveError("input");
  const host = options.host;
  if (!host || typeof host !== "object") throw new SenseGloveError("input");
  for (const k of [
    "devices",
    "open",
    "read",
    "output",
    "stop",
    "close",
    "calibration",
    "sensorMode",
  ] as const)
    if (typeof host[k] !== "function") throw new SenseGloveError("input");
  const requestMs = integer(o.requestTimeoutMs ?? 5000, 1, 60000),
    closeMs = integer(o.closeTimeoutMs ?? 2000, 1, 60000),
    maxHold = integer(o.maxHoldMs ?? 5000, 1, 60000),
    idle = integer(o.idleTimeoutMs ?? 15000, 1, 60000),
    clock = o.clock ?? Date.now;
  if (typeof clock !== "function") throw new SenseGloveError("input");
  const expiry = () =>
    integer(clock(), 0, Number.MAX_SAFE_INTEGER - requestMs) + requestMs;
  const signals = [o.signal, signal, host.signal].filter(
    (v): v is AbortSignal => v !== undefined,
  );
  for (const v of signals)
    assertHapticsSignal(v, () => new SenseGloveError("input"));
  let opened: SenseGloveOpened<M> | undefined,
    lastNativeClose: SenseGloveNativeClose | undefined;
  const openExpires = expiry();
  if (signals.some((s) => s.aborted)) throw new SenseGloveError("aborted");
  const selectedScope = scope(host, id);
  const owner = await ownCueSession({
    target: selectedScope.target,
    released: selectedScope.released,
    requestMs,
    closeMs,
    maxPending: integer(o.maxPendingRequests ?? 4, 1, 16),
    signals,
    error: (code, raw) =>
      raw instanceof SenseGloveError ? raw : new SenseGloveError(code, raw),
    open: () =>
      host.open({
        deviceId: id,
        hand: s.hand as "left" | "right",
        model: selected,
        maxHoldMs: maxHold,
        idleTimeoutMs: idle,
        expiresAtMs: openExpires,
      }),
    validOpen: (v) => {
      const r = readSenseGloveOpened(v);
      if (
        r.profile.deviceId !== id ||
        r.profile.model !== selected ||
        r.profile.isRight !== (s.hand === "right") ||
        r.maxHoldMs > maxHold ||
        r.idleTimeoutMs > idle
      )
        return false;
      opened = r as SenseGloveOpened<M>;
      return true;
    },
    close: async (token) =>
      (lastNativeClose = readSenseGloveClose(await host.close(token))),
    validClose: (r) => r.released && !r.possibleOutput,
  });
  function run<T>(fn: (token: string) => Promise<T>, s?: AbortSignal) {
    const p = owner.run(fn, s);
    void p.catch((e) => {
      if (
        !(e instanceof SenseGloveError) ||
        !["input", "busy", "unsupported"].includes(e.code)
      )
        void owner.close();
    });
    return p;
  }
  return Object.freeze({
    api: Object.freeze({
      host,
      opened: opened!,
      get lastNativeCloseResult() {
        return lastNativeClose;
      },
    }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    close: owner.close,
    /** SDK latest-value reads are not an atomic sensor acquisition or a world-space tracking estimate. */
    read(s?: AbortSignal) {
      return run(async (token) => {
        const f = readSenseGloveFrame(await host.read(token));
        if (
          f.deviceId !== id ||
          f.model !== selected ||
          (f.pose.ok && f.pose.value!.isRight !== opened!.profile.isRight)
        )
          throw new SenseGloveError("protocol");
        return f as SenseGloveFrame<M>;
      }, s);
    },
    /** Complete replacement output on the leased glove, with an independently enforced native hold limit. */
    async output(request: SenseGloveOutput<M>, s?: AbortSignal) {
      const value = readSenseGloveOutput(request, selected, opened!.maxHoldMs);
      for (const w of value.waveforms ?? [])
        if (
          !opened!.profile.waveformSupport.some(
            (c) => c.location === w.location && c.supported,
          )
        )
          throw new SenseGloveError("unsupported");
      return run(async (token) => {
        const r = readSenseGloveReceipt(
          await host.output(token, value, expiry()),
        );
        const sent = value.waveforms ?? [];
        if (
          r.waveforms.length > sent.length ||
          (r.accepted && r.waveforms.length !== sent.length) ||
          r.waveforms.some((w, i) => w.location !== sent[i]!.location)
        )
          throw new SenseGloveError("protocol");
        return r;
      }, s);
    },
    stop(s?: AbortSignal) {
      const p = run(
        async (token) => readSenseGloveStop(await host.stop(token)),
        s,
      );
      void p.then(
        (r) => {
          if (r.outcome === "unconfirmed") void owner.close();
        },
        () => {},
      );
      return p;
    },
    devices(s?: AbortSignal) {
      return run(async () => {
        const r = snapshot(await host.devices());
        if (!Array.isArray(r) || r.length > 128)
          throw new SenseGloveError("protocol");
        return Object.freeze(
          r.map((v) => readSenseGloveProfile(v)),
        ) as readonly SenseGloveProfile[];
      }, s);
    },
    async calibration(
      action: "reset" | "end" | "load-profile",
      s?: AbortSignal,
    ) {
      if (!["reset", "end", "load-profile"].includes(action))
        throw new SenseGloveError("input");
      return run(async (token) => {
        const r = snapshot(await host.calibration(token, action, expiry()));
        if (r.completed !== true) throw new SenseGloveError("protocol");
        return r;
      }, s);
    },
    async sensorMode(
      mode: M extends "nova2" ? "raw" | "normalized" : never,
      s?: AbortSignal,
    ) {
      if (!["raw", "normalized"].includes(mode))
        throw new SenseGloveError("input");
      if (selected !== "nova2") throw new SenseGloveError("unsupported");
      return run(async (token) => {
        const r = snapshot(await host.sensorMode(token, mode, expiry()));
        if (typeof r.sent !== "boolean") throw new SenseGloveError("protocol");
        return r;
      }, s);
    },
  });
}
export type SenseGloveConnection<
  H extends SenseGloveHost = SenseGloveHost,
  M extends SenseGloveModel = SenseGloveModel,
> = Awaited<ReturnType<typeof connectSenseGlove<H, M>>>;
