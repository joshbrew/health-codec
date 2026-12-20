import { fixture, source, reply } from "./viatom.mjs";
export function ecnState() {
  return Uint8Array.of(255, 0x34, 0x92, 254, 4, 5, 6, 7, 8, 9);
}
/** Synthetic ECN push peer; independent fixture envelope/CRC, no native SDK. */
export function ecnStreamPeer(options = {}) {
  const f = ecnPeer({
    ...options,
    respond: (q) => {
      const custom = options.respond?.(q);
      if (custom !== undefined) return custom;
      if ([1, 2, 4, 5].includes(q.command)) return new Uint8Array();
    },
  });
  return {
    ...f,
    options: { ...f.options, profile: "ecn-sdk139-stream" },
    push(
      command = 6,
      payload = ecnLive(),
      {
        sequence = 255,
        status = 1,
        fragment = 3,
        receivedTimeMs = 1793300000000,
      } = {},
    ) {
      const wire = reply("ecn", command, sequence, payload, status);
      for (let i = 0; i < wire.length; i += fragment)
        f.state.notifications(wire.slice(i, i + fragment), receivedTimeMs);
    },
  };
}
export function ecnLive(channels = 2, points = 4) {
  const raw = new Uint8Array(13 + channels * points);
  raw.set(ecnState());
  raw[10] = channels;
  new DataView(raw.buffer).setUint16(11, points, true);
  for (let i = 13; i < raw.length; i++) raw[i] = ((i - 13) * 67) & 255;
  return raw;
}
export function ecnList(names = ["record.dat", "测量.dat"]) {
  const raw = new Uint8Array(1 + names.length * 16);
  raw[0] = names.length;
  names.forEach((s, i) => raw.set(new TextEncoder().encode(s), 1 + i * 16));
  return raw;
}
export const ecnFile = Uint8Array.of(0, 128, 255, 165, 20, 14, 42, 0, 0, 7);
export function ecnPeer(options = {}) {
  const commands = [],
    f = fixture("oxy2", {
      ...options,
      respond: (q) => {
        commands.push(q);
        const custom = options.respond?.(q);
        if (custom !== undefined) return custom;
        if (q.command === 3) return ecnState();
        if (q.command === 6 || q.command === 8) return ecnLive();
        if (q.command === 7)
          return new TextEncoder().encode(
            JSON.stringify({
              DiagnosisResult: ["reported-text"],
              Future: { vendor: true },
            }),
          );
        if (q.command === 241) return ecnList();
        if (q.command === 242) {
          const size = new Uint8Array(4);
          new DataView(size.buffer).setUint32(0, ecnFile.length, true);
          return size;
        }
        if (q.command === 243) {
          const offset = new DataView(
            q.payload.buffer,
            q.payload.byteOffset,
            q.payload.byteLength,
          ).getUint32(0, true);
          return ecnFile.slice(offset, offset + 3);
        }
        if (q.command === 244) return new Uint8Array();
        throw Error("Unexpected ECN command " + q.command);
      },
    });
  return {
    ...f,
    commands,
    options: {
      profile: "ecn-sdk139-demand",
      responseCounter: "echo-request",
      source,
      expectedDeviceId: "selected",
      openLink: () => f.link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
