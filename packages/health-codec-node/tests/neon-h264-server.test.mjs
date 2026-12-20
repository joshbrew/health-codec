import test from "node:test";
import { readFile } from "node:fs/promises";
import { verifyNeonH264 } from "./neon-h264-proof.mjs";
test(
  "H264 FU-A and exact clocks/packets through actual RTSP/UDP/RTCP,worker and authenticated HTTP",
  { timeout: 15000 },
  async () => {
    const fixture = JSON.parse(
      await readFile(
        new URL(
          "../../health-codec/tests/fixtures/neon/h264-reference.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const pictures = JSON.parse(
      await readFile(
        new URL(
          "../../health-codec/tests/fixtures/neon/h264-pictures.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await verifyNeonH264(fixture, pictures);
  },
);
