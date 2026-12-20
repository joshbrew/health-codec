import {
  viatomBs1FileDevice,
  viatomBs1Device,
} from "health-codec/local/viatom/bbsm-bs1";
import {
  bs1RecordPeer,
  bs1StoredBytes,
  bs1Directory,
} from "../../../health-codec/tests/fixtures/viatom-bs1-records.mjs";
import { bs1Frame } from "../../../health-codec/tests/fixtures/viatom-bs1.mjs";
export function createDevices() {
  const p = bs1RecordPeer(),
    subscribe = p.link.subscribe;
  p.link.subscribe = async (fn) => {
    await subscribe(fn);
    p.emitRaw(bs1Frame(241, bs1Directory([Uint8Array.of(255, 128, 65)])));
  };
  const stored = bs1RecordPeer(),
    bad = bs1RecordPeer({
      overrides: { 244: { packageType: 9, payload: Uint8Array.of(199) } },
    });
  return {
    directory: {
      device: viatomBs1Device({ events: true, profile: true }, p.options),
      setup: {},
    },
    stored: {
      device: viatomBs1FileDevice(
        { events: true, profile: true },
        { native: { ...stored.options, fileName: "A" } },
      ),
      setup: {},
    },
    saved: {
      device: viatomBs1FileDevice(
        { events: true, profile: true },
        {
          fileName: "saved.dat",
          bytes: bs1StoredBytes(),
          source: stored.options.source,
        },
      ),
      setup: {},
    },
    bad: {
      device: viatomBs1FileDevice(
        { events: true },
        { native: { ...bad.options, fileName: "A" } },
      ),
      setup: {},
    },
  };
}
