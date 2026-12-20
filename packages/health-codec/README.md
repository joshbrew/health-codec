# health-codec

[Quick start](docs/start/QUICKSTART.md) · [Application examples](examples/README.md) · [Find a driver](src/integrations/README.md) · [All guides](docs/README.md)

The shared API starts and closes devices, handles read results and delivers samples. Each driver defines its setup arguments, available metrics, data fields and native methods. See [what changes when you switch devices](examples/README.md#what-changes-when-you-switch-devices).

| Start with | Guides |
| --- | --- |
| Build an app | [Offline demos](examples/README.md#try-it-offline) · [Recipes](docs/start/RECIPES.md) · [Install a backend](docs/start/BACKENDS.md) |
| Choose a device | [Support table](docs/reference/SUPPORT.md) · [Factory imports](docs/reference/DEVICE-ACCESS-COVERAGE.md) |

## How much does an app load?

Installing Core downloads its JavaScript drivers, types, examples and reference files together. Import a specific driver to load only that driver and its shared code at runtime. For example, use `health-codec/api/sources/oura` for Oura or `health-codec/api/local/heart-rate` for a Bluetooth strap. The combined imports load several drivers. Node hosts, phone plugins and native SDKs install separately.

| Topic | Guides |
| --- | --- |
| Device API | [Setup and callbacks](docs/api/DEVICE-ACCESS.md) · [Typed methods](docs/reference/DEVICE-ACCESS-COVERAGE.md) · [Local devices](docs/api/LOCAL-API.md) · [Cloud accounts](docs/api/CLOUD.md) |
| Transports | [Bluetooth](docs/sensors/STANDARD-BLE.md) · [Serial and profiles](docs/sensors/DEVICE-PROFILES.md) · [LSL and BrainFlow](docs/api/BRIDGES.md) · [Servers](docs/api/SERVER.md) |
| Data | [Live recording and batches](docs/api/RECORDING.md) · [Health stores](docs/health-services/HEALTH-HISTORY.md) · [File playback](docs/files/FILES.md) · [Clinical](docs/clinical/CLINICAL.md) · [Signal processing](docs/start/RECIPES.md#filter-set) |
| Coverage | [Support table](docs/reference/SUPPORT.md) · [Wellue models](docs/reference/SUPPORT.md#wellue-model-inventory) · [BrainFlow boards](docs/reference/SUPPORT.md#brainflow-model-profiles) · [Access requirements](docs/reference/GATED-INTEGRATIONS.md) |
| Reference | [Manifest catalog](integration-catalog.json) · [Implementation history](docs/reference/REFERENCE.md) · [Package exports](package.json) |
