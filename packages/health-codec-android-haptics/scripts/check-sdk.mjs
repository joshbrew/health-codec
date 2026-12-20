/** Local SDK compilation/DEX proof only. Never installs tools or runs the Android runtime. */
import { readFile, writeFile, mkdir, readdir, mkdtemp } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve, dirname, join } from "node:path";
import { homedir } from "node:os";
import assert from "node:assert/strict";
const root = fileURLToPath(new URL("../../../", import.meta.url)),
  native = resolve(root, "packages/health-codec-android-haptics");
const sdkRoot =
  process.env.ANDROID_HOME ??
  process.env.ANDROID_SDK_ROOT ??
  join(homedir(), "AppData", "Local", "Android", "Sdk");
const jar =
    process.env.HEALTH_CODEC_ANDROID_JAR ??
    join(sdkRoot, "platforms", "android-37.2", "android.jar"),
  jdk =
    process.env.HEALTH_CODEC_JAVA_HOME ??
    join(
      process.env.ProgramFiles ?? "C:/Program Files",
      "Android",
      "Android Studio",
      "jbr",
    ),
  d8 =
    process.env.HEALTH_CODEC_D8_JAR ??
    join(sdkRoot, "build-tools", "36.0.0", "lib", "d8.jar");
const binary = (name) =>
    join(jdk, "bin", name + (process.platform === "win32" ? ".exe" : "")),
  run = (name, args) =>
    execFileSync(binary(name), args, {
      cwd: root,
      encoding: "utf8",
      windowsHide: true,
      timeout: 30000,
      maxBuffer: 1024 * 1024,
    });
const catalog = await readFile(
    resolve(
      root,
      "packages/health-codec/src/integrations/android-haptics/view-catalog.ts",
    ),
    "utf8",
  ),
  rows = [
    ...catalog.matchAll(
      /\{\s*name:\s*"(\w+)",\s*id:\s*(-?\d+),\s*minSdk:\s*(\d+),?\s*\}/g,
    ),
  ].map((m) => ({ name: m[1], id: Number(m[2]), minSdk: Number(m[3]) }));
assert.equal(rows.length, 21);
const signatures = run("javap", [
    "-constants",
    "-classpath",
    jar,
    "android.view.HapticFeedbackConstants",
  ]),
  constants = [
    ...signatures.matchAll(/public static final int (\w+) = (-?\d+);/g),
  ];
assert.equal(constants.length, 23);
const values = new Map(constants.map((m) => [m[1], Number(m[2])]));
for (const r of rows) assert.equal(values.get(r.name), r.id, r.name);
assert.equal(values.get("FLAG_IGNORE_VIEW_SETTING"), 1);
assert.equal(values.get("FLAG_IGNORE_GLOBAL_SETTING"), 2);
const generated = await readFile(
  resolve(
    native,
    "src/main/java/org/healthcodec/haptics/ViewFeedbackCatalog.java",
  ),
  "utf8",
);
for (const r of rows)
  assert.ok(
    generated.includes(
      `new Entry("${r.name}",HapticFeedbackConstants.${r.name},${r.minSdk})`,
    ),
    r.name,
  );
