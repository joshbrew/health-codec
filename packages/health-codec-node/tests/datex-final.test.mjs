import test from "node:test";
import { proveDatexResources } from "./datex-final-proof.mjs";
for (const failure of ["none", "stop", "startup"])
  test(`Datex cross-subject physical endpoint ownership: ${failure}`, () =>
    proveDatexResources({ failure }));
