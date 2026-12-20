import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { assertHapticsSignal } from "../../local/haptics-request.js";
import { ManusDataError, snapshotManusInput } from "./reader.js";
import {
  decodeManusNativeRecord,
  decodeManusNativeConnection,
  decodeManusNativeClose,
} from "./native-reader.js";
import type { ManusSdk } from "./types.js";
import { ManusControls, hapticsSetup } from "./commands.js";
import type {
  ManusOutputRequest,
  ManusHapticsSetup,
  ManusStopRequest,
  ManusStatusRequest,
} from "./device-types.js";
import type {
  ManusNativeRecord,
  ManusNativeStream,
  ManusNativePayloads,
} from "./native-types.js";
import type {
  ManusHost,
  ManusSelection,
  ManusGloveSelection,
  ManusDeviceOptions,
  ManusGloveStream,
  ManusActivity,
  ManusActivityRequest,
  ManusCloseResult,
} from "./device-types.js";
export { ManusDeviceError } from "./device-input.js";
import {
  ManusDeviceError,
  error,
  fields,
  number,
  bounded,
} from "./device-input.js";
const usedHosts = new WeakSet<object>();
const gloveStreams: readonly ManusGloveStream[] = Object.freeze([
  "ergonomics",
  "rawDevices",
  "rawSkeletons",
  "gestures",
]);
const nativeStreams: readonly ManusNativeStream[] = Object.freeze([
  "connected",
  "disconnected",
  "log",
  "landscape",
  "ergonomics",
  "system",
  "trackers",
  "skeletons",
  "rawSkeletons",
  "rawDevices",
  "gestures",
]);
const isGloveStream = (s: string): s is ManusGloveStream =>
  gloveStreams.includes(s as ManusGloveStream);