// Verify the selected actuator DTO constants against the public SDK, not a fixture.
const actuatorConstants = {
  "android.os.Vibrator": {
    VIBRATION_EFFECT_SUPPORT_UNKNOWN: 0,
    VIBRATION_EFFECT_SUPPORT_YES: 1,
    VIBRATION_EFFECT_SUPPORT_NO: 2,
  },
  "android.os.VibrationEffect": {
    DEFAULT_AMPLITUDE: -1,
    EFFECT_CLICK: 0,
    EFFECT_DOUBLE_CLICK: 1,
    EFFECT_TICK: 2,
    EFFECT_HEAVY_CLICK: 5,
  },
  "android.os.VibrationEffect$Composition": {
    PRIMITIVE_CLICK: 1,
    PRIMITIVE_THUD: 2,
    PRIMITIVE_SPIN: 3,
    PRIMITIVE_QUICK_RISE: 4,
    PRIMITIVE_SLOW_RISE: 5,
    PRIMITIVE_QUICK_FALL: 6,
    PRIMITIVE_TICK: 7,
    PRIMITIVE_LOW_TICK: 8,
    DELAY_TYPE_PAUSE: 0,
    DELAY_TYPE_RELATIVE_START_OFFSET: 1,
  },
  "android.os.VibrationAttributes": {
    FLAG_BYPASS_INTERRUPTION_POLICY: 1,
    USAGE_TOUCH: 18,
  },
};
let actuatorConstantCount = 0;
for (const [name, expected] of Object.entries(actuatorConstants)) {
  const signatures = run("javap", ["-constants", "-classpath", jar, name]);
  const values = new Map(
    [...signatures.matchAll(/public static final int (\w+) = (-?\d+);/g)].map(
      (m) => [m[1], Number(m[2])],
    ),
  );
  for (const [key, value] of Object.entries(expected)) {
    assert.equal(values.get(key), value, name + "." + key);
    actuatorConstantCount++;
  }
}
const apiVersions = await readFile(
  join(dirname(jar), "data", "api-versions.xml"),
  "utf8",
);
for (const [name, expected] of Object.entries({
  PRIMITIVE_CLICK: 30,
  PRIMITIVE_THUD: 31,
  PRIMITIVE_SPIN: 31,
  PRIMITIVE_QUICK_RISE: 30,
  PRIMITIVE_SLOW_RISE: 30,
  PRIMITIVE_QUICK_FALL: 30,
  PRIMITIVE_TICK: 30,
  PRIMITIVE_LOW_TICK: 31,
  DELAY_TYPE_PAUSE: 36,
  DELAY_TYPE_RELATIVE_START_OFFSET: 36,
})) {
  const composition = apiVersions.match(
    /<class name="android\/os\/VibrationEffect\$Composition"[^>]*>([\s\S]*?)<\/class>/,
  )[1];
  const field = composition.match(
    new RegExp('<field name="' + name + '"([^>]*)/>'),
  );
  assert.ok(field, name);
  assert.equal(
    Number(field[1].match(/since="(\d+)"/)?.[1] ?? 30),
    expected,
    name + " SDK",
  );
}
const out = await mkdtemp(resolve(root, ".temp/android-haptics-sdk-")),
  classes = join(out, "classes"),
  dex = join(out, "dex");
const managerSignatures = run("javap", [
  "-classpath",
  jar,
  "android.os.VibratorManager",
  "android.os.CombinedVibration",
  "android.os.CombinedVibration$ParallelCombination",
]);
for (const signature of [
  "getVibratorIds()",
  "getDefaultVibrator()",
  "getVibrator(int)",
  "vibrate(android.os.CombinedVibration, android.os.VibrationAttributes)",
  "createParallel(android.os.VibrationEffect)",
  "startParallel()",
  "addVibrator(int, android.os.VibrationEffect)",
  "combine()",
])
  assert.ok(managerSignatures.includes(signature), signature);
for (const className of ["VibratorManager", "CombinedVibration"]) {
  const section = apiVersions.match(
    new RegExp(
      '<class name="android/os/' +
        className +
        '" since="31"[^>]*>([\\s\\S]*?)</class>',
    ),
  );
  assert.ok(section, className + " SDK31");
  if (className === "VibratorManager")
    assert.match(
      section[1],
      /<method name="vibrate\(Landroid\/os\/CombinedVibration;Landroid\/os\/VibrationAttributes;\)V"\/>/,
    );
}
await mkdir(classes, { recursive: true });
await mkdir(dex, { recursive: true });
const src = resolve(native, "src/main/java/org/healthcodec/haptics");
run("javac", [
  "--release",
  "8",
  "-Xlint:-options",
  "-classpath",
  jar,
  "-d",
  classes,
  ...[
    "ViewFeedbackCatalog.java",
    "AndroidViewFeedbackSession.java",
    "HapticsPortJson.java",
    "AndroidViewFeedbackWebView.java",
    "VibratorEffectSpec.java",
    "AndroidVibratorSession.java",
    "ActuatorLease.java",
    "AndroidActuatorSession.java",
    "VibratorCapabilities.java",
    "AndroidVibratorManagerSession.java",
    "HapticsNativeNumbers.java",
    "VibratorEnvelopeSpec.java",
    "VibratorFrequencyQueries.java",
    "HapticsWireHeader.java",
    "HapticsWebViewChannel.java",
    "AndroidActuatorWebView.java",
  ].map((p) => join(src, p)),
  resolve(
    native,
    "example/app/src/main/java/org/healthcodec/haptics/demo/HapticsDemoActivity.java",
  ),
  resolve(
    native,
    "example/app/src/main/java/org/healthcodec/haptics/demo/ActuatorDemoActivity.java",
  ),
]);
async function listClasses(folder) {
  const files = [];
  for (const e of await readdir(folder, { withFileTypes: true })) {
    const p = join(folder, e.name);
    if (e.isDirectory()) files.push(...(await listClasses(p)));
    else if (e.name.endsWith(".class")) files.push(p);
  }
  return files.sort();
}
const classFiles = await listClasses(join(classes, "org/healthcodec/haptics"));
run("java", [
  "-cp",
  d8,
  "com.android.tools.r8.D8",
  "--min-api",
  "26",
  "--lib",
  jar,
  "--output",
  dex,
  ...classFiles,
]);
const dexBytes = await readFile(join(dex, "classes.dex"));
assert.ok(dexBytes.subarray(0, 4).equals(Buffer.from("dex\n")));
const properties = await readFile(
    join(dirname(jar), "source.properties"),
    "utf8",
  ),
  property = (k) =>
    properties
      .split(/\r?\n/)
      .find((s) => s.startsWith(k + "="))
      ?.slice(k.length + 1);
