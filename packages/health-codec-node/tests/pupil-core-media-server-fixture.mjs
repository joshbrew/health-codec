import {
  pupilCoreDevice,
  encodePupilCoreMessage,
} from "health-codec/local/pupil-core";
/** Original synthetic multipart transport; no native ZeroMQ backend or network camera. */
function makeEye(format) {
  return {
    device: pupilCoreDevice(
      { video: "frame" },
      {
        source: {
          targetUserId: "fixture-owner",
          connectionId: "synthetic-core-" + format,
          deviceId: "configured-core-" + format,
          transport: "injected-multipart",
        },
        openTransport: () => {
          let closed = false;
          return {
            get closed() {
              return closed;
            },
            async request(frames) {
              return [
                new TextEncoder().encode(
                  new TextDecoder().decode(frames[0]) === "v"
                    ? "synthetic-version"
                    : "1234",
                ),
              ];
            },
            async subscribe() {
              let ended = false;
              return {
                get closed() {
                  return ended;
                },
                async read() {
                  if (ended) throw Error("closed");
                  const topic = "frame.world";
                  return encodePupilCoreMessage(
                    topic,
                    {
                      topic,
                      width: 2,
                      height: 1,
                      index: 7,
                      timestamp: 123.125,
                      format,
                    },
                    [
                      format === "yuv"
                        ? Uint8Array.of(
                            16,
                            235,
                            229,
                            229,
                            128,
                            229,
                            229,
                            229,
                            128,
                            229,
                            229,
                            229,
                          )
                        : Uint8Array.of(0, 1, 2, 3, 4, 5),
                    ],
                  );
                },
                close() {
                  ended = true;
                },
              };
            },
            close() {
              closed = true;
            },
          };
        },
      },
    ),
    setup: {},
  };
}
export function createDevices() {
  return { eye: makeEye("bgr"), yuvEye: makeEye("yuv") };
}