function selection(input: ManusSelection): readonly ManusGloveSelection[] {
  const r = fields(input, ["gloves"]),
    a = snapshotManusInput(r.gloves, {
      maxValues: 256,
      maxBytes: 16384,
      maxDepth: 4,
    }).value;
  if (!Array.isArray(a) || !a.length || a.length > 32) return error("input");
  const seen = new Set<number>();
  return Object.freeze(
    a.map((x) => {
      const g = fields(x, ["id", "familyType", "side"]),
        id = number(g.id, 1, 4294967295),
        familyType = number(g.familyType, -2147483648, 2147483647),
        side = number(g.side, 1, 2) as 1 | 2;
      if (seen.has(id)) error("input");
      seen.add(id);
      return Object.freeze({ id, familyType, side });
    }),
  );
}
function sameVersion(a: ManusSdk.Version, b: ManusSdk.Version) {
  return (
    a.major === b.major &&
    a.minor === b.minor &&
    a.patch === b.patch &&
    a.label === b.label &&
    a.sha === b.sha &&
    a.tag === b.tag
  );
}
function sameGlove(
  a: ManusSdk.GloveLandscapeData,
  b: ManusSdk.GloveLandscapeData,
) {
  return (
    a.id === b.id &&
    a.familyType === b.familyType &&
    a.side === b.side &&
    a.dongleID === b.dongleID &&
    a.netDeviceID === b.netDeviceID &&
    a.classType === b.classType &&
    a.isHaptics === b.isHaptics &&
    a.pairedState === b.pairedState &&
    sameVersion(a.hardwareVersion, b.hardwareVersion) &&
    sameVersion(a.firmwareVersion, b.firmwareVersion) &&
    a.firmwareTimestamp.time === b.firmwareTimestamp.time &&
    !b.excluded
  );
}
function configure<H extends ManusHost>(options: ManusDeviceOptions<H>) {
  const o = fields(options, [
    "host",
    "expectedSdkVersion",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "maxSkippedRecords",
    "maxBytes",
    "maxValues",
    "maxDepth",
  ]);
  const host = options.host;
  if (
    !host ||
    typeof host !== "object" ||
    !host.api ||
    typeof host.api !== "object"
  )
    error("input");
  assertHapticsSignal(host.signal, () => new ManusDeviceError("input"));
  for (const k of ["open", "read", "close"] as const)
    if (typeof host[k] !== "function") error("input");
  const haptics = host.haptics;
  if (haptics !== undefined) {
    if (!haptics || typeof haptics !== "object") error("input");
    for (const k of ["output", "stop", "status"] as const)
      if (typeof haptics[k] !== "function") error("input");
  }
  if (
    typeof o.expectedSdkVersion !== "string" ||
    !o.expectedSdkVersion ||
    o.expectedSdkVersion.length > 256 ||
    o.expectedSdkVersion.includes("\0")
  )
    error("input");
  const limits = {
    maxBytes: o.maxBytes as number | undefined,
    maxValues: o.maxValues as number | undefined,
    maxDepth: o.maxDepth as number | undefined,
  };
  snapshotManusInput(null, limits);
  return {
    host,
    haptics,
    expectedSdkVersion: o.expectedSdkVersion as string,
    requestTimeoutMs: number(o.requestTimeoutMs ?? 30000, 1, 300000),
    closeTimeoutMs: number(o.closeTimeoutMs ?? 5000, 1, 30000),
    maxSkippedRecords: number(o.maxSkippedRecords ?? 256, 1, 65536),
    limits,
  };
}
type Decoded = ReturnType<typeof decodeManusNativeRecord>;
class Connection<H extends ManusHost> {
  private busy = false;
  private ended = false;
  private stopController = new AbortController();
  private closing: Promise<ManusCloseResult> | undefined;
  private lastSequence = 0;
  private inspected = 0;
  private skipped = 0;
  private opened = false;
  private initial: readonly ManusSdk.GloveLandscapeData[] | undefined;
  private landscape: ManusNativePayloads["landscape"] | undefined;
  private streams: readonly ManusNativeStream[] = [];
  private nativeConnection:
    ReturnType<typeof decodeManusNativeConnection> | undefined;
  private controls: ManusControls | undefined;
  private hapticPolicy: ManusHapticsSetup | undefined;
  lastCloseResult: ManusCloseResult | undefined;
  private lost = () => {
    void this.close();
  };
  constructor(
    private config: ReturnType<typeof configure<H>>,
    readonly selected: readonly ManusGloveSelection[],
  ) {
    config.host.signal?.addEventListener("abort", this.lost, { once: true });
  }
  get closed() {
    return this.ended;
  }
  get stats() {
    return Object.freeze({
      inspectedRecords: this.inspected,
      skippedRecords: this.skipped,
      lastSequence: this.lastSequence,
      closed: this.ended,
      reading: this.busy,
    });
  }
  get profile() {
    if (
      this.ended ||
      !this.nativeConnection ||
      !this.initial ||
      !this.landscape
    )
      return error("closed");
    return Object.freeze({
      connection: this.nativeConnection,
      streams: this.streams,
      gloves: this.landscape.landscape.gloveDevices.gloves.filter((g) =>
        this.selected.some((s) => s.id === g.id),
      ),
      ...(this.hapticPolicy ? { haptics: this.hapticPolicy } : {}),
    });
  }
  get devices() {
    return Object.freeze(this.profile.gloves);
  }
  get sourceLandscape() {
    if (!this.landscape || this.ended) return error("closed");
    return this.landscape;
  }
  close(): Promise<ManusCloseResult> {
    if (this.closing) return this.closing;
    this.ended = true;
    // Reserve the promise before invoking host code,including synchronous reentry.
    this.closing = Promise.resolve().then(async () => {
      let result: ManusCloseResult;
      try {
        const native = decodeManusNativeClose(
          await bounded(
            () => this.config.host.close(),
            undefined,
            this.config.closeTimeoutMs,
          ),
          this.config.limits,
        );
        if (
          this.controls &&
          (!native.haptics?.enabled ||
            (this.controls.requiresQuarantine && !native.haptics.quarantined))
        )
          throw new ManusDataError("format");
        result = Object.freeze({ status: "reported", native });
      } catch (e) {
        result = Object.freeze({
          status: "unconfirmed",
          code:
            e instanceof ManusDeviceError && e.code === "deadline"
              ? "deadline"
              : e instanceof ManusDataError
                ? "format"
                : "source",
        });
      }
      this.lastCloseResult = result;
      return result;
    });
    this.stopController.abort();
    this.config.host.signal?.removeEventListener("abort", this.lost);
    return this.closing;
  }
  private async operation<T>(
    fn: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    assertHapticsSignal(signal, () => new ManusDeviceError("input"));
    if (signal?.aborted) return error("aborted");
    if (this.ended) return error("closed");
    if (this.busy) return error("busy");
    this.busy = true;
    const combined = new AbortController(),
      stop = () => combined.abort();
    signal?.addEventListener("abort", stop, { once: true });
    this.stopController.signal.addEventListener("abort", stop, { once: true });
    if (signal?.aborted || this.stopController.signal.aborted) stop();
    try {
      const result = await bounded(
        fn,
        combined.signal,
        this.config.requestTimeoutMs,
      );
      if (result === null) await this.close();
      return result;
    } catch (e) {
      await this.close();
      if (e instanceof ManusDeviceError) throw e;
      if (e instanceof ManusDataError)
        throw new ManusDeviceError(e.code === "input" ? "format" : e.code);
      throw new ManusDeviceError("source");
    } finally {
      this.busy = false;
      signal?.removeEventListener("abort", stop);
      this.stopController.signal.removeEventListener("abort", stop);
    }
  }
  private inspect(frame: Decoded) {
    const r = frame.data;
    if (this.lastSequence && r.sequence !== this.lastSequence + 1)
      error("identity");
    this.lastSequence = r.sequence;
    this.inspected++;
    if (r.stream === "disconnected") error("closed");
    if (
      !["connected", "disconnected"].includes(r.stream) &&
      !this.streams.includes(r.stream)
    )
      error("identity");
    if (r.stream === "connected") {
      const a = r.payload,
        b = this.nativeConnection!.host;
      if (a.hostName !== b.hostName || a.ipAddress !== b.ipAddress)
        error("identity");
    }
    if (r.stream === "landscape") {
      const gloves = r.payload.landscape.gloveDevices.gloves;
      const found = this.selected.map((s) => {
        const g = gloves.find((g) => g.id === s.id);
        if (
          !g ||
          g.familyType !== s.familyType ||
          g.side !== s.side ||
          g.excluded
        )
          return error("identity");
        return g;
      });
      if (this.initial && found.some((g, i) => !sameGlove(this.initial![i], g)))
        error("identity");
      this.initial ??= Object.freeze(found);
      this.landscape = r.payload;
    }
  }
  private async next(signal: AbortSignal): Promise<Decoded | null> {
    const input = await this.config.host.read(signal);
    if (signal.aborted) return error("aborted");
    if (input === null) return null;
    const frame = decodeManusNativeRecord(input, this.config.limits);
    this.inspect(frame);
    return frame;
  }
  async start(signal?: AbortSignal) {
    return this.operation(async (s) => {
      if (this.opened) error("busy");
      this.opened = true;
      const input = await this.config.host.open(s);
      if (s.aborted) error("aborted");
      const opened = fields(input, ["connection", "streams", "haptics"]);
      this.nativeConnection = decodeManusNativeConnection(
        opened.connection,
        this.config.limits,
      );
      if (this.nativeConnection.sdkVersion !== this.config.expectedSdkVersion)
        error("version");
      if (
        (opened.haptics !== undefined) !==
        (this.config.haptics !== undefined)
      )
        error("format");
      if (opened.haptics !== undefined)
        this.hapticPolicy = hapticsSetup(
          opened.haptics,
          this.nativeConnection.sessionId,
        );
      const values = snapshotManusInput(opened.streams, {
        maxValues: 32,
        maxBytes: 4096,
        maxDepth: 2,
      }).value;
      if (
        !Array.isArray(values) ||
        !values.includes("landscape") ||
        !values.some((v) => isGloveStream(v)) ||
        new Set(values).size !== values.length ||
        values.some((v) => !nativeStreams.includes(v))
      )
        error("format");
      this.streams = Object.freeze(values) as readonly ManusNativeStream[];
      for (let i = 0; i < this.config.maxSkippedRecords; i++) {
        const frame = await this.next(s);
        if (!frame) error("closed");
        if (this.landscape) {
          if (this.config.haptics && this.hapticPolicy)
            this.controls = new ManusControls(
              this.hapticPolicy,
              this.config.haptics,
              this.initial!,
              this.stopController.signal,
              () => this.close(),
              this.config.limits,
              this.config.requestTimeoutMs,
              this.config.closeTimeoutMs,
            );
          return;
        }
        this.skipped++;
      }
      return error("capacity");
    }, signal);
  }
  /** Full unfiltered owned source record,including user gestures,retargeted skeletons,trackers and logs. */
  private control() {
    if (this.ended) error("closed");
    if (!this.controls) error("unsupported");
    return this.controls!;
  }
  output(request: ManusOutputRequest, signal?: AbortSignal) {
    return this.control().output(request, signal);
  }
  stop(request: ManusStopRequest, signal?: AbortSignal) {
    return this.control().stop(request, signal);
  }
  outputStatus(request: ManusStatusRequest | undefined, signal?: AbortSignal) {
    return this.control().status(request, signal);
  }
  get lastStopResults() {
    return this.controls?.lastStops ?? Object.freeze([]);
  }
  readNative(signal?: AbortSignal) {
    return this.operation((s) => this.next(s), signal);
  }
  async read(request: ManusActivityRequest = {}, signal?: AbortSignal) {
    const r = fields(request, ["stream", "gloveId"]);
    if (
      r.stream !== undefined &&
      (!isGloveStream(r.stream as string) ||
        !this.streams.includes(r.stream as ManusGloveStream))
    )
      error("unsupported");
    if (
      r.gloveId !== undefined &&
      (!this.selected.some((g) => g.id === r.gloveId) ||
        !Number.isSafeInteger(r.gloveId))
    )
      error("input");
    return this.operation(async (s) => {
      for (let i = 0; i < this.config.maxSkippedRecords; i++) {
        const f = await this.next(s);
        if (!f) return null;
        const frame = f.data;
        if (
          !isGloveStream(frame.stream) ||
          (r.stream !== undefined && frame.stream !== r.stream)
        ) {
          this.skipped++;
          continue;
        }
        const ids = this.selected
          .filter((g) => r.gloveId === undefined || g.id === r.gloveId)
          .map((g) => g.id);
        const samples: { id: number; sample: unknown }[] = [];
        switch (frame.stream) {
          case "ergonomics":
            for (const data of frame.payload.data)
              if (!data.isUserID && ids.includes(data.id))
                samples.push({
                  id: data.id,
                  sample: Object.freeze({
                    publishTime: frame.payload.publishTime,
                    data,
                  }),
                });
            break;
          case "rawDevices":
            for (const device of frame.payload.devices)
              if (ids.includes(device.id))
                samples.push({
                  id: device.id,
                  sample: Object.freeze({ info: frame.payload.info, device }),
                });
            break;
          case "rawSkeletons":
            for (const skeleton of frame.payload.skeletons)
              if (ids.includes(skeleton.info.gloveId))
                samples.push({
                  id: skeleton.info.gloveId,
                  sample: Object.freeze({ info: frame.payload.info, skeleton }),
                });
            break;
          case "gestures":
            for (const set of frame.payload.sets) {
              const c = set.chunks[0];
              if (!c.isUserID && ids.includes(c.id))
                samples.push({
                  id: c.id,
                  sample: Object.freeze({ info: frame.payload.info, set }),
                });
            }
            break;
        }
        if (!samples.length) {
          this.skipped++;
          continue;
        }
        const data = Object.freeze({
          stream: frame.stream,
          sequence: frame.sequence,
          receivedMonotonicNs: frame.receivedMonotonicNs,
          gloves: Object.freeze(samples.map((v) => Object.freeze(v))),
        }) as ManusActivity;
        return healthReading(data, f.raw);
      }
      return error("capacity");
    }, signal);
  }
}
/** One native context with an explicit list of exact glove identities. No SDK/backend or polling starts on creation.
 * start({gloves:[{id,familyType,side}]}) waits for a checked landscape before readiness.
 * getActivity/stream.activity read one source callback on demand;all selected gloves share one reader.
 * A bridge permits one SDK initialization attempt. Use a fresh supervised native process after closure/failure.
 * Output commands require an explicit matching native haptic host/policy. Native deadlines own the finite hold.
 */
