import { ViatomError, viatomGatt, type ViatomFrame } from "../types.js";
import { createViatomRequestSession } from "../request-session.js";
import { createViatomFileTransfer } from "../file-transfer.js";
import { snapshotBp2Native } from "../bp2/native.js";
import {
  lpBp2wPolicy,
  lpBp2wIndexPolicy,
  decodeViatomLpBp2wInfo,
  decodeViatomLpBp2wStatus,
  decodeViatomLpBp2wLive,
  decodeViatomLpBp2wConfig,
  decodeViatomLpBp2wIndex,
} from "./codec.js";
import type {
  ViatomLpBp2wNativeOptions,
  ViatomLpBp2wInfo,
  ViatomLpBp2wConnection,
} from "./types.js";
export const viatomLpBp2wGatt = viatomGatt.oxy;
export function snapshotLpBp2w(
  input: ViatomLpBp2wNativeOptions,
): ViatomLpBp2wNativeOptions {
  lpBp2wPolicy(input);
  return {
    ...snapshotBp2Native({ ...input, profile: "bp2-sdk139-rt" }),
    profile: "lpbp2w-sdk139-rt",
  };
}
/** Selected plaintext native LP-BP2W. Setup reads E1 only;no SDK clock/WiFi writes or automatic polling.
 * Shared bounded A5 session,exclusive native link,acknowledged F4 on index/file downloads.
 */
export function createViatomLpBp2w(
  input: ViatomLpBp2wNativeOptions,
): ViatomLpBp2wConnection {
  const o = snapshotLpBp2w(input);
  let info: ViatomLpBp2wInfo | undefined,
    infoResponse: ViatomFrame | undefined,
    polls = 0,
    statusReads = 0;
  const pin = (frame: ViatomFrame) => {
    const value = decodeViatomLpBp2wInfo(frame.payload),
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
    family: "lpbp2w",
    initialSequence: 0,
    initialize: async (exchange) => {
      pin(await exchange(0xe1));
    },
  });
  const transfer = createViatomFileTransfer(session, o.source, "lpbp2w", {
    sizeReplyBytes: 4,
  });
  const clock = (frame: ViatomFrame) => ({
    kind: "utc-ms" as const,
    timeMs: frame.receivedTimeMs!,
  });
  let closing: ReturnType<ViatomLpBp2wConnection["close"]> | undefined;
  return Object.freeze<ViatomLpBp2wConnection>({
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
        return { data: decodeViatomLpBp2wConfig(frame.payload), frame };
      }),
    async readIndex(options) {
      const p = lpBp2wIndexPolicy(options),
        d = { ...options.download },
        name = {
          users: "user.list",
          "blood-pressure": "bp2nibp.list",
          ecg: "bp2ecg.list",
        }[p.kind];
      const download = await transfer.readFile(name, {
        ...d,
        maxBytes: Math.min(d.maxBytes ?? p.maxBytes, p.maxBytes),
      });
      return { data: decodeViatomLpBp2wIndex(download.bytes, p), download };
    },
    readFile: (name, options) => transfer.readFile(name, options),
    getStatus: () =>
      session.operation(async () => {
        const frame = await session.exchange(6);
        statusReads++;
        return {
          kind: "lpbp2w-status",
          source: o.source,
          data: decodeViatomLpBp2wStatus(frame.payload, o),
          frame,
          clock: clock(frame),
          clockBasis: "host-receipt",
        };
      }),
    read: () =>
      session.operation(async () => {
        const frame = await session.exchange(8),
          data = decodeViatomLpBp2wLive(frame.payload, o);
        return {
          kind: "lpbp2w-live",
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
