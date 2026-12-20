import { viatomFhr666Device } from "health-codec/local/viatom/fhr666";
import {
  fhr666Peer,
  fhr666Frame,
} from "../../../health-codec/tests/fixtures/viatom-fhr666.mjs";
export function createDevices() {
  const p = fhr666Peer(),
    subscribe = p.link.subscribe;
  p.link.subscribe = async (fn) => {
    await subscribe(fn);
    p.emitInfo();
    p.emitAudio(Uint8Array.of(165, 90, 0, 255, 128));
    p.emitRaw(fhr666Frame(99, Uint8Array.of(42)));
    p.emitAudio(Uint8Array.of(9, 8));
  };
  return {
    meter: {
      device: viatomFhr666Device(
        { heartRate: true, audio: true, events: true, profile: true },
        p.options,
      ),
      setup: {},
    },
  };
}
