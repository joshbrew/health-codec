import { proveDatexWindow } from "./datex-final-browser-proof.mjs";
import { proveActiveDatex } from "./datex-active-browser-proof.mjs";
const load = (p) => import("health-codec/" + p);
console.log(
  JSON.stringify({
    nativeWindow: await proveDatexWindow(load),
    serial: await proveActiveDatex(load),
  }),
);
