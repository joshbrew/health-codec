import { viatomAirBpDevice } from "health-codec/local/viatom/airbp";
import {
  airBpPeer,
  airBpPressure,
  airBpResult,
} from "../../../health-codec/tests/fixtures/viatom-airbp.mjs";
export function createDevices() {
  let emitted = false;
  const p = airBpPeer({
    respond: ({ command }) => {
      if (command === 225 && !emitted) {
        emitted = true;
        p.emit(4, airBpPressure());
        p.emit(7, airBpResult());
        p.emit(7, airBpResult({ pulse: 87 }));
        p.emit(6, Uint8Array.of(16));
      }
    },
  });
  return {
    cuff: {
      device: viatomAirBpDevice(
        {
          pressure: true,
          bloodPressure: true,
          heartRate: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
      setup: {},
    },
  };
}
