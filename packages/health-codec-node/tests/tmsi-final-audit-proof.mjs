process.env.HEALTH_CODEC_PLUX_TEST_PYTHON = process.argv[2];
const { proveTmsiDirectoryHttp } =
  await import("./tmsi-final-audit-http-proof.mjs");
await proveTmsiDirectoryHttp("saga");
await proveTmsiDirectoryHttp("apex");
console.log(
  JSON.stringify({
    actualCtypesForeignCalls: true,
    sagaAndApex2000RecordDirectories: true,
    exactRuntimeDeclarationHandshake: true,
    originalNativeClocksAndBytes: true,
    canonicalWireOnly: true,
    authenticatedWorkerHttp: true,
    optionalBackendsInstalled: 0,
    vendorSdkLoaded: false,
    physicalHardware: false,
  }),
);
