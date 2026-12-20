import test from "node:test";
import { verifyPluxReplay } from "./plux-replay-proof.mjs";
import { pythonPath } from "./plux-test-runtime.mjs";
test("stored replay survives canonical header persistence,module-worker HTTP,consumer return and finite EOF", () =>
  verifyPluxReplay(
    new URL("./plux-replay-server-fixture.mjs", import.meta.url),
    pythonPath,
  ));
