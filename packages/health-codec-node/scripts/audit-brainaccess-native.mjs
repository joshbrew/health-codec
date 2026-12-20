// Explicit repository audit. No native core initialization or automatic downloads.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { basename, isAbsolute } from "node:path";
import { createHash } from "node:crypto";
import { inspectBrainAccessRuntime } from "../src/brainaccess-sdk.mjs";
const core = new URL("../../health-codec/", import.meta.url);
const source = JSON.parse(
  await readFile(new URL("brainaccess-sdk-source-audit.json", core), "utf8"),
);
const headers=JSON.parse(await readFile(new URL("brainaccess-c-header-audit.json",core),"utf8"));
const benchmark=JSON.parse(await readFile(new URL("brainaccess-native-benchmark.json",core),"utf8"));
assert.equal(headers.headerFiles.length,20);
assert.equal(headers.signatures.ba_eeg_manager_set_channel_bias.arguments.split(",").length,2);
assert.equal(benchmark.resources.fixedLifetimeCallbackObjects,5);
assert.equal(benchmark.resources.cleanShutdown,true);
const installed = JSON.parse(
  await readFile(
    new URL(
      "../../../.temp/brainaccess-native-audit/offline-install.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
assert.equal(installed.offlineTarballInstall, "passed");
assert.equal(installed.proof.acquisitionWorkerHttp, true);
assert.equal(installed.proof.grantScopedControls,true);
assert.equal(installed.proof.fixedPlanResume,true);
assert.equal(installed.proof.controlAllowlistHttp,true);
const pythonExecutable = process.env.HEALTH_CODEC_BRAINACCESS_NATIVE_PYTHON,
  libraryPath = process.env.HEALTH_CODEC_BRAINACCESS_LIBRARY;
assert.ok(
  pythonExecutable &&
    libraryPath &&
    isAbsolute(pythonExecutable) &&
    isAbsolute(libraryPath),
  "Provide explicit existing Python/native library paths for version/export inspection only.",
);
const native = await inspectBrainAccessRuntime({
  pythonExecutable,
  libraryPath,
});
assert.equal(native.symbols.length, 38);
const hash = createHash("sha256")
  .update(await readFile(libraryPath))
  .digest("hex");
const report = {
  schemaVersion: 1,
  integration: "brainaccess",
  reviewedAt: "2026-10-31",
  selectedDirectStep: "3/3",
  status: "implemented",
  publicEntry: "health-codec-node/brainaccess/sdk",
  dataEntry: "health-codec/local/brainaccess/sdk",
  api: [
    "inspectBrainAccessRuntime",
    "inspectBrainAccessDevice",
    "discoverBrainAccessSdk",
    "createBrainAccessSdk",
    "brainAccessSdkDevice",
  ],
  nativeMethods: [
    "read",
    "metadata",
    "runtime",
    "getCapturePlan",
    "getChargingSettings",
    "getStatus",
    "getBattery",
    "getAnnotations",
    "getCoreConfig",
    "readLog",
    "stats",
    "close",
  ],
  grantedNativeMethods:{annotate:["annotate"],clearAnnotations:["clearAnnotations"],charging:["setChargingSettings"],stream:["pause","resume"]},
  headerAudit:headers,
  syntheticResourceAudit:benchmark,
  installedPackageProof: installed,
  actualNativeLibraryInspection: {
    file: basename(libraryPath),
    sha256: hash,
    runtime: native,
    baCoreInitCalled: false,
    managerCreated: false,
    physicalHardware: false,
    scope:
      "Version/export lookup only;other SDK structure calls/device/driver/platform acceptance remain unverified",
  },
  source: {
    archive: source.source,
    sourceFileCount: source.sourceFiles.length,
    sourceFiles: source.sourceFiles,
    cReference:
      "https://www.brainaccess.ai/documentation/c-api/3.6.1/module.html",
    pythonReference:
      "https://www.brainaccess.ai/documentation/python-api/3.6.1/_modules/brainaccess/core/eeg_manager.html",
  },
  contracts: {
    profile: "brainaccess-c-3.6.1",
    sizeTBits: 64,
    byteOrder: "little",
    platforms: ["win32", "linux"],
    nativeManagerOwner:
      "one process main thread;callbacks copy only after first dtype-table read",
    startReadiness:
      "connect+config+start callbacks,state checks and first copied data",
    settingPlan:
      "immutable explicit enabled/disabled channels,gain multipliers,bias,impedance and requested rate;optional core/log patch readback before manager creation;plan provenance not per-channel verification",
    samplingFrequencyGetter:"C uint8 enum0..6 mapped to16000..250Hz,as the published Python method does;exact requested-rate check,no fallback",
    controls:"literal grants expose exact methods;dynamic lists optional hints;backend independently validates grants;remote mapping/allowlist separate",
    resume:"stop callback/state and counted FIFO discard;reapply complete specified plan;config/start/first-data barriers and unchanged full row/type/rate check before release",
    futureCallbacks:"two permanent callbacks + unique integer tokens;ignore stale/duplicate completions;five callbacks retained per manager,not per operation",
    rowMap:
      "complete observed indices against known IDs plus caller-declared extras;unresolved rows fail",
    nativeCallbackTypeQueries:
      "once on first data,following pinned Python callback contract;later callbacks make no manager calls",
    nativeQueue:
      "O(1),count/retained-byte bounds,no overwrite;admitted counts are not native packet/loss counts",
    requests:
      "one native request at a time,16 bounded pending operations;one raw reader;status reads coexist without stealing data",
    standaloneRecordingStopped: false,
    automaticPolling: false,
    automaticRetryOrReconnect: false,
    data: "all SDK dtypes and exact counters/source clocks/raw rows;no waveform/IMU conversion or inferred UTC/sample-loss/impedance",
  },
  bounds: {
    defaultQueuedChunks: 256,
    maxQueuedChunks: 8192,
    defaultQueuedBytes: 8388608,
    maxQueuedBytes: 67108864,
    defaultChunkBytes: 1048576,
    maxChunkBytes: 4194304,
    defaultSamples: 4096,
    maxSamples: 65536,
    defaultValues: 262144,
    maxValues: 1048576,
    maxRows: 256,
    maxPipeFrameBytes: 8388608,
    transitionTimeoutMs: 5000,
    parentTimeoutMs: 30000,
    closeTimeoutMs: 15000,
    idleLeaseMs: 30000,
    maxPendingOperations: 16,
    discoveryDefaultDevices: 64,
    discoveryMaxDevices: 256,
    annotationMaxNativeRecords: 4096,
    annotationPageRecords: 256,
    annotationMaxBytesPerRecord: 1024,
    logPageDefaultBytes: 65536,
    logPageMaxBytes: 1048576,
    totalNativeDriverOrProcessHeapBound: false,
  },
  cleanup: {
    normal:
      "stop callback/state check,unregister callbacks,disconnect,5sWindows/1sLinux settle,free once,core-close call and actual process exit",
    uncertain:
      "keep callback/manager references quarantined,never free an unresolved native transition;owned process exits/is terminated after parent grace",
    coreCloseStatus: "exact uint8 C status,0 required for clean;null if no call",
    deviceRecordingStopped: false,
  },
  reconciledContracts:headers.reconciledContracts,
  ambiguities: ["Callback dtype-table export is pinned from Python3.6.1 source and actual DLL but absent from shipped C headers;actual ABI/model/driver/platform acceptance remains priority1"],
  models:headers.constants["device_model.h"],
  excludedOperations:headers.excludedOperations,
  validation: {
    nativeNodeTests: 27,
    nativeWorkerHttp: 1,
    existingSdkSourceHttp: 1,
    sharedProcessRegressions: 3,
    canonicalPythonWireRegressions: 2,
    pythonLifetimeChecks: 16,
    coreSdkSourceChecks: 20,
    coreLslRegressions: 15,
    offlineTwoPackageInstall: 1,
    actualVersionExportInspection: 1,
    headerFactsAndIndependentLayouts:1,
    syntheticResourceProof:1,
    totalFocusedChecks: 89,
    strictNodeAndCoreConsumerHints: "passed",
    runtimeDependenciesCore: 0,
    vendorPythonImported: false,
    numpyOrAnalysisPackageRequired: false,
    optionalBackendsBundled: false,
    vendorSourceBodiesBundled: false,
    physicalHardware: false,
    fullSuiteRerun: false,
  },
  remaining: [
    "Verified direct BLE byte protocol/golden vectors;no independent BLE decoder claimed",
    "Physical/current firmware/driver/platform/radio timing and sustained acceptance priority1,last",
    "Other publisher/recording formats and computed impedance contracts remain separate",
    ...headers.excludedOperations,
  ],
};
await writeFile(
  new URL("brainaccess-native-validation.json", core),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify({
    actualVersionExportInspection: "passed",
    symbols: native.symbols.length,
    coreInitialized: false,
    offlineTwoPackageInstall: "passed",
    report: "brainaccess-native-validation.json",
    physicalHardware: false,
  }),
);
