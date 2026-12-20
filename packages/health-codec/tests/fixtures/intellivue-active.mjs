import {
  decodeIntellivueDataExport,
  IntellivueError,
} from "health-codec/clinical/intellivue";
import {
  offer,
  accepted,
  mdsPacket,
  join,
  u16,
  u32,
  list,
  attr,
} from "./intellivue-control.mjs";
import { numeric, wave } from "./intellivue.mjs";
export const source = {
  targetUserId: "owner",
  connectionId: "connection",
  deviceId: "selected-monitor",
  transport: "udp",
};
export const peer = { address: "127.0.0.1", port: 24105 };
export function result(
  request,
  {
    sequence = 0,
    ro = 2,
    linkedState = 3,
    linkedCount = 1,
    invokeId,
    pollNumber,
    objectCode,
    attributeGroup,
    wrongObject = false,
  } = {},
) {
  const r = decodeIntellivueDataExport(request, {
      profile: offer.profile,
      contextId: 2,
    }),
    c = r.command,
    d = new DataView(
      c.payload.buffer,
      c.payload.byteOffset,
      c.payload.byteLength,
    );
  const extended = c.actionType === 61755,
    code = objectCode ?? d.getUint16(4),
    group = attributeGroup ?? d.getUint16(6);
  const values =
    code === 6
      ? [attr(0x0950, numeric())]
      : code === 9
        ? [attr(2414, wave())]
        : [];
  const payload = join(
    u16(pollNumber ?? d.getUint16(0)),
    ...(extended ? [u16(sequence)] : []),
    u32(0x12345678),
    new Uint8Array(8).fill(255),
    u16(1),
    u16(code),
    u16(group),
    list(join(u16(0), list(join(u16(9), list(...values))))),
  );
  const command = join(
    u16(wrongObject ? 35 : 33),
    u16(0),
    u16(0),
    u16(c.actionType),
    u16(payload.length),
    payload,
  );
  const body = join(
    ...(ro === 5 ? [Uint8Array.of(linkedState, linkedCount)] : []),
    u16(invokeId ?? r.invokeId),
    u16(7),
    u16(command.length),
    command,
  );
  return join(u16(0xe100), u16(2), u16(ro), u16(body.length), body);
}
export function activeOptions(port, extra = {}) {
  return {
    mode: "active-read-only",
    source,
    peer,
    association: offer,
    polls: [{ kind: "single", objectType: "numerics", attributeGroup: 0x0803 }],
    resultClock: { kind: "client-monotonic" },
    openDatagrams: () => port,
    ...extra,
  };
}
export function syntheticPort({ onPoll, onAssociation, onControl } = {}) {
  const queue = [];
  let pending,
    closed = false,
    reads = 0,
    openReads = 0,
    maxReaders = 0,
    closes = 0,
    ordinal = 0;
  const writes = [];
  const push = (bytes, p = peer) => {
    if (closed) return;
    const d = { bytes, peer: { ...p }, receivedTimeMs: 123 + ordinal++ };
    if (pending) {
      const f = pending;
      pending = undefined;
      f.resolve(d);
    } else queue.push(d);
  };
  const port = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    writes,
    push,
    stats: () => ({ reads, maxReaders, closes, queued: queue.length }),
    async read() {
      if (closed) throw new IntellivueError("closed");
      reads++;
      openReads++;
      maxReaders = Math.max(maxReaders, openReads);
      try {
        if (queue.length) return queue.shift();
        return await new Promise((resolve, reject) => {
          pending = { resolve, reject };
        });
      } finally {
        openReads--;
      }
    },
    async write(bytes) {
      if (closed) throw new IntellivueError("closed");
      const b = new Uint8Array(bytes);
      writes.push(b);
      if (b[0] === 13) {
        if (onAssociation) await onAssociation(b, push, port);
        else {
          push(accepted());
          push(mdsPacket());
        }
      } else if (b[0] === 9) {
        if (onControl) await onControl(b, push, port);
        else
          push(
            Uint8Array.from([
              10,
              ...b.subarray(1, 13),
              0x63,
              ...b.subarray(14),
            ]),
          );
      } else if (b[0] === 225) {
        const r = decodeIntellivueDataExport(b, {
          profile: offer.profile,
          contextId: 2,
        });
        if (r.kind === "invoke" && r.commandType === 7) {
          if (onPoll) await onPoll(b, push, port);
          else push(result(b));
        }
      }
    },
    async close() {
      if (!closed) {
        closes++;
        closed = true;
        pending?.reject(new IntellivueError("closed"));
        pending = undefined;
        queue.length = 0;
      }
      return { forced: false };
    },
  };
  return port;
}
