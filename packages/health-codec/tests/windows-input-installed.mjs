import { proveWindowsInput } from "./windows-input-proof.mjs";
console.log(
  JSON.stringify({
    ...(await proveWindowsInput(
      () => import("health-codec/local/windows-input-haptics"),
      () => import("health-codec/api"),
      () => import("./windows-input-fixture.mjs"),
    )),
    strictInstalledDeclarations: true,
  }),
);
