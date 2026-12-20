import test from "node:test";
import { proveIntellivueFinalHttp } from "./intellivue-final-http-proof.mjs";
test(
  "nondefault release budget and unconfirmed cleanup survive worker supervision",
  proveIntellivueFinalHttp,
);
