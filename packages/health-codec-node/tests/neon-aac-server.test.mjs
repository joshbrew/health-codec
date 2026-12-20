import test from "node:test";
import { readFile } from "node:fs/promises";
import { verifyNeonAac } from "./neon-aac-proof.mjs";
test(
  "AAC aggregation/fragments and native clocks through actual RTSP/UDP/RTCP,worker and authenticated HTTP",
  { timeout: 15000 },
  async () => {
    const media = JSON.parse(
      await readFile(
        new URL(
          "../../health-codec/tests/fixtures/neon/aac-media.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await verifyNeonAac(media);
  },
);
