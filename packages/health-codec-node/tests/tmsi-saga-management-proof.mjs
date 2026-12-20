process.env.HEALTH_CODEC_PLUX_TEST_PYTHON = process.argv[2];
const { proveSagaManagementHttp } =
  await import("./tmsi-saga-management-http-proof.mjs");
await proveSagaManagementHttp();
console.log(
  JSON.stringify({
    actualCtypesForeignCallTrampolines: true,
    idleControlSession: true,
    nestedNativeStructs: true,
    explicitClockWrite: true,
    signedUnsignedFileIds: true,
    tag3OriginalWords: true,
    hostDeclaredLayout: true,
    boundedFileTransfer: true,
    authenticatedWorkerHttp: true,
    commandAllowlist: true,
    vendorSdkLoaded: false,
    physicalHardware: false,
  }),
);
