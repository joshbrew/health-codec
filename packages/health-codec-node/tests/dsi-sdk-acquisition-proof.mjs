process.env.HEALTH_CODEC_PLUX_TEST_PYTHON = process.argv[2];
const { proveDsiSdkHttp } =
  await import("./dsi-sdk-acquisition-http-proof.mjs");
await proveDsiSdkHttp();
console.log(
  JSON.stringify({
    actualCtypesForeignCalls: true,
    fullNativeDoublesAndText: true,
    callbackPacketTimes: true,
    originalSizeTBigints: true,
    commonNativeHandles: true,
    authenticatedWorkerHttp: true,
    explicitCommandAllowlist: true,
    canonicalWireOnly: true,
    vendorSdkLoaded: false,
    physicalHardware: false,
  }),
);
