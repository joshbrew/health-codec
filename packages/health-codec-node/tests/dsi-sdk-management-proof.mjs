process.env.HEALTH_CODEC_PLUX_TEST_PYTHON = process.argv[2];
const { proveDsiManagementHttp } =
  await import("./dsi-sdk-management-http-proof.mjs");
await proveDsiManagementHttp();
console.log(
  JSON.stringify({
    actualCtypesForeignCalls: true,
    explicitIdleManagement: true,
    fullNativeImpedanceAndMessages: true,
    authenticatedWorkerHttp: true,
    explicitCommandAllowlist: true,
    canonicalWireOnly: true,
    vendorSdkLoaded: false,
    physicalHardware: false,
  }),
);
