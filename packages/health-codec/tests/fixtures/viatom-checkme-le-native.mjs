import { fixture, reply, gattFixture } from "./viatom.mjs";
import { checkmeLog, checkmeRecording } from "./viatom-checkme-le.mjs";
export const checkmePins = {
  SN: "SYNTHETIC-LE",
  Model: "CheckmeLE-fixture",
  SoftwareVer: "1.0",
  FileVer: "1",
  SPCPVer: "1",
};
export const checkmeName = "20261028123456";
export function nativeCheckme({
  files,
  chunkBytes = 9,
  info = {},
  declaredDelta = 0,
  sizeReplyBytes = 4,
  holdCommand,
  endStatus = 0,
  replyCounter,
  badCommand,
  respond,
  ...other
} = {}) {
  const data = files ?? {
    "ecg.dat": checkmeLog("ecg"),
    "oxi.dat": checkmeLog("oximetry"),
    "2dlc.dat": checkmeLog("daily-check"),
    "temp.dat": checkmeLog("temperature"),
    [checkmeName]: checkmeRecording(),
  };
  const state = {
    commands: [],
    starts: 0,
    ends: 0,
    chunks: 0,
    name: null,
    offset: 0,
  };
  let f;
  f = fixture("oxy", {
    ...other,
    respond: (q) => {
      state.commands.push({
        command: q.command,
        counter: q.sequence,
        payload: q.payload.slice(),
      });
      const custom = respond?.(q);
      if (custom !== undefined) return custom;
      let payload = new Uint8Array(),
        status = 0;
      if (q.command === 20)
        payload = new TextEncoder().encode(
          JSON.stringify({
            ...checkmePins,
            HardwareVer: "fixture",
            LanguageVer: "en",
            Application: "fixture",
            Future: { value: 42 },
            ...info,
          }),
        );
      if (q.command === 3) {
        state.starts++;
        state.name = new TextDecoder().decode(q.payload.subarray(0, -1));
        state.offset = 0;
        if (!Object.hasOwn(data, state.name)) status = 1;
        else {
          payload = new Uint8Array(sizeReplyBytes);
          let size = data[state.name].length + declaredDelta;
          for (let i = 0; i < sizeReplyBytes; i++) {
            payload[i] = size & 255;
            size = Math.floor(size / 256);
          }
        }
      }
      if (q.command === 4) {
        state.chunks++;
        payload = data[state.name].slice(
          state.offset,
          state.offset + chunkBytes,
        );
        state.offset += payload.length;
      }
      if (q.command === 5) {
        state.ends++;
        status = endStatus;
      }
      if (q.command === holdCommand) return { noReply: true };
      if (replyCounter !== undefined || q.command === badCommand) {
        const raw = reply(
          "oxy",
          q.command,
          replyCounter ?? q.sequence,
          payload,
          status,
        );
        if (q.command === badCommand) raw[raw.length - 1] ^= 1;
        queueMicrotask(() => f.state.notifications(raw));
        return { noReply: true };
      }
      return { payload, status };
    },
  });
  const options = {
    profile: "checkme-le-classic-v1",
    source: f.options.source,
    expectedDeviceId: "selected",
    expectedInfo: { ...checkmePins },
    responseCounter: "echo-request",
    sizeReplyBytes: 4,
    openLink: f.options.openLink,
    timeoutMs: 100,
    closeTimeoutMs: 100,
  };
  return { ...f, nativeState: state, options };
}
export function nativeCheckmeGatt(protocol, options = {}) {
  const peer = nativeCheckme(options),
    g = gattFixture("oxy", protocol, { peer });
  const { openLink, ...rest } = peer.options;
  return {
    ...g,
    ...peer,
    device: g.device,
    requested: g.requested,
    options: { ...rest, device: g.device },
  };
}
