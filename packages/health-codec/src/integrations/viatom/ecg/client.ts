import { createSource } from "../../../core/index.js";
import { ViatomError, type ViatomFrame } from "../types.js";
import { decodeViatomFileList } from "../files.js";
import { createViatomRequestSession } from "../request-session.js";
import { createViatomFileTransfer } from "../file-transfer.js";
import { snapshotMonitorPolicy } from "./monitor-policy.js";
import { viatomEcgGain } from "./gain.js";
import { decodeViatomEr1Axis } from "./axis.js";
import { decodeViatomEcgConfig, decodeViatomMonitorMode } from "./config.js";
import { decodeViatomMonitorLive } from "./monitor.js";
import type { ViatomMonitorFamily } from "./monitor-types.js";
import {
  decodeViatomEcgInfo,
  decodeViatomEcgLive,
  viatomEcgGatt,
} from "./codec.js";
import type {
  ViatomEcgOptions,
  ViatomEcgConnection,
  ViatomEcgFamily,
  ViatomEcgInfo,
  ViatomEcgCloseReport,
  ViatomEcgFileOptions,
  ViatomEcgMetadata,
  ViatomEcgLive,
} from "./types.js";
/** Read-only demand-driven ECG/monitor sessions over one canonical envelope/transport/lifecycle. No SDK,clock sync,automatic polling or measurement control. */
export function createViatomEcg<const F extends ViatomEcgFamily>(
  input: ViatomEcgOptions<F> & { readonly family: F },
): ViatomEcgConnection<F> {
  if (
    !input ||
    !["er1", "er2", "er3", "lepod"].includes(input.family) ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId.length ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.expectedSerial !== undefined &&
      (typeof input.expectedSerial !== "string" ||
        !input.expectedSerial.length ||
        input.expectedSerial.length > 18)) ||
    (input.expectedBranch !== undefined &&
      (typeof input.expectedBranch !== "string" ||
        !/^[\x20-\x7e]{8}$/.test(input.expectedBranch))) ||
    (input.expectedFirmware !== undefined &&
      (!Array.isArray(input.expectedFirmware) ||
        input.expectedFirmware.length !== 4 ||
        [...input.expectedFirmware].some(
          (v) => !Number.isInteger(v) || v < 0 || v > 255,
        )))
  )
    throw new ViatomError("input");
  const monitor = input.family === "er3" || input.family === "lepod";
  if (monitor && (!input.expectedBranch || !input.expectedFirmware))
    throw new ViatomError("input");
  if (monitor ? input.calibration !== undefined : input.decode !== undefined)
    throw new ViatomError("input");
  const decode = monitor
    ? snapshotMonitorPolicy(input.family as ViatomMonitorFamily, input.decode)
    : undefined;
  const o = {
      ...input,
      family: input.family as F,
      expectedFirmware: input.expectedFirmware
        ? [...input.expectedFirmware]
        : undefined,
      source: createSource({
        ...input.source,
        deviceId: input.expectedDeviceId,
      }),
    },
    calibration = monitor ? null : (o.calibration ?? "native-counts");
  if (!monitor) viatomEcgGain(calibration!);
  let polls = 0,
    readyDone = false,
    info: ViatomEcgInfo<F> | undefined,
    infoResponse: ViatomFrame | undefined,
    closing: Promise<ViatomEcgCloseReport> | undefined;
  const session = createViatomRequestSession({
    ...o,
    responseStatus: 1,
    accessRequiredStatus: 242,
    initialSequence: o.family === "er2" ? 1 : 0,
    initialize: async (exchange) => {
      pin(await exchange(225));
      readyDone = true;
    },
  });
  const { ready, operation } = session,
    exchange = (command: number, body?: Uint8Array) =>
      session.exchange(
        command,
        body,
        o.family === "er2" && command >= 242 && command <= 244 ? 0 : undefined,
      );
  const transfer = createViatomFileTransfer(session, o.source, o.family, {
    exchange,
  });
  const close = () =>
    (closing ??= session.close().then((r) => ({
      ...r,
      nativeAcquisitionStopped: false as const,
      fileReadClosed: transfer.fileReadClosed(),
    })));
  const pin = (frame: ViatomFrame) => {
    const next = decodeViatomEcgInfo(o.family, frame.payload);
    if (
      (o.expectedSerial !== undefined && next.serial !== o.expectedSerial) ||
      (o.expectedBranch !== undefined &&
        new TextDecoder().decode(next.branchBytes) !== o.expectedBranch) ||
      (o.expectedFirmware &&
        next.firmware.some((v, i) => v !== o.expectedFirmware![i]))
    )
      throw new ViatomError("ownership");
    info = next;
    infoResponse = frame;
    return structuredClone(next);
  };
  return Object.freeze({
    ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!readyDone) throw new ViatomError("closed");
      return {
        family: o.family,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info!),
        infoResponse: structuredClone(infoResponse!),
        calibration,
        sampleRateHz: monitor ? null : 125,
        documentedNominalRateHz: monitor ? 250 : 125,
        ...(decode ? { decode: structuredClone(decode) } : {}),
        mode: "readonly-demand" as const,
      } as ViatomEcgMetadata<F>;
    },
    close,
    stats: () => ({ ...session.stats(), polls }),
    getInfo: () => operation(async () => pin(await exchange(225))),
    getConfig: () =>
      operation(async () => {
        const frame = await exchange(monitor ? 9 : 0),
          data = decodeViatomEcgConfig(
            o.family,
            frame.payload,
            o.maxPayloadBytes,
          );
        return {
          ...frame,
          data,
          source: o.source,
          clock: { kind: "utc-ms" as const, timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt" as const,
        };
      }),
    ...(o.family === "er1"
      ? {
          getAxis: () =>
            operation(async () => {
              const frame = await exchange(9),
                data = decodeViatomEr1Axis(frame.payload);
              return {
                kind: "ecg-axis" as const,
                source: o.source,
                family: "er1" as const,
                index: polls++,
                data,
                frame,
                clock: {
                  kind: "utc-ms" as const,
                  timeMs: frame.receivedTimeMs!,
                },
                clockBasis: "host-receipt" as const,
              };
            }),
        }
      : {}),
    ...(monitor
      ? {
          getMode: () =>
            operation(async () => {
              const raw = await exchange(0);
              const data = decodeViatomMonitorMode(
                o.family as ViatomMonitorFamily,
                raw.payload,
              );
              return {
                ...data,
                raw,
                source: o.source,
                clock: { kind: "utc-ms" as const, timeMs: raw.receivedTimeMs! },
                clockBasis: "host-receipt" as const,
              };
            }),
        }
      : {
          listFiles: () =>
            operation(async () => {
              const raw = await exchange(241);
              return {
                source: o.source,
                family: o.family,
                files: decodeViatomFileList("oxy2", raw.payload),
                raw,
              };
            }),
        }),
    readFile: (name: string, options?: ViatomEcgFileOptions<F>) =>
      transfer.readFile(name, options),
    read: () =>
      operation(async () => {
        const frame = await exchange(
          o.family === "er3" ? 6 : 3,
          o.family === "er1" ? Uint8Array.of(125) : undefined,
        );
        return {
          kind: "ecg-live" as const,
          source: o.source,
          index: polls++,
          data: (monitor
            ? decodeViatomMonitorLive(
                o.family as ViatomMonitorFamily,
                frame.payload,
                decode,
              )
            : decodeViatomEcgLive(
                o.family as "er1" | "er2",
                frame.payload,
                calibration!,
              )) as ViatomEcgLive<F>,
          frame,
          clock: { kind: "utc-ms" as const, timeMs: frame.receivedTimeMs! },
          clockBasis: "host-receipt" as const,
        };
      }),
  }) as unknown as ViatomEcgConnection<F>;
}
