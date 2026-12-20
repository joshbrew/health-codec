# App-owned actuator WebView transport

AndroidActuatorWebView<S> binds an existing AndroidVibratorSession or
AndroidVibratorManagerSession to a stock WebView. It preserves the concrete
session through nativeSession(). UI and actuator facades share one private
HapticsWebViewChannel;one native session can have one binding.

~~~java
AtomicBoolean allowed = new AtomicBoolean(false); // native UI updates this
AndroidVibratorSession session = new AndroidVibratorSession(
    activity, (Vibrator) activity.getSystemService(Context.VIBRATOR_SERVICE),
    (context, vibrator, ownedRequest) -> allowed.get(),
    error -> Log.e("health-codec", error.toString()));
AndroidActuatorWebView<AndroidVibratorSession> binding =
    new AndroidActuatorWebView<>(web, session,
        Collections.singleton("https://your-trusted-app.example"));
~~~

Declare android.permission.VIBRATE in the host app. Supply your own native policy
for effects/attributes,not a JavaScript consent flag. The example rejects bypass
flags and keeps native UI state in an AtomicBoolean because actuator
authorization runs on its worker. Do not access Android widgets from that worker.

Forward onPageStarted(web,url) and onPageFinished(web,url) from your existing
WebViewClient. After bootstrap installation,call offer() on main. Call
setActive(true) on native activation and setActive(false) on suspension.
Forward render-process loss/navigation/teardown with invalidate() or permanent
detach(). Focus loss and View detach also invalidate through attached observers.
A resumed app explicitly offers a fresh port;it does not replay a request.
A detached binding cannot revoke or reactivate a replacement binding.
Also invalidate when the app hides/replaces the WebView without changing window
focus. Admission checks current View visibility;the worker never reads Android
widgets to discover subsequent app-specific visibility changes.

The app owns WebView settings,navigation,resource loading,HTTPS and CSP.
Only allow trusted exact origins;no wildcard/file/data origin or generic proxy
is installed. A new owner detaches the previous binding first. detach() revokes
and requests cleanup;it is not a synchronous cancel acknowledgement.
On normal shutdown await client disconnect/native cancel receipt before
transport close and session disposal. Failed cancellation quarantines the owner;
do not discard it and claim release.

The [core contract](../health-codec/docs/haptics/ANDROID-FINAL.md) specifies framing,credits,
budgets,IEEE754/native-long representations and non-preemptible SDK calls.
Canonical header admission stays on main;actuator JSON preflight,capture,effect
construction,support/frequency queries and reply serialization use the existing
finite worker. WebMessagePort delivery runs on main. SDK/Binder calls never hold
the admission/lifecycle lock.

## Source demo

The example/app starts with UI feedback. Its native **Open vibration demo**
button opens ActuatorDemoActivity,using manager on31+ or direct on26–30.
An app-owned intent extra route=direct selects the direct target on newer SDKs.
The native opt-in switch starts off,resets off on pause and never comes from the
web page. Opening only discovers/owns a device. Short cue,stop and device details
are explicit buttons;receipts are shown intact.

The example/web/actuator.ts uses common setup/commands and typed bootstrap.
Only two exact app-owned actuator assets are served by its native resource
handler;the separate UI demo stays available. Generate all four assets with
node scripts/build-demo.mjs. This checks TypeScript and bundles selected imports
into workspace .temp output. It does not run Gradle,download a backend,build or
install an APK,or launch a simulator.

The SDK checker compiles both activities and production sources against supplied
real SDK37.2/D8. Separate pure host-JVM header/preflight/number/lease vectors and
actual worker scheduling with isolated test-only ABI substitutes also run.
These do not execute Android,WebView or motor output. Gradle/AAR/APK,Android/OEM/
Wear lifecycle and physical acceptance remain priority1,last.
