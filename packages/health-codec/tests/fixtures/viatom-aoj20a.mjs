import { source } from "./viatom.mjs";
export function aojPacket(command, payload, declaredLength = payload.length) {
  const b = new Uint8Array(5 + payload.length);
  b.set([170, 1, command, declaredLength]);
  b.set(payload, 4);
  let xor = 0;
  for (let i = 1; i < b.length - 1; i++) xor ^= b[i];
  b[b.length - 1] = xor;
  return b;
}
export const aojInfo = Uint8Array.of(3, 0xa7, 255);
export const aojTemperature = Uint8Array.of(0x0e, 0x74, 3); //37C,ear
export function aojRecord(
  number = 1,
  {
    year = 24,
    month = 2,
    day = 29,
    hour = 23,
    minute = 59,
    temperature = 3700,
  } = {},
) {
  return Uint8Array.of(
    number,
    year,
    month,
    day,
    hour,
    minute,
    temperature >> 8,
    temperature & 255,
  );
}
export function aojPeer({
  fragment = 3,
  historyRows = [aojRecord(1), aojRecord(0)],
  respond,
  maxWriteBytes = 20,
} = {}) {
  let closed = false;
  const requests = [],
    pending = [],
    state = { closeCalls: 0, notifications: undefined };
  const push = (
    command,
    payload,
    {
      declaredLength = payload.length,
      receivedTimeMs = 1793300000000,
      split = fragment,
    } = {},
  ) => {
    const b = aojPacket(command, payload, declaredLength);
    for (let i = 0; i < b.length; i += split)
      state.notifications(b.slice(i, i + split), receivedTimeMs);
  };
  const link = {
    id: "selected",
    ready: Promise.resolve(),
    maxWriteBytes,
    get closed() {
      return closed;
    },
    async subscribe(fn) {
      state.notifications = fn;
    },
    async read() {
      return new Uint8Array();
    },
    async write(bytes) {
      pending.push(...bytes);
      if (pending.length < 4 || pending.length < 5 + pending[3]) return;
      const raw = Uint8Array.from(pending.splice(0)),
        q = { command: raw[2], payload: raw.slice(4, -1), raw };
      requests.push(q);
      if (respond?.(q, push) === false) return;
      if (q.command === 213) push(197, aojInfo);
      else if (q.command === 209)
        push(193, aojTemperature, { declaredLength: 99 });
      else if (q.command === 211) {
        for (const row of historyRows) push(195, row);
        push(195, new Uint8Array());
      } else throw Error("Unexpected request " + q.command);
    },
    async close() {
      state.closeCalls++;
      closed = true;
      return { forced: false };
    },
  };
  return {
    link,
    requests,
    state,
    push,
    options: {
      profile: "aoj20a-sdk139-readonly",
      source,
      expectedDeviceId: "selected",
      expectedVersionRaw: 255,
      openLink: () => link,
      timeoutMs: 100,
      closeTimeoutMs: 100,
    },
  };
}
