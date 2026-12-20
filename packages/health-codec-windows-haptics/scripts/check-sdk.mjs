/** Explicit source compilation and portable owner tests. No SDK install,WinRT runtime activation or hardware output. */
import {
  readFile,
  writeFile,
  mkdtemp,
  mkdir,
  copyFile,
} from "node:fs/promises";
import { resolve, join, relative, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
if (process.platform !== "win32") throw Error("Host Windows compiler required");
const root = fileURLToPath(new URL("../../../", import.meta.url)),
  native = resolve(root, "packages/health-codec-windows-haptics"),
  sdk =
    process.env.HEALTH_CODEC_WINDOWS_SDK ??
    "C:/Program Files (x86)/Windows Kits/10",
  version = process.env.HEALTH_CODEC_WINDOWS_SDK_VERSION ?? "10.0.28000.0",
  winmd = join(sdk, "UnionMetadata", version, "Windows.winmd"),
  facade =
    process.env.HEALTH_CODEC_WINDOWS_FACADES ??
    "C:/Program Files (x86)/Reference Assemblies/Microsoft/Framework/.NETFramework/v4.8.1/Facades",
  csc =
    process.env.HEALTH_CODEC_WINDOWS_CSC ??
    "C:/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe",
  output = await mkdtemp(resolve(root, ".temp/windows-haptics-sdk-")),
  run = (file, args) =>
    execFileSync(file, args, {
      encoding: "utf8",
      windowsHide: true,
      timeout: 30000,
      cwd: root,
    });
const files = [
  "Contracts.cs",
  "NativeNumbers.cs",
  "InputSession.cs",
  "WireJson.cs",
  "InputFrameChannel.cs",
].map((f) => join(native, "src", f));
const compiler = run(csc, [
  "/nologo",
  "/target:library",
  "/out:" + join(output, "HealthCodec.WindowsHaptics.dll"),
  "/reference:" + winmd,
  "/reference:" + join(facade, "System.Runtime.dll"),
  "/reference:" +
    join(facade, "System.Runtime.InteropServices.WindowsRuntime.dll"),
  ...files,
  join(native, "src/WinRtInputBackend.cs"),
  join(native, "tests/SdkSignatures.cs"),
]);
const ownerExe = join(output, "owner-checks.exe");
run(csc, [
  "/nologo",
  "/out:" + ownerExe,
  ...files,
  join(native, "tests/OwnerChecks.cs"),
]);
const owner = JSON.parse(run(ownerExe, []));
assert.equal(owner.ownerVectors, 40);
assert.equal(owner.windowsSdkRuntimeExecuted, false);
const header = await readFile(
  join(
    sdk,
    "Include",
    version,
    "cppwinrt/winrt/impl/Windows.Devices.Haptics.0.h",
  ),
  "utf8",
);
const backendSource = await readFile(
  join(native, "src/WinRtInputBackend.cs"),
  "utf8",
);
const waveformNames = [...backendSource.matchAll(/Wave\(d,"(\w+)"/g)].map(
  (m) => m[1],
);
assert.equal(waveformNames.length, 19);
for (const name of waveformNames)
  assert.ok(header.includes("get_" + name + "("), name);
for (const [name, value] of Object.entries({
  None: 0,
  Generic: 1,
  Pen: 2,
  Touchpad: 3,
  Mouse: 4,
}))
  assert.ok(header.includes(name + " = " + value), name);
for (const signature of [
  "TrySendHapticWaveform(",
  "TrySendHapticWaveformWithIntensity(",
  "TrySendHapticWaveformForDuration(",
  "TrySendHapticWaveformForPlayCount(",
  "TryStopFeedback(",
  "SetOverrideHapticsController(",
  "ClearOverrideHapticsController(",
  "GetForCurrentThread(",
  "TryGetForThread(",
  "IsSupported(",
  "IsHapticDevicePresent(",
])
  assert.ok(header.includes(signature), signature);
const proof = {
  sdkCompiled: true,
  windowsSdkRuntimeExecuted: false,
  physicalOutput: false,
  sdkVersion: version,
  winmdSha256: createHash("sha256")
    .update(await readFile(winmd))
    .digest("hex"),
  sdkAbiHeaderSha256: createHash("sha256").update(header).digest("hex"),
  sdkMethods: 11,
  knownWaveformProperties: waveformNames.length,
  owner,
  frameworkFacadeUnificationWarning: compiler.includes("CS1701"),
  runtimeCompatibilityValidated: false,
  optionalBackendInstalled: false,
  sdkDownloaded: false,
  binariesShipped: false,
};
for (const [name, key] of [
  ["WireChecks", "wire"],
  ["FrameChecks", "frame"],
]) {
  const exe = join(output, name + ".exe");
  run(csc, [
    "/nologo",
    "/out:" + exe,
    ...files,
    join(native, "tests/" + name + ".cs"),
  ]);
  proof[key] = JSON.parse(run(exe, []));
  assert.equal(proof[key].windowsSdkRuntimeExecuted, false);
}
if (process.env.HEALTH_CODEC_WEBVIEW2_DIR) {
  const webview = resolve(process.env.HEALTH_CODEC_WEBVIEW2_DIR),
    core = join(webview, "lib/net462/Microsoft.Web.WebView2.Core.dll"),
    forms = join(webview, "lib/net462/Microsoft.Web.WebView2.WinForms.dll");
  const warning = run(csc, [
    "/nologo",
    "/target:exe",
    "/out:" + join(output, "windows-input-demo.exe"),
    "/reference:" + winmd,
    "/reference:" + join(facade, "System.Runtime.dll"),
    "/reference:" +
      join(facade, "System.Runtime.InteropServices.WindowsRuntime.dll"),
    "/reference:System.Windows.Forms.dll",
    "/reference:System.Drawing.dll",
    "/reference:" + core,
    "/reference:" + forms,
    ...files,
    join(native, "src/WinRtInputBackend.cs"),
    join(native, "src/InputWebViewBinding.cs"),
    join(native, "example/Demo.cs"),
  ]);
  proof.webview2 = {
    sdkCompiled: true,
    demoCompiled: true,
    runtimeExecuted: false,
    appLaunched: false,
    physicalOutput: false,
    version: "1.0.4314.35",
    coreDllSha256: createHash("sha256")
      .update(await readFile(core))
      .digest("hex"),
    frameworkFacadeWarning: warning.includes("CS1701"),
    sdkShipped: false,
  };
  if (process.env.HEALTH_CODEC_WINDOWS_DEMO_OUT) {
    const target = resolve(process.env.HEALTH_CODEC_WINDOWS_DEMO_OUT),
      scope = relative(resolve(root, ".temp"), target);
    if (!scope || scope.startsWith("..") || isAbsolute(scope))
      throw Error("Development demo output must be a child of workspace .temp");
    await mkdir(target, { recursive: true });
    for (const [source, name] of [
      [join(output, "windows-input-demo.exe"), "windows-input-demo.exe"],
      [core, "Microsoft.Web.WebView2.Core.dll"],
      [forms, "Microsoft.Web.WebView2.WinForms.dll"],
      [
        join(webview, "build/native/x64/WebView2Loader.dll"),
        "WebView2Loader.dll",
      ],
    ])
      await copyFile(source, join(target, name));
    await writeFile(
      join(target, "windows-input-demo.exe.config"),
      '<?xml version="1.0"?><configuration><startup><supportedRuntime version="v4.0" sku=".NETFramework,Version=v4.8"/></startup></configuration>',
    );
    proof.webview2.developmentRunnablePrepared = true;
    proof.webview2.developmentRuntimeFilesOnly = true;
  }
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
