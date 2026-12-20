import { ownCueSession } from "../../local/haptics-cue-session.js";
import { assertHapticsSignal } from "../../local/haptics-request.js";
import {
  BhapticsError,
  fields,
  integer,
  number,
  text,
  targets as readTargets,
  array,
  positions,
  readBhapticsDevices,
  readBhapticsMappings,
} from "./input.js";
import type {
  BhapticsSdk,
  BhapticsOptions,
  BhapticsLogin,
  BhapticsPlay,
  BhapticsStopReceipt,
  BhapticsNativeClose,
  BhapticsPlayReceipt,
  BhapticsTarget,
} from "./types.js";

/** Own one initialized SDK namespace. No SDK loading, automatic polling, Player launch or motor test.
 * An SDK request ID is not evidence of physical actuation. Raw SDK access bypasses managed ownership.
 * Signals/deadlines end admission immediately; cleanup waits for late native results before scoped stop.
 */
export async function connectBhaptics<
  S extends BhapticsSdk,
  T extends BhapticsOptions<S>["targets"],
>(options: BhapticsOptions<S, T>, login: BhapticsLogin, signal?: AbortSignal) {
  const o = fields(options, [
    "sdk",
    "targets",
    "eventKeys",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "maxDurationMs",
    "maxOwnedRequests",
    "signal",
  ]);
  const l = fields(login, ["appId", "apiKey", "remote"]);
  const appId = text(l.appId, 1024),
    apiKey = text(l.apiKey, 4096),
    remote = l.remote === undefined ? undefined : text(l.remote, 2048);
  const configured = readTargets(o.targets),
    sdk = options.sdk;
  if (!sdk || (typeof sdk !== "object" && typeof sdk !== "function"))
    throw new BhapticsError("input");
  const requestMs = integer(o.requestTimeoutMs ?? 5000, 1, 60000),
    closeMs = integer(o.closeTimeoutMs ?? 2000, 1, 60000),
    maxDuration = integer(o.maxDurationMs ?? 5000, 1, 60000),
    maxOwned = integer(o.maxOwnedRequests ?? 256, 1, 4096);
  const signals = [o.signal, signal].filter(
    (s): s is AbortSignal => s !== undefined,
  );
  for (const s of signals)
    assertHapticsSignal(s, () => new BhapticsError("input"));
  const eventKeys = new Set<string>();
  if (o.eventKeys !== undefined) {
    if (
      !Array.isArray(o.eventKeys) ||
      o.eventKeys.length > 1024 ||
      Reflect.ownKeys(o.eventKeys).length !== o.eventKeys.length + 1
    )
      throw new BhapticsError("input");
    for (let i = 0; i < o.eventKeys.length; i++) {
      const d = Object.getOwnPropertyDescriptor(o.eventKeys, String(i));
      if (!d || !("value" in d)) throw new BhapticsError("input");
      const k = text(d.value);
      if (eventKeys.has(k)) throw new BhapticsError("input");
      eventKeys.add(k);
    }
  }
  const methods = [
    "registry_and_initialize",
    "remote_registry_and_initialize",
    "close",
    "is_connected",
    "get_device_info_json",
    "get_haptic_mappings_json",
    "get_event_time",
    "is_playing_event_by_request_id",
    "play_with_start_time",
    "play_loop",
    "play_dot",
    "play_path",
    "play_glove",
    "stop_by_request_id",
  ] as const;
  const native = {} as Pick<BhapticsSdk, (typeof methods)[number]>;
  for (const k of methods) {
    const fn = sdk[k];
    if (typeof fn !== "function") throw new BhapticsError("input");
    (native as unknown as Record<string, unknown>)[k] = fn.bind(sdk);
  }
  const owned = new Set<number>(),
    inFlight = new Set<Promise<unknown>>();
  let closing = false,
    unknownOutput = false,
    lastNativeClose: BhapticsNativeClose | undefined;
  const boolean = (v: unknown) => {
    if (typeof v !== "boolean") throw new BhapticsError("protocol");
    return v;
  };
  const connected = async () => boolean(await native.is_connected());
  const perform = <R>(fn: () => Promise<R>): Promise<R> => {
    const p = Promise.resolve().then(fn);
    inFlight.add(p);
    void p.then(
      () => inFlight.delete(p),
      () => inFlight.delete(p),
    );
    return p;
  };
  async function stopOne(id: number): Promise<BhapticsStopReceipt> {
    if (!(await connected())) throw new BhapticsError("unavailable");
    const stopResult = await native.stop_by_request_id(id);
    if (stopResult !== undefined) throw new BhapticsError("protocol");
    // A disconnected Player's false reply cannot establish that an owned cue stopped.
    if (!(await connected())) throw new BhapticsError("unavailable");
    const playing = boolean(await native.is_playing_event_by_request_id(id));
    if (!(await connected())) throw new BhapticsError("unavailable");
    if (!playing) owned.delete(id);
    return Object.freeze({
      requestId: id,
      stopResult,
      playing,
      outcome: playing ? "sdk-reported-playing" : "sdk-reported-inactive",
    });
  }
  const owner = await ownCueSession({
    target: sdk,
    requestMs,
    closeMs,
    signals,
    error: (code, raw) =>
      raw instanceof BhapticsError ? raw : new BhapticsError(code, raw),
    async open() {
      try {
        const initialized = await (remote === undefined
          ? native.registry_and_initialize(appId, apiKey, "")
          : native.remote_registry_and_initialize(remote, appId, apiKey, ""));
        return {
          session: "application-sdk",
          initialized: boolean(initialized),
          error: undefined as unknown,
          failed: false,
        };
      } catch (error) {
        return {
          session: "application-sdk",
          initialized: false,
          error,
          failed: true,
        };
      }
    },
    validOpen: (v) => typeof v.initialized === "boolean",
    async close(): Promise<BhapticsNativeClose> {
      closing = true;
      await Promise.allSettled([...inFlight]);
      const stopped: BhapticsStopReceipt[] = [],
        errors: unknown[] = [];
      for (const id of [...owned])
        try {
          stopped.push(await stopOne(id));
        } catch (e) {
          errors.push(e);
        }
      let sdkDisconnected = false;
      try {
        const result = await native.close();
        if (result !== undefined) throw new BhapticsError("protocol");
        sdkDisconnected = !(await connected());
      } catch (e) {
        errors.push(e);
      }
      const possibleOutput = unknownOutput || owned.size > 0;
      return (lastNativeClose = Object.freeze({
        released: !possibleOutput && sdkDisconnected && !errors.length,
        possibleOutput,
        sdkDisconnected,
        stopped: Object.freeze(stopped),
        errors: Object.freeze(errors),
      }));
    },
    validClose: (v) => v.released === true,
  });
  if (owner.opened.failed) {
    await owner.close();
    throw new BhapticsError("native", owner.opened.error);
  }
  function run<R>(fn: () => Promise<R>, s?: AbortSignal) {
    const p = owner.run(() => perform(fn), s);
    // Preserve the operation's original error before terminal cleanup cancels other waiters.
    void p.catch(() => {
      if (unknownOutput) void owner.close();
    });
    return p;
  }
  const alive = () => {
    if (closing || owner.closed) throw new BhapticsError("closed");
  };
  const target = (name: unknown) => {
    const k = text(name, 64);
    if (!Object.hasOwn(configured, k)) throw new BhapticsError("input");
    const t = configured[k]!;
    return { ...t, position: positions.indexOf(t.position) };
  };
  const motorArray = (v: unknown) =>
    array(v, 0, 100).map((x) => integer(x, 0, 100));
  async function dispatch(fn: () => Promise<number>) {
    alive();
    try {
      return await fn();
    } catch (e) {
      unknownOutput = true;
      throw e;
    }
  }
  function prepare(request: BhapticsPlay<Extract<keyof T, string>>) {
    const base = fields(request, [
      "kind",
      "target",
      "motorValues",
      "duration",
      "x",
      "y",
      "intensity",
      "motors",
      "playtimes",
      "shapes",
      "repeatCount",
      "eventKey",
      "deviceIndex",
      "startTime",
      "interval",
      "maxCount",
      "intensityRatio",
      "durationRatio",
      "offsetX",
      "offsetY",
    ]);
    switch (base.kind) {
      case "dot": {
        const r = fields(request, [
            "kind",
            "target",
            "motorValues",
            "duration",
          ]),
          t = target(r.target),
          v = motorArray(r.motorValues),
          duration = integer(r.duration, 1, maxDuration);
        if (v.length !== t.motorCount) throw new BhapticsError("input");
        return async () =>
          dispatch(() =>
            native.play_dot(
              t.position,
              duration,
              new Int32Array(v),
              t.deviceIndex,
            ),
          );
      }
      case "path": {
        const r = fields(request, [
            "kind",
            "target",
            "x",
            "y",
            "intensity",
            "duration",
          ]),
          t = target(r.target),
          x = array(r.x, 0, 1),
          y = array(r.y, 0, 1),
          v = motorArray(r.intensity),
          duration = integer(r.duration, 1, maxDuration);
        if (x.length !== y.length || x.length !== v.length)
          throw new BhapticsError("input");
        return async () =>
          dispatch(() =>
            native.play_path(
              t.position,
              duration,
              new Float32Array(x),
              new Float32Array(y),
              new Int32Array(v),
              t.deviceIndex,
            ),
          );
      }
      case "glove": {
        const r = fields(request, [
            "kind",
            "target",
            "motors",
            "playtimes",
            "shapes",
            "repeatCount",
          ]),
          t = target(r.target),
          v = motorArray(r.motors),
          times = array(r.playtimes, 1, 8).map((x) => integer(x, 1, 8)),
          shapes = array(r.shapes, 0, 2).map((x) => integer(x, 0, 2)),
          count = integer(r.repeatCount, 1, 10000);
        if (
          ![8, 9].includes(t.position) ||
          t.motorCount !== 8 ||
          v.length !== 8 ||
          times.length !== 8 ||
          shapes.length !== 8 ||
          times.some((x) => ![1, 2, 4, 6, 8].includes(x)) ||
          Math.max(...times) * 5 * count > maxDuration
        )
          throw new BhapticsError("input");
        return async () =>
          dispatch(() =>
            native.play_glove(
              t.position,
              new Int32Array(v),
              new Int32Array(times),
              new Int32Array(shapes),
              count,
            ),
          );
      }
      case "event":
      case "loop": {
        const loop = base.kind === "loop",
          r = fields(request, [
            "kind",
            "eventKey",
            "deviceIndex",
            "intensityRatio",
            "durationRatio",
            "offsetX",
            "offsetY",
            ...(loop ? ["interval", "maxCount"] : ["startTime"]),
          ]);
        const key = text(r.eventKey),
          index = integer(r.deviceIndex, 0, 2147483647),
          intensity = number(r.intensityRatio ?? 1, 0, 2),
          ratio = number(r.durationRatio ?? 1, Number.MIN_VALUE, 60000),
          angle = number(r.offsetX ?? 0, 0, 360),
          offset = number(r.offsetY ?? 0, -0.5, 0.5),
          start = loop ? 0 : integer(r.startTime ?? 0, 0, 60000),
          interval = loop ? integer(r.interval, 0, 60000) : 0,
          count = loop ? integer(r.maxCount, 1, 60000) : 1;
        if (!eventKeys.has(key)) throw new BhapticsError("input");
        return async () => {
          const duration = await native.get_event_time(key);
          if (
            typeof duration !== "number" ||
            !Number.isFinite(duration) ||
            duration <= 0
          )
            throw new BhapticsError("unavailable");
          if (
            start >= duration ||
            duration * ratio * count + interval * (count - 1) > maxDuration
          )
            throw new BhapticsError("input");
          alive();
          if (!(await connected())) throw new BhapticsError("unavailable");
          alive();
          return dispatch(() =>
            loop
              ? native.play_loop(
                  key,
                  intensity,
                  ratio,
                  angle,
                  offset,
                  interval,
                  count,
                  index,
                )
              : native.play_with_start_time(
                  key,
                  start,
                  intensity,
                  ratio,
                  angle,
                  offset,
                  index,
                ),
          );
        };
      }
      default:
        throw new BhapticsError("input");
    }
  }
  return Object.freeze({
    api: Object.freeze({
      sdk,
      initialized: owner.opened.initialized,
      targets: configured as Readonly<{ [K in keyof T]: BhapticsTarget }>,
      eventKeys: Object.freeze([...eventKeys]),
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
    async play(
      request: BhapticsPlay<Extract<keyof T, string>>,
      s?: AbortSignal,
    ): Promise<BhapticsPlayReceipt> {
      const send = prepare(request);
      return run(async () => {
        alive();
        if (owned.size >= maxOwned) throw new BhapticsError("busy");
        if (!(await connected())) throw new BhapticsError("unavailable");
        alive();
        const id: unknown = await send();
        if (
          typeof id !== "number" ||
          !Number.isInteger(id) ||
          id < -2147483648 ||
          id > 2147483647 ||
          owned.has(id)
        ) {
          unknownOutput = true;
          throw new BhapticsError("protocol");
        }
        owned.add(id);
        return Object.freeze({
          requestId: id,
          outcome: "sdk-request-id",
          physicalOutput: "unknown",
        });
      }, s);
    },
    stop(request: { readonly requestId?: number } = {}, s?: AbortSignal) {
      const r = fields(request, ["requestId"]);
      const id =
        r.requestId === undefined
          ? undefined
          : integer(r.requestId, -2147483648, 2147483647);
      return run(async () => {
        if (id !== undefined && !owned.has(id))
          throw new BhapticsError("input");
        const results: BhapticsStopReceipt[] = [];
        for (const value of id === undefined ? [...owned] : [id])
          results.push(await stopOne(value));
        return Object.freeze(results);
      }, s);
    },
    devices(s?: AbortSignal) {
      return run(
        async () => readBhapticsDevices(await native.get_device_info_json()),
        s,
      );
    },
    mappings(s?: AbortSignal) {
      return run(
        async () =>
          readBhapticsMappings(await native.get_haptic_mappings_json()),
        s,
      );
    },
    status(s?: AbortSignal) {
      return run(async () => {
        const isConnected = await connected();
        const requests: { requestId: number; playing: boolean }[] = [];
        if (isConnected)
          for (const requestId of owned) {
            const playing = boolean(
              await native.is_playing_event_by_request_id(requestId),
            );
            requests.push(Object.freeze({ requestId, playing }));
          }
        return Object.freeze({
          connected: isConnected,
          requests: Object.freeze(requests),
          unknownOutput,
        });
      }, s);
    },
  });
}
export type BhapticsConnection<
  S extends BhapticsSdk = BhapticsSdk,
  T extends BhapticsOptions<S>["targets"] = BhapticsOptions<S>["targets"],
> = Awaited<ReturnType<typeof connectBhaptics<S, T>>>;
