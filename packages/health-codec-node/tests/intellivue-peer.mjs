import { createSocket } from "node:dgram";
import {
  decodeIntellivueDataExport,
  encodeIntellivueAssociationControl,
} from "health-codec/clinical/intellivue";
import { accepted, mdsPacket, offer } from "./intellivue-control.mjs";
import { result } from "./intellivue-active-fixture.mjs";
export async function startSyntheticIntellivue({
  onPoll,
  onAssociation,
  onRelease,
} = {}) {
  const socket = createSocket("udp4"),
    records = [],
    peers = [];
  let closed = false,
    active,
    confirmed = false,
    releases = 0,
    polls = 0,
    errors = 0;
  const send = (bytes, peer) =>
    new Promise((resolve, reject) =>
      socket.send(bytes, peer.port, peer.address, (e) =>
        e ? reject(e) : resolve(),
      ),
    );
  socket.on("message", (bytes, peer) => {
    void (async () => {
      if (records.length < 128)
        records.push({
          bytes: new Uint8Array(bytes),
          peer: { address: peer.address, port: peer.port },
        });
      if (bytes[0] === 13) {
        active = { address: peer.address, port: peer.port };
        confirmed = false;
        peers.push(active.port);
        if (onAssociation) await onAssociation(bytes, peer, send);
        else {
          await send(accepted(), peer);
          await send(mdsPacket(), peer);
        }
        return;
      }
      if (
        !active ||
        active.port !== peer.port ||
        active.address !== peer.address
      ) {
        errors++;
        return;
      }
      if (bytes[0] === 9) {
        releases++;
        if (onRelease) await onRelease(bytes, peer, send);
        else
          await send(
            encodeIntellivueAssociationControl("release-response"),
            peer,
          );
        active = undefined;
        return;
      }
      if (bytes[0] === 25) {
        active = undefined;
        return;
      }
      if (bytes[0] !== 225) return;
      const f = decodeIntellivueDataExport(new Uint8Array(bytes), {
        profile: offer.profile,
        contextId: 2,
      });
      if (f.kind === "result" && f.commandType === 1) {
        confirmed =
          f.invokeId === 41 &&
          f.command.kind === "event" &&
          f.command.eventType === 3334;
        return;
      }
      if (f.kind === "invoke" && f.commandType === 7) {
        if (!confirmed) {
          errors++;
          return;
        }
        polls++;
        if (onPoll) await onPoll(new Uint8Array(bytes), peer, send);
        else await send(result(new Uint8Array(bytes)), peer);
      }
    })().catch(() => {
      errors++;
    });
  });
  await new Promise((resolve, reject) => {
    socket.once("error", reject);
    socket.bind(0, "127.0.0.1", resolve);
  });
  return {
    port: socket.address().port,
    records,
    stats: () => ({
      polls,
      releases,
      errors,
      associationSourcePorts: [...peers],
    }),
    send,
    close: async () => {
      if (closed) return;
      closed = true;
      await new Promise((resolve) => socket.close(resolve));
    },
  };
}
