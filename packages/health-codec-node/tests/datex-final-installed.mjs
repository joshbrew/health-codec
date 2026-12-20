import { proveDatexResources } from "./datex-final-proof.mjs";
const results = [];
for (const failure of ["none", "stop", "startup"])
  results.push(await proveDatexResources({ failure }));
console.log(
  JSON.stringify({
    resourceCases: results,
    physicalHardware: false,
    optionalBackendsInstalled: 0,
  }),
);
