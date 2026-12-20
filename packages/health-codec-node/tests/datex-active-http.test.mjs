import test from "node:test";
import { proveDatexActiveHttp } from "./datex-active-http-proof.mjs";
test("active Datex failed setup preserves its uncertain resource receipt through server supervision", () =>
  proveDatexActiveHttp({ startupFailure: true }));
test("active Datex host-pinned startup and native reads through worker HTTP", () =>
  proveDatexActiveHttp());
test("active Datex unconfirmed stop is preserved through worker and host close", () =>
  proveDatexActiveHttp({ forced: true }));
