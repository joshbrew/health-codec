# Distributions

[Home](../README.md) · [Driver directory](health-codec/src/integrations/README.md) · [Backend requirements](health-codec/docs/start/BACKENDS.md)

Each folder is a private npm package. Use Node 22.18 or newer. This checkout includes the built JavaScript and TypeScript declarations. Run `npm run release:local` at the repository root to create one archive per package and a manifest of sizes and integrity hashes in `release/`.

| Package | Contents |
| --- | --- |
| [health-codec](health-codec/README.md) | Browser and server modules, workers, codecs and typed device handles |
| [health-codec-node](health-codec-node/README.md) | Node acquisition, LSL, BrainFlow, network transports and gateways |
| [health-codec-capacitor-ble](health-codec-capacitor-ble/README.md) | Capacitor Bluetooth LE transport |
| [health-codec-native](health-codec-native/README.md) | HealthKit and Health Connect plugin |
| [health-codec-wear](health-codec-wear/README.md) | Wear OS and phone bridge |
| [health-codec-zepp](health-codec-zepp/README.md) | Watch project in the checkout, host and data APIs in the archive |
| [dynamic-signal-filter](dynamic-signal-filter/README.md) | Independent signal filters, event detection and workers |
| [health-codec-android-haptics](health-codec-android-haptics/README.md) | Android source |
| [health-codec-apple-haptics](health-codec-apple-haptics/README.md) | Apple platform source |
| [health-codec-windows-haptics](health-codec-windows-haptics/README.md) | Windows source |
| [health-codec-manus](health-codec-manus/README.md) | MANUS native source |
| [health-codec-openxr](health-codec-openxr/README.md) | OpenXR native source |
| [health-codec-senseglove](health-codec-senseglove/README.md) | SenseGlove native source |

## Install selected packages

From your application, adjust the path to the checkout. For browser Bluetooth, install just the core.

~~~sh
npm install ../health-codec/release/health-codec-0.1.0.tgz
~~~

For a Node acquisition host, install the core and host together.

~~~sh
npm install ../health-codec/release/health-codec-0.1.0.tgz ../health-codec/release/health-codec-node-0.1.0.tgz
~~~

Choose a [recipe](health-codec/docs/start/RECIPES.md) and follow the driver README for the native libraries, permissions or account scopes it needs. Native projects ship source and require their platform toolchain. Watch builds and vendor SDKs stay separate. The archives are local build outputs. No registry account is required.
