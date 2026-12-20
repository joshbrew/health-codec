import { proveDatexActiveHttp } from "./datex-active-http-proof.mjs";
const clean = await proveDatexActiveHttp(),
  forced = await proveDatexActiveHttp({ forced: true });
const startupFailure = await proveDatexActiveHttp({ startupFailure: true });
console.log(JSON.stringify({ clean, forced, startupFailure }));
