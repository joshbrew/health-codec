import {
  mindrayAseriesSerialDevice,
  encodeMindrayAseriesSerial,
} from "health-codec/clinical/mindray-a-series";
export function createDevices(context) {
  const profile = "a-series-dsp-03.03.00",
    a = encodeMindrayAseriesSerial(new TextEncoder().encode("opaque-one\r"), {
      profile,
    }).raw,
    b = encodeMindrayAseriesSerial(new TextEncoder().encode("opaque-two\r"), {
      profile,
    }).raw,
    bytes = Uint8Array.from([...a, ...b]);
  let closed = false,
    read = false,
    rejectRead;
  const port = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    read() {
      if (!read) {
        read = true;
        return Promise.resolve({ bytes, receivedTimeMs: 12345 });
      }
      return new Promise((_, reject) => (rejectRead = reject));
    },
    async close() {
      closed = true;
      rejectRead?.(Error("closed"));
      return { forced: false };
    },
  };
  return {
    feed: {
      device: mindrayAseriesSerialDevice(),
      setup: {
        profile,
        mode: "passive-authorized-serial",
        source: context.source("feed", "serial"),
        openPort: () => port,
      },
    },
  };
}
