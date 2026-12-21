# health-codec-wear

[All packages](../README.md) · [Device API](../health-codec/docs/api/API.md) · [Setup guide](../health-codec/src/integrations/wear-os/README.md) · [Android Studio](https://developer.android.com/studio) · [Samsung Health Sensor SDK](https://developer.samsung.com/health/sensor/overview.html)

Optional native implementation for [health-codec/local/wear](../health-codec/docs/wearables/WEAR.md). Separate Android phone plugin, Wear OS watch companion and acquisition core. Private and unpublished. No proprietary SDK binary, third-party device implementation or previous health-codec-native store bridge is bundled into this package.

[Samsung selected software review 3/3](../health-codec/docs/wearables/SAMSUNG-RUNNING.md) configures12 public tracker routes, including on-demand SpO₂, temperature, BIA/MF-BIA and host-fed RUNNING sweat loss. Explicit profile/cadence inputs, replay-safe start/feed/finish, final result and abort/cleanup are separate. Failed unsets/disconnect retain ownership/handles and block restart. No proprietary binary or automatic Health Services backend is bundled; actual SDK/watch acceptance remains pending.

The new modules compile with the installed Android Studio toolchain using the existing isolated development host at `../health-codec-native/example/android`. Its manually maintained settings include `:health-codec-wear-core`, `:health-codec-wear` and `:health-codec-watch`; the phone app registers `HealthCodecWearPlugin` explicitly. Its existing Health Connect demo is retained. JavaScript registration is `createCapacitorWearBridge()` after `npm install` and `npm run build` here. The dependency-free client remains in health-codec; this package peers on Capacitor 8.

## Android host integration

For another Android host, add `android` as a Capacitor plugin or Gradle library and register `org.healthcodec.wear.phone.HealthCodecWearPlugin` on its BridgeActivity before `super.onCreate`. Add `core` as `:health-codec-wear-core` and `watch` as a separate `:health-codec-watch` application target. Use Google/Maven Central repositories, Kotlin Android support (AGP 9 provides it), and Java/Kotlin 21. Phone minimum API 26, watch/core minimum API 30. The phone plugin uses Google Play services Wearable 20.0.1. Both app IDs and signing certificates must match for Data Layer communication. The sample defaults to the existing host ID `org.healthcodec.smoke`; set `-PhealthCodecApplicationId=your.actual.phone.id` when building the watch for another host.

```powershell
# From the existing development host's android directory, with JAVA_HOME and Android SDK set:
.\gradlew.bat :health-codec-watch:assembleDebug :health-codec-wear:assembleDebug
.\gradlew.bat :health-codec-wear-core:connectedDebugAndroidTest :app:connectedDebugAndroidTest
```

Install the phone build on a test Android phone and the watch build on a paired test Wear OS watch. Open the watch companion and tap **Allow phone session**; opening/arming does not turn on sensors. Select the explicit device/streams in the phone host. For health sensors, tap **Health permissions** on the watch and grant only what you intend to use. Leaving the activity disarms it and stops sensors. Standard motion discovery/acquisition does not require Samsung's library.

The development host's watch target produces `watch/build/outputs/apk/debug/health-codec-watch-debug.apk`. Watch UI and a paired physical link remain untested; the existing phone emulator validates the core and bridge, not Wear OS or Samsung sensor availability. No background service, wake lock, automatic upload, recording or API key store is added.

## Optional Samsung library

Obtain the Samsung Health Sensor SDK AAR under Samsung's SDK agreement. Pass its absolute path when building the watch app. Gradle includes the AAR only in the selected watch APK's runtime. [Samsung SDK download and development process](https://developer.samsung.com/health/sensor/process.html)

```powershell
.\gradlew.bat :health-codec-watch:assembleDebug '-PsamsungSensorAar=C:/path/to/samsung-health-sensor-api-1.4.1.aar'
```

The adapter resolves optional SDK symbols once per connection/subscription and retains cached keys/methods for point decoding. The consumer rules preserve those vendor symbols in a shrinking host. Missing AAR reports `sdk-not-installed`; connection, service, policy and tracker errors are separate from permission grants. The library is deliberately absent from the default phone and watch build. Adding the AAR does not grant access: actual supported tracker discovery, runtime grants, watch Health Sensor Service and Samsung app policy still apply.

Samsung's [official samples](https://developer.samsung.com/health/sensor/sample/ecg-monitor.html) document the event contract; their source/binary has not been copied. Samsung does not support emulator use of this SDK. Development access and public distribution registration are described by Samsung's [app verification guide](https://developer.samsung.com/health/sensor/guide/app-verification.html). Physical Galaxy Watch and actual AAR runtime validation are pending. No Samsung account/API key is required by the open Android motion route.

### Samsung acceptance on hardware

1. Use a supported Galaxy Watch paired with an Android phone. Build the phone and watch apps with the same application ID and signing certificate. Install each APK on its corresponding device. Configure Health Sensor Service for your registered app or Samsung's documented developer test mode. [Samsung development and signing rules](https://developer.samsung.com/health/sensor/guide/developer-mode.html)
2. Open the watch companion and check its SDK connection state. Use **Health permissions** for the intended tracker and **Allow phone session** to arm the app. In the phone integration, use `createWearClient(createCapacitorWearBridge())`, select the paired node explicitly and check its discovered capabilities before starting `samsung.heart-rate`. [Phone client example](../health-codec/docs/wearables/WEAR.md#javascript)
3. Record the watch model, OS and SDK versions, advertised tracker, whether a batch arrived, whether stop was confirmed, and whether a new session can start after cleanup. Exercise disarming or leaving the watch app during a session. Record pass/fail and counts for acceptance.
4. Validate Samsung Health history separately. Enable the intended Samsung Health sharing category on the phone, select the publisher from an actual Health Connect record and read a scoped page with `samsungHealthDevice`. Direct access through the phone Data SDK has its own implementation and runtime gate. [Health Connect source workflow](../health-codec/docs/wearables/SAMSUNG-SOURCE.md)

The Android build preflight uses a synthetic AAR containing a marker class to check packaging. The opted-in watch APK contains the marker, while the default watch APK, phone APK and shared core AAR exclude it. Real Samsung SDK loading, tracker output and the paired link require the hardware run above.

## Tests

`core/src/androidTest` exercises the actual native queue/session/serializer engine using explicit synthetic callbacks, plus one real emulator SensorManager acquisition and the missing-Samsung-library path. The phone host's instrumentation tests call the plugin through Capacitor JavaScript. Emulator availability errors from Google Play services are valid availability results, not evidence of successful paired communication. `wear-native.json` is exported by the native serializer and consumed by health-codec JavaScript tests; it contains synthetic values only.

Latest focused pass:73 JavaScript and 37 native emulator checks (110 total), strict core/Node/Wear hints, phone/watch compilation, and actual browser-worker/authenticated command-server/offline core-only proofs. Samsung checks use independent structural doubles, not a proprietary AAR; the real emulator accelerometer check remains separate. Package dry runs exclude generated native outputs and proprietary SDK files. No package has been published.

See [WEAR.md](../health-codec/docs/wearables/WEAR.md) for clocks, sparse samples, loss counters, response budgets, foreground behavior and explicit DSP timing. The host-fed sweat-loss workflow uses native exercise methods but does not acquire/start Health Services automatically. Direct phone Data SDK and actual proprietary runtime acceptance remain gated; phone-store history is documented independently.