const proof = {
  sdkCompiled: true,
  dexCompiled: true,
  androidRuntimeExecuted: false,
  physicalAndroid: false,
  gradleLibraryBuild: false,
  sdkApi: property("AndroidVersion.ApiLevel"),
  platformVersion: property("Platform.Version"),
  previewSdkInt: property("AndroidVersion.PreviewSdkInt"),
  minSdk: 26,
  javaTarget: 8,
  classes: classFiles.length,
  publicCueConstants: rows.length,
  nativeFlagConstants: 2,
  allSdkConstantValuesMatch: true,
  directVibrator: {
    sourceCompiled: true,
    sdkConstants: actuatorConstantCount,
    sdkConstantValuesMatch: true,
    primitiveAndDelayMinimumSdksMatch: true,
    runtimeExecuted: false,
  },
  androidJarSha256: createHash("sha256")
    .update(await readFile(jar))
    .digest("hex"),
  dexBytes: dexBytes.length,
  dexSha256: createHash("sha256").update(dexBytes).digest("hex"),
  optionalBackendInstalled: false,
};
const jvmTests = join(out, "jvm-tests");
await mkdir(jvmTests, { recursive: true });
run("javac", [
  "--release",
  "8",
  "-Xlint:-options",
  "-classpath",
  classes + (process.platform === "win32" ? ";" : ":") + jar,
  "-d",
  jvmTests,
  resolve(native, "tests/org/healthcodec/haptics/PortJsonChecks.java"),
  resolve(native, "tests/org/healthcodec/haptics/ActuatorLeaseChecks.java"),
  resolve(native, "tests/org/healthcodec/haptics/NativeNumberChecks.java"),
  resolve(native, "tests/org/healthcodec/haptics/WireChecks.java"),
]);
const vectors = JSON.parse(
  run("java", [
    "-cp",
    [classes, jvmTests, jar].join(process.platform === "win32" ? ";" : ":"),
    "org.healthcodec.haptics.PortJsonChecks",
  ]),
);
assert.equal(vectors.androidRuntimeExecuted, false);
Object.assign(proof, {
  jvmJsonVectors: vectors.jvmJsonVectors,
  jvmOriginVectors: vectors.jvmOriginVectors,
});
const leases = JSON.parse(
  run("java", [
    "-cp",
    [classes, jvmTests, jar].join(process.platform === "win32" ? ";" : ":"),
    "org.healthcodec.haptics.ActuatorLeaseChecks",
  ]),
);
assert.equal(leases.androidRuntimeExecuted, false);
assert.equal(leases.jvmActuatorLeaseVectors, 10);
proof.jvmActuatorLeaseVectors = leases.jvmActuatorLeaseVectors;
const numbers = JSON.parse(
  run("java", [
    "-cp",
    [classes, jvmTests, jar].join(process.platform === "win32" ? ";" : ":"),
    "org.healthcodec.haptics.NativeNumberChecks",
  ]),
);
assert.equal(numbers.jvmNativeNumberVectors, 12);
assert.equal(numbers.androidRuntimeExecuted, false);
proof.jvmNativeNumberVectors = numbers.jvmNativeNumberVectors;
const wire = JSON.parse(
  run("java", [
    "-cp",
    [classes, jvmTests, jar].join(process.platform === "win32" ? ";" : ":"),
    "org.healthcodec.haptics.WireChecks",
  ]),
);
assert.equal(wire.androidRuntimeExecuted, false);
proof.jvmWireVectors = wire.jvmWireVectors;
// Test-only ABI substitutes are isolated from real SDK compilation and DEX.
const shims = join(out, "jvm-shims"),
  separator = process.platform === "win32" ? ";" : ":";
