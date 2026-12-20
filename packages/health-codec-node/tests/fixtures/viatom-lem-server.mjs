import { viatomLemDevice } from "health-codec/local/viatom/lem";
import {
  lemPeer,
  lemFrame,
} from "../../../health-codec/tests/fixtures/viatom-lem.mjs";
export function createDevices() {
  const p = lemPeer(),
    subscribe = p.link.subscribe;
  p.link.subscribe = async (fn) => {
    await subscribe(fn);
    p.emitInfo(255, 255, 255, 255, 255);
    p.emitRaw(lemFrame(3, Uint8Array.of(255, 42)));
    p.emitRaw(lemFrame(129, new Uint8Array(5)));
    p.emitRaw(lemFrame(1, Uint8Array.of(99)));
  };
  return {
    massager: {
      device: viatomLemDevice({ profile: true, events: true }, p.options),
      setup: {},
    },
  };
}
