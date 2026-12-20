import test from "node:test";
import { verifyPluxControls } from "./plux-controls-proof.mjs";
import { pythonPath } from "./plux-test-runtime.mjs";
test("authorized PLUX worker HTTP controls retain receipts,pinned restart and native batches while destructive commands remain unexposed", () =>
  verifyPluxControls(
    new URL("./plux-controls-server-fixture.mjs", import.meta.url),
    pythonPath,
  ));