export function manusDevice<H extends ManusHost>(
  options: ManusDeviceOptions<H>,
) {
  const config = configure(options);
  let active: Connection<H> | undefined,
    starting = false,
    last: Connection<H> | undefined;
  const current = () => {
    if (!active || active.closed) return error("closed");
    return active;
  };
  type Context = HealthOperationContext<Connection<H>>;
  return Object.freeze({
    id: "manus",
    transport: "manus-native",
    api: Object.freeze({
      native: config.host.api as H["api"],
      connection: () => current().profile.connection,
      readNative: async (signal?: AbortSignal) => current().readNative(signal),
      /** Bounded counters only;selection skips are intentional,not native queue losses. */
      stats: () =>
        last?.stats ??
        Object.freeze({
          inspectedRecords: 0,
          skippedRecords: 0,
          lastSequence: 0,
          closed: false,
          reading: false,
        }),
      get lastCloseResult() {
        return last?.lastCloseResult;
      },
      /** Last observed stop per selected glove;bounded source receipts,not a live actuator state. */
      get lastStopResults() {
        return last?.lastStopResults ?? Object.freeze([]);
      },
    }),
    async setup(request: ManusSelection, c: HealthOperationContext) {
      const selected = selection(request);
      if (c.signal.aborted) error("aborted");
      if (config.host.signal?.aborted) error("closed");
      if (starting || (active && !active.closed) || usedHosts.has(config.host))
        error("busy");
      starting = true;
      usedHosts.add(config.host);
      active = last = new Connection(config, selected);
      try {
        await active.start(c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c: Context) {
      await c.session.close();
      if (active === c.session) active = undefined;
    },
    /** Last checked SDK connection/configuration and selected native glove profiles. Cached landscape;no polling or live capability inference. */
    async getProfile(r: Record<string, never> | undefined, c: Context) {
      fields(r ?? {}, []);
      if (c.signal.aborted) error("aborted");
      return healthReading(c.session.profile, c.session.sourceLandscape);
    },
    /** Selected gloves from the latest consumed landscape;raw retains the endpoint-wide native landscape. */
    async getDevices(r: Record<string, never> | undefined, c: Context) {
      fields(r ?? {}, []);
      if (c.signal.aborted) error("aborted");
      return healthReading(c.session.devices, c.session.sourceLandscape);
    },
    /** Next matching source callback for selected gloves. Native40 ergonomics,raw transforms/raw skeletons/gesture chunks stay distinct.
     * No interpolation,coordinate conversion,synthetic IMU/PPG signals or user-to-glove attribution is performed.
     */
    async getActivity(r: ManusActivityRequest | undefined, c: Context) {
      const frame = await c.session.read(r, c.signal);
      if (!frame) return error("closed");
      return frame;
    },
    streams: Object.freeze({
      /** Source-paced,one shared reader,no prefetch or polling timer. Breaking leaves acquisition open;disconnect explicitly.
       * For awaited callbacks,use consumeHealthStream from health-codec/api.
       */
      async *activity(r: ManusActivityRequest | undefined, c: Context) {
        for (;;) {
          const frame = await c.session.read(r, c.signal);
          if (!frame) return;
          yield frame;
        }
      },
    }),
    reservedCommands: Object.freeze(["stop"]),
    commands: Object.freeze({
      /** Dispatch finite five-finger vibration for one selected,host-authorized glove. Native worker owns hold/zero;receipt is not physical confirmation. */
      async output(request: ManusOutputRequest, c: Context) {
        return c.session.output(request, c.signal);
      },
      /** Reserved native stop with ordered intent;continues after caller cancellation once dispatched. Unconfirmed stops end the context and retain their receipt. */
      async stop(request: ManusStopRequest, c: Context) {
        return c.session.stop(request, c.signal);
      },
      /** Full native haptic status for this host policy. Source quarantine closes the context;status remains returned as data. */
      async outputStatus(request: ManusStatusRequest | undefined, c: Context) {
        return c.session.outputStatus(request, c.signal);
      },
    }),
  });
}
