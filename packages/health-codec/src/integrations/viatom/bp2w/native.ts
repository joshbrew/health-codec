import { ViatomError, viatomGatt, type ViatomFrame } from "../types.js";
import { createViatomRequestSession } from "../request-session.js";
import { createViatomFileTransfer } from "../file-transfer.js";
import { decodeViatomFileList } from "../files.js";
import { snapshotBp2Native } from "../bp2/native.js";
import {
  bp2wPolicy,
  decodeViatomBp2wInfo,
  decodeViatomBp2wStatus,
  decodeViatomBp2wLive,
  decodeViatomBp2wConfig,
} from "./codec.js";
import type {
  ViatomBp2wNativeOptions,
  ViatomBp2wInfo,
  ViatomBp2wConnection,
} from "./types.js";
export const viatomBp2wGatt = viatomGatt.oxy;
export function snapshotBp2w(
  input: ViatomBp2wNativeOptions,
): ViatomBp2wNativeOptions {
  bp2wPolicy(input);
  return {
    ...snapshotBp2Native({ ...input, profile: "bp2-sdk139-rt" }),
    profile: "bp2w-sdk139-rt",
  };
}
/** Selected plaintext native BP2W:INFO-only setup,explicit demand/config/list/download. No SDK time sync,measurement control or autonomous polling. */
export function createViatomBp2w(
  input: ViatomBp2wNativeOptions,
): ViatomBp2wConnection {
  const o = snapshotBp2w(input);
  let info: ViatomBp2wInfo | undefined,
    infoResponse: ViatomFrame | undefined,
    polls = 0,
    statusReads = 0;
  const pin = (frame: ViatomFrame) => {
    const value = decodeViatomBp2wInfo(frame.payload),
      p = o.expectedInfo;
    if (
      value.serial !== p.serial ||
      new TextDecoder().decode(value.branchBytes) !== p.branch ||
      value.deviceType !== p.deviceType ||
      value.firmware.some((n, i) => n !== p.firmware[i])
    )
      throw new ViatomError("ownership");
    info = value;
    infoResponse = frame;
    return structuredClone(value);
  };
  const session = createViatomRequestSession({
    ...o,
    family: "bp2w",
    initialSequence: 0,
    initialize: async (exchange) => {
      pin(await exchange(0xe1));
    },
  });
  const transfer = createViatomFileTransfer(session, o.source, "bp2w", {
    sizeReplyBytes: 4,
  });
  const clock = (frame: ViatomFrame) => ({
    kind: "utc-ms" as const,
    timeMs: frame.receivedTimeMs!,
  });
  let closing: ReturnType<ViatomBp2wConnection["close"]> | undefined;
  return Object.freeze<ViatomBp2wConnection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info) throw new ViatomError("closed");
      return {
        profile: o.profile,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse!),
        mode: "readonly-demand",
        responseStatus: o.responseStatus,
        responseCounter: o.responseCounter,
        calibration: o.calibration ?? "native-counts",
        documentedLiveEcgRateHz: 250,
        automaticPolling: false,
      };
    },
    getInfo: () =>
      session.operation(async () => pin(await session.exchange(0xe1))),
    getConfig: () =>
      session.operation(async () => {
        const frame = await session.exchange(0);
        return { data: decodeViatomBp2wConfig(frame.payload), frame };
      }),
    listFiles: () =>
      session.operation(async () => {
        const raw = await session.exchange(241);
        if (raw.payload.length && raw.payload[0] > 127)
          throw new ViatomError("capacity");
        return {
          source: o.source,
          files: decodeViatomFileList("oxy2", raw.payload),
          raw,
        };
      }),
    readFile: (name, options) => transfer.readFile(name, options),
    getStatus: () =>
      session.operation(async () => {
        const frame = await session.exchange(6);
        statusReads++;
        return {
          kind: "bp2w-status",
          source: o.source,
          data: decodeViatomBp2wStatus(frame.payload, o),
          frame,
          clock: clock(frame),
          clockBasis: "host-receipt",
        };
      }),
    read: () =>
      session.operation(async () => {
        const frame = await session.exchange(8),
          data = decodeViatomBp2wLive(frame.payload, o);
        return {
          kind: "bp2w-live",
          source: o.source,
          index: polls++,
          data,
          frame,
          clock: clock(frame),
          clockBasis: "host-receipt",
        };
      }),
    stats: () => ({ ...session.stats(), polls, statusReads }),
    close: () =>
      (closing ??= session
        .close()
        .then((r) => ({
          ...r,
          nativeAcquisitionStopped: false as const,
          fileReadClosed: transfer.fileReadClosed(),
        }))),
  });
}
