import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../", import.meta.url),
  read = (p) => readFile(new URL(p, root), "utf8"),
  pkg = JSON.parse(await read("package.json")),
  source = JSON.parse(await read("source.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
const manifest = await read("Package.swift");
assert.ok(!manifest.includes(".package("));
assert.ok(manifest.includes(".iOS(.v16)") && manifest.includes(".macOS(.v13)"));
for (const [p, h] of Object.entries(source.ownedSourceHashes))
  assert.equal(
    createHash("sha256")
      .update(await readFile(new URL(p, root)))
      .digest("hex"),
    h,
    p,
  );
const native = await read(
    "Sources/HealthCodecAppleHaptics/CoreHapticsSession.swift",
  ),
  web = await read("Sources/HealthCodecAppleHaptics/WebKitCoreHaptics.swift");
for (const method of source.commands)
  assert.ok(native.includes('"' + method + '"'), method);
for (const token of [
  "makeAdvancedPlayer",
  "completionHandler",
  "resetHandler",
  "stoppedHandler",
  "pending >= 16",
  "withNativePlayer",
  "audioFiles",
  "e.stop",
])
  assert.ok(native.includes(token), token);
for (const token of [
  "isMainFrame",
  "allowedOrigins.contains",
  "callAsyncJavaScript",
  "removeScriptMessageHandler",
  "didStartProvisionalNavigation",
  "values.count < 32",
  "expected == epoch",
])
  assert.ok(web.includes(token), token);
assert.equal(source.nativeCompiled, false);
assert.equal(source.physicalApple, false);
const mac = await read(
    "Sources/HealthCodecAppKitFeedback/AppKitFeedbackSession.swift",
  ),
  macWeb = await read(
    "Sources/HealthCodecAppKitFeedback/WebKitAppKitFeedback.swift",
  );
assert.ok(manifest.includes('.target(name: "HealthCodecAppKitFeedback")'));
assert.equal(source.appKitFeedback.nativeCompiled, false);
assert.deepEqual(source.appKitFeedback.dependencies, []);
for (const t of [
  "authorizeFeedback",
  "withPerformer",
  "withAlignmentFilter",
  "NSAlignmentFeedbackFilter()",
  "defaultPerformer.perform(pattern, performanceTime: time)",
  'outputStop": "unsupported"',
])
  assert.ok(mac.includes(t), t);
for (const t of [
  "isMainFrame",
  "allowedOrigins.contains",
  "setActive",
  "didStartProvisionalNavigation",
])
  assert.ok(macWeb.includes(t), t);
const watch = await read(
    "Sources/HealthCodecWatchKitFeedback/WatchKitFeedbackSession.swift",
  ),
  relay = await read(
    "Sources/HealthCodecWatchKitFeedbackRelay/WatchKitFeedbackRelay.swift",
  ),
  phone = await read(
    "Sources/HealthCodecWatchKitFeedbackRelay/WebKitWatchKitFeedback.swift",
  );
assert.ok(manifest.includes(".watchOS(.v9)"));
assert.ok(manifest.includes('.target(name: "HealthCodecWatchKitFeedback")'));
assert.ok(
  manifest.includes('.target(name: "HealthCodecWatchKitFeedbackRelay")'),
);
assert.equal(source.watchKitFeedback.nativeCompiled, false);
assert.deepEqual(source.watchKitFeedback.dependencies, []);
for (const t of [
  "WKApplication.shared()",
  "WKInterfaceDevice.current().play(cue)",
  "isCollectingHeartRate",
  "allowHeartRateInterruption",
  "expires > Double(nativeTimeMs())",
  "pending < 8",
  "nonisolated func receive",
])
  assert.ok(watch.includes(t), t);
for (const t of [
  "isReachable",
  "isPaired",
  "isWatchAppInstalled",
  "watchDirectoryURL",
  "sendMessage",
  "pending < 2",
])
  assert.ok(relay.includes(t), t);
assert.ok(
  !relay.includes("transferUserInfo") &&
    !relay.includes("updateApplicationContext") &&
    !relay.includes(".activate()"),
);
assert.ok(
  phone.includes("isMainFrame") && phone.includes("allowedOrigins.contains"),
);
const ui = await read(
    "Sources/HealthCodecUIKitFeedback/UIKitFeedbackSession.swift",
  ),
  uiWeb = await read(
    "Sources/HealthCodecUIKitFeedback/WebKitUIKitFeedback.swift",
  );
assert.ok(manifest.includes('.target(name: "HealthCodecUIKitFeedback")'));
assert.equal(source.uikitFeedback.nativeCompiled, false);
assert.deepEqual(source.uikitFeedback.dependencies, []);
for (const token of [
  "@MainActor",
  'maxGenerators": 8',
  "macCatalyst 17.5",
  "withGenerator",
  "impactOccurred",
  "notificationOccurred",
  "selectionChanged",
  "alignmentOccurred",
  "pathCompleted",
  'outputStop": "unsupported"',
])
  assert.ok(ui.includes(token), token);
for (const token of [
  "isMainFrame",
  "allowedOrigins.contains",
  "setActive",
  "didStartProvisionalNavigation",
  "didFinish",
  "native.request",
])
  assert.ok(uiWeb.includes(token), token);

const controller=await read("Sources/HealthCodecGameControllerHaptics/GameControllerHapticsHub.swift"),controllerWeb=await read("Sources/HealthCodecGameControllerHaptics/WebKitGameControllerHaptics.swift");
assert.equal(source.gameControllerHaptics.nativeCompiled,false);
assert.deepEqual(source.gameControllerHaptics.dependencies,["HealthCodecAppleHaptics"]);
for(const token of ["supportedLocalities","createEngine(withLocality:","GCController.controllers()","GCControllerDidDisconnect","withController","withNativePlayer","count<16","releaseLease","leasedControllers","engineFactory:","pending.count < maxSessions","while closedOrder.count > 64"])assert.ok(controller.includes(token),token);
assert.ok(!controller.includes("capabilitiesForHardware")&&!controller.includes("CHHapticEngine()"));
for(const token of ["isMainFrame","allowedOrigins.contains","values.count < 32","expected == epoch","documentURL != nil","setActive"])assert.ok(controllerWeb.includes(token),token);
assert.ok(native.includes("guard !externalEngine")&&native.includes("engineFactory = nil"));

for(const token of ['closeReplies.append(reply)','stopUnconfirmed','let shutdown = try boolean','guard !self.closing else'])assert.ok(native.includes(token),token);
for(const token of ['lifecycleEpoch == generation','native.request(method:"close",request:["session":id])','Setup invalidated before delivery']){assert.ok(web.includes(token),token);assert.ok(controllerWeb.includes(token),token);}
assert.ok(phone.includes('self.webView?.url == requestURL')&&phone.includes('Setup invalidated before delivery'));
console.log(
  JSON.stringify({
    package: pkg.name,
    nativeSource: "checked",
    swiftCompiled: false,
    physicalApple: false,
    commands: source.commands.length,
    dependencies: 0,
  }),
);
