import { viatomBs1Device } from "health-codec/local/viatom/bbsm-bs1";
import {
  bs1Peer,
  bs1Frame,
  bs1Bodies,
} from "../../../health-codec/tests/fixtures/viatom-bs1.mjs";
export function createDevices() {
  const p = bs1Peer(),
    subscribe = p.link.subscribe;
  p.link.subscribe = async (fn) => {
    await subscribe(fn);
    for (const [c, b] of Object.entries(bs1Bodies()))
      p.emitRaw(bs1Frame(+c, b));
    p.emitRaw(bs1Frame(228, Uint8Array.of(9), 9));
  };
  const bad = bs1Peer({ responses: { 2: new Uint8Array(19) } });
  const protectedPeer = bs1Peer();
  protectedPeer.link.write = async (b) => {
    protectedPeer.state.calls.push(b.slice());
    protectedPeer.emitRaw(
      bs1Frame(255, new TextEncoder().encode("SYNTHETIC-ACCESS-RESPONSE")),
    );
  };
  return {
    bs1: {
      device: viatomBs1Device(
        { respiration: true, temperature: true, events: true, profile: true },
        p.options,
      ),
      setup: {},
    },
    short: {
      device: viatomBs1Device({ respiration: true }, bad.options),
      setup: {},
    },
    protected: {
      device: viatomBs1Device({ respiration: true }, protectedPeer.options),
      setup: {},
    },
  };
}
