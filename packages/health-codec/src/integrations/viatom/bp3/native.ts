import { ViatomError, viatomGatt, type ViatomFrame } from "../types.js";
import { createViatomRequestSession } from "../request-session.js";
import { decodeViatomBattery } from "../codec.js";
import { createViatomFileTransfer } from "../file-transfer.js";
import { snapshotBp2Native } from "../bp2/native.js";
import {
  bp3Policy,
  bp3IndexPolicy,
  decodeViatomBp3Info,
  decodeViatomBp3Status,
  decodeViatomBp3Live,
  decodeViatomBp3Config,
  decodeViatomBp3Index,
} from "./codec.js";
import type {
  ViatomBp3NativeOptions,
  ViatomBp3Info,
  ViatomBp3Connection,
} from "./types.js";
export const viatomBp3Gatt = viatomGatt.oxy;
export function snapshotBp3(
  input: ViatomBp3NativeOptions,
): ViatomBp3NativeOptions {
  bp3Policy(input);
  if (
    ![
      "BP3A",
      "BP3B",
      "BP3C",
      "BP3D",
      "BP3E",
      "BP3F",
      "BP3G",
      "BP3H",
      "BP3K",
      "BP3L",
      "BP3Z",
    ].includes(input.model)
  )
    throw new ViatomError("input");
  return {
    ...snapshotBp2Native({ ...input, profile: "bp2-sdk139-rt" }),
    profile: "bp3-sdk139-rt",
    model: input.model,
  };
}
/** Selected plaintext native BP3 family. Setup reads E1 only;no SDK clock/WiFi writes or automatic polling.
 * Shared bounded A5 session,exclusive native link,acknowledged F4 on index/file downloads.
 */
export function createViatomBp3(
  input: ViatomBp3NativeOptions,
): ViatomBp3Connection {
  const o = snapshotBp3(input);
  let info: ViatomBp3Info | undefined,
    infoResponse: ViatomFrame | undefined,
    polls = 0,
    statusReads = 0;
  const pin = (frame: ViatomFrame) => {
    const value = decodeViatomBp3Info(frame.payload),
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
    family: "bp3",
    initialSequence: 0,
    initialize: async (exchange) => {
      pin(await exchange(0xe1));
    },
  });
  const transfer = createViatomFileTransfer(session, o.source, "bp3", {
    sizeReplyBytes: 4,
  });
  const clock = (frame: ViatomFrame) => ({
    kind: "utc-ms" as const,
    timeMs: frame.receivedTimeMs!,
  });
  let closing: ReturnType<ViatomBp3Connection["close"]> | undefined;
  return Object.freeze<ViatomBp3Connection>({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata() {
      if (!info) throw new ViatomError("closed");
      return {
        profile: o.profile,
        model: o.model,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse!),
        mode: "readonly-demand",
        responseStatus: o.responseStatus,
        responseCounter: o.responseCounter,
        calibration: o.calibration ?? "native-counts",
        documentedLiveEcgRateHz: 125,
        automaticPolling: false,
      };
    },
    getInfo: () =>
      session.operation(async () => pin(await session.exchange(0xe1))),
    getBattery: () =>
      session.operation(async () => {
        const frame = await session.exchange(228);
        return { data: decodeViatomBattery(frame.payload), frame };
      }),
    getConfig: () =>
      session.operation(async () => {
        const frame = await session.exchange(0);
        return { data: decodeViatomBp3Config(frame.payload), frame };
      }),
    async readIndex(options) {
      const p = bp3IndexPolicy(options),
        d = { ...options.download },
        name = {
          users: "user.list",
          "blood-pressure": "bp.list",
          ecg: "ecg.list",
        }[p.kind];
      const download = await transfer.readFile(name, {
        ...d,
        maxBytes: Math.min(d.maxBytes ?? p.maxBytes, p.maxBytes),
      });
      return { data: decodeViatomBp3Index(download.bytes, p), download };
    },
    readFile: (name, options) => transfer.readFile(name, options),
    getStatus: () =>
      session.operation(async () => {
        const frame = await session.exchange(6);
        statusReads++;
        return {
          kind: "bp3-status",
          source: o.source,
          data: decodeViatomBp3Status(frame.payload, o),
          frame,
          clock: clock(frame),
          clockBasis: "host-receipt",
        };
      }),
    read: () =>
      session.operation(async () => {
        const frame = await session.exchange(8),
          data = decodeViatomBp3Live(frame.payload, o);
        return {
          kind: "bp3-live",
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
      (closing ??= session.close().then((r) => ({
        ...r,
        nativeAcquisitionStopped: false as const,
        fileReadClosed: transfer.fileReadClosed(),
      }))),
  });
}
