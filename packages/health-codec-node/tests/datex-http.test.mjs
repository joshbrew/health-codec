import test from "node:test";
import { proveDatexHttp } from "./datex-http-proof.mjs";
test(
  "Datex common getters preserve native classes,source,clocks,typed bytes and references through worker HTTP",
  proveDatexHttp,
);
