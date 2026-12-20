import test from "node:test";
import { verifyPlux } from "./plux-proof.mjs";
import { pythonPath } from "./plux-test-runtime.mjs";
test("selected PLUX process works through a module worker and authorized HTTP without native backend dependencies", () =>
  verifyPlux(
    new URL("./plux-server-fixture.mjs", import.meta.url),
    pythonPath,
  ));
