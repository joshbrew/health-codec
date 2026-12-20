import {
  callbackDevice,
  LocalDeviceError as E,
  type LocalRoute,
} from "../../api/callback.js";
import {
  captureClariusCastEvent,
  castLimits,
  clariusCastEventBytes,
} from "./cast.js";
import type {
  ClariusCastDeviceOptions,
  ClariusCastHost,
  ClariusCastEvent,
  ClariusCastImage,
  ClariusCastCallbacks,
} from "./cast-types.js";
type Imu = Extract<ClariusCastEvent, { kind: "imu" }>;
/** Receive-only Cast13.1 host composition. Host controls SDK loading/Qt/thread ownership, exact App/runtime
 * compatibility and native tools; construction/import opens nothing. Common getters consume one callback,
 * not a cached latest value. getEvents/streams.events retain all correlated fields; filtered getters count
 * unrelated callbacks as ignored. Only one common reader may own the callback session at a time. */
export function clariusCastDevice<Input, C extends ClariusCastHost>(
  options: ClariusCastDeviceOptions<Input, C>,
) {
  if (typeof options?.connect !== "function") throw new E("invalid-output");
  const lim = castLimits(options),
    connect = options.connect;
  const routes = castRoutes();
  return callbackDevice<Input, C, ClariusCastEvent, typeof routes>({
    id: "clarius:cast13.1",
    transport: "native",
    routes,
    retainedBytes: clariusCastEventBytes,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes ?? 32 * 1024 ** 2,
    bufferWhileIdle: options.bufferWhileIdle,
    async connect(input, sink, signal) {
      let failed = false;
      const fail = (error?: unknown) => {
        failed = true;
        sink.fail(error);
      };
      const emit = (event: ClariusCastEvent) => {
        if (failed || signal.aborted) return;
        try {
          const snapshot = captureClariusCastEvent(event, lim);
          void sink.push(snapshot).catch(fail);
        } catch (error) {
          fail(error);
        }
      };
      const image = (
        kind: "raw" | "processed",
        data: Uint8Array,
        info: unknown,
        npos: number,
        positions: unknown,
      ) => {
        if (failed || signal.aborted) return;
        try {
          if (
            !Number.isInteger(npos) ||
            npos < 0 ||
            npos > lim.maxPositions ||
            (npos === 0 &&
              positions !== null &&
              (!Array.isArray(positions) || positions.length !== 0)) ||
            (npos > 0 &&
              (!Array.isArray(positions) || positions.length !== npos))
          ) {
            fail(new E("invalid-output"));
            return;
          }
          emit({
            kind,
            data,
            info,
            positions: positions ?? [],
          } as ClariusCastEvent);
        } catch (error) {
          fail(error);
        }
      };
      const callbacks = Object.freeze<ClariusCastCallbacks>({
        newProcessedImageFn: (data, info, n, pos) =>
          image("processed", data, info, n, pos),
        newRawImageFn: (data, info, n, pos) => image("raw", data, info, n, pos),
        newSpectralImageFn: (data, info) =>
          emit({ kind: "spectral", data, info }),
        newImuDataFn: (position) => emit({ kind: "imu", position }),
        newImageReadyFn: (stream, timestamp, size) =>
          emit({ kind: "ready", stream, timestamp, size }),
        freezeFn: (state) => emit({ kind: "freeze", state }),
        buttonFn: (button, clicks) => emit({ kind: "button", button, clicks }),
        progressFn: (progress) => emit({ kind: "progress", progress }),
        errorFn: (message) => emit({ kind: "error", message }),
        fail,
      });
      const c = await connect(input, callbacks, signal);
      if (c.headerVersion !== "13.1.0" || c.closed) {
        await c.close();
        throw new E("invalid-output");
      }
      return c;
    },
  });
}
/** Shared native-event projections for callback and demand-driven sources. */
export function castRoutes() {
  return {
    events: { select: (e: ClariusCastEvent) => e },
    imaging: {
      select: (e: ClariusCastEvent): ClariusCastImage | undefined =>
        e.kind === "processed" || e.kind === "raw" || e.kind === "spectral"
          ? e
          : undefined,
    },
    accelerometer: {
      select: (e: ClariusCastEvent) =>
        e.kind === "imu" ? axes(e, "a", "g-normalized") : undefined,
    },
    gyroscope: {
      select: (e: ClariusCastEvent) =>
        e.kind === "imu" ? axes(e, "g", "rad/s") : undefined,
    },
    magnetometer: {
      select: (e: ClariusCastEvent) =>
        e.kind === "imu" ? axes(e, "m", "earth-field-normalized") : undefined,
    },
  } satisfies Record<string, LocalRoute<ClariusCastHost, ClariusCastEvent>>;
}
function axes<const K extends "a" | "g" | "m", const U extends string>(
  e: Imu,
  key: K,
  unit: U,
) {
  return Object.freeze({
    x: e.position[`${key}x`],
    y: e.position[`${key}y`],
    z: e.position[`${key}z`],
    unit,
    timestampNs: e.position.tm,
  });
}