await mkdir(shims, { recursive: true });
run("javac", [
  "--release",
  "8",
  "-Xlint:-options",
  "-classpath",
  [classes, jar].join(separator),
  "-d",
  shims,
  ...[
    "android/content/Context.java",
    "android/os/Build.java",
    "android/os/SystemClock.java",
    "org/json/JSONObject.java",
  ].map((p) => resolve(native, "tests/jvm-shims", p)),
  resolve(native, "tests/org/healthcodec/haptics/ActuatorWorkerChecks.java"),
]);
const worker = JSON.parse(
  run("java", [
    "-cp",
    [shims, classes, jar].join(separator),
    "org.healthcodec.haptics.ActuatorWorkerChecks",
  ]),
);
assert.equal(worker.androidRuntimeExecuted, false);
assert.equal(worker.jvmActuatorWorkerVectors, 8);
assert.equal(worker.testOnlyAndroidAbiShims, true);
proof.jvmActuatorWorkerVectors = worker.jvmActuatorWorkerVectors;
proof.workerTestsUseIsolatedAbiShims = true;
const modernSignatures = run("javap", [
  "-constants",
  "-classpath",
  jar,
  "android.os.VibrationEffect$BasicEnvelopeBuilder",
  "android.os.VibrationEffect$WaveformEnvelopeBuilder",
  "android.os.VibrationEffect$Builder",
  "android.os.VibrationEffect$Preset",
  "android.os.VibrationEffect$Envelope",
  "android.os.VibrationEffect",
  "android.os.Vibrator",
  "android.os.vibrator.VibratorEnvelopeEffectInfo",
  "android.os.vibrator.VibratorFrequencyProfile",
  "android.os.Build$VERSION_CODES_FULL",
]);
const modernMethods = [
  "BasicEnvelopeBuilder()",
  "setInitialSharpness(float)",
  "WaveformEnvelopeBuilder()",
  "setInitialFrequencyHz(float)",
  "addControlPoint(float, float, long)",
  "VibrationEffect$Builder()",
  "VibrationEffect$Builder(android.os.VibrationEffect)",
  "addEnvelope(long, android.os.VibrationEffect$Envelope)",
  "addEvents(long, java.util.List<android.os.VibrationEffect$Event>)",
  "addPreset(long, android.os.VibrationEffect$Preset)",
  "setRepeatingEffect(long, android.os.VibrationEffect, long)",
  "getEvents()",
  "create(int)",
  "create(int, float)",
  "create(android.os.VibrationEffect$BasicEnvelopeBuilder)",
  "create(android.os.VibrationEffect$WaveformEnvelopeBuilder)",
  "getPresetDuration(int)",
  "isPresetSupported(int)",
  "getFrequencyProfile()",
  "areEnvelopeEffectsSupported()",
  "getEnvelopeEffectInfo()",
  "getMaxSize()",
  "getMinControlPointDurationMillis()",
  "getMaxControlPointDurationMillis()",
  "getMaxDurationMillis()",
  "getFrequenciesOutputAcceleration()",
  "getFrequencyRange(float)",
  "getOutputAccelerationGs(float)",
  "getMinFrequencyHz()",
  "getMaxFrequencyHz()",
  "getMaxOutputAccelerationGs()",
];
for (const method of modernMethods)
  assert.ok(modernSignatures.includes(method), method);
for (const [name, value] of Object.entries({
  PRESET_CLICK: 1,
  PRESET_TICK: 7,
  PRESET_LOW_TICK: 8,
  CINNAMON_BUN_2: 3700002,
}))
  assert.ok(
    modernSignatures.includes("int " + name + " = " + value + ";"),
    name,
  );
for (const [name, since] of Object.entries({
  VibrationEffect$BasicEnvelopeBuilder: "36",
  VibrationEffect$WaveformEnvelopeBuilder: "36",
  VibrationEffect$Builder: "37.2",
  VibrationEffect$Preset: "37.2",
  VibrationEffect$Envelope: "37.2",
  VibrationEffect$Event: "37.2",
}))
  assert.ok(
    apiVersions.includes(
      '<class name="android/os/' + name + '" since="' + since + '"',
    ),
    name + " SDK minimum",
  );
proof.envelopesTimeline = {
  sourceCompiled: true,
  envelopeMinimumSdk: 36,
  timelineMinimumSdkFull: 3700002,
  publicSignatures: modernMethods.length,
  presetAndMinorConstants: 4,
  minorApiMetadataChecked: true,
  runtimeExecuted: false,
};
proof.vibratorManager = {
  sourceCompiled: true,
  minimumSdk: 31,
  publicSignatures: 8,
  managerAttributesOverloadSdk31: true,
  sharedDirectManagerLease: true,
  runtimeExecuted: false,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
