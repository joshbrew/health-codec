import test from "node:test";
import { readFile } from "node:fs/promises";
import { verifyCobasC311 } from "./cobas-c311-proof.mjs";
test(
  "c311 five native report types through actual stop-and-wait TCP,worker and authenticated HTTP",
  { timeout: 15000 },
  async () => {
    const fixture = JSON.parse(
      await readFile(
        new URL(
          "../../health-codec/tests/fixtures/cobas-c311-reference.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await verifyCobasC311(fixture);
  },
);
