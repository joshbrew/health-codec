These four tiny handwritten ABI substitutes let a host JVM execute the actual
actuator worker and lease scheduling tests. They are test inputs, not Android
implementations. They do not parse JSON, simulate SDK output, run a WebView or
establish Android runtime or physical-device acceptance.

The SDK checker compiles these into a separate test directory. Production
classes and DEX are compiled against the real Android SDK before these tests;
no shim classes enter the production output.
