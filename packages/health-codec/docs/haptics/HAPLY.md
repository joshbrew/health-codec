# Haply Inverse3.5 protocol tools

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Version and expected data](#version-and-expected-data)
- [Native HTTP without a second response format](#native-http-without-a-second-response-format)
- [Control boundary and specification conflicts](#control-boundary-and-specification-conflicts)
- [Resource limits and checks](#resource-limits-and-checks)

</details>
<!-- end guide navigation -->

![Force and position protocol](../../assets/icons/haply.svg)

**Protocol/types/codecs implemented.** This entry is a pure toolbox. Import `health-codec/local/haply`; no service, SDK, socket, worker, driver or other backend is downloaded, launched or imported. The independently selected [monitoring connection and common handles](HAPLY-MONITORING.md) and [authenticated server review](HAPLY-SERVER.md) complete the selected software baseline 4/4. Managed output remains gated; physical/service/model/firmware acceptance remains priority 1, last.

```js
import {
  decodeHaplyFrame,
  haplyProbe,
  encodeHaplyCommand,
} from 'health-codec/local/haply';

// A complete message received by your separately selected transport:
const frame = decodeHaplyFrame(receivedBytes, { kind: 'inventory' });
const native = frame.packet.inverse3?.find(
  (device) => device.device_id === selectedId,
);
const position = native?.state?.cursor_position;

// Prepared bytes only. Monitoring probe,not a force command;no I/O here.
const request = encodeHaplyCommand(
  haplyProbe({ family: 'inverse3', deviceId: selectedId }),
);
```

## Version and expected data

The [published WebSocket](https://docs.haply.co/specs/asyncapi/service_ws.yaml) and [HTTP](https://docs.haply.co/specs/openapi/service_http.yaml) interface files identify3.5.0. `source.json` records their hashes and the 3.5.x prose references. The generated `native-types.ts` supplies45 WebSocket and 43 HTTP component types, plus typed requests and success outputs for all 50 native HTTP operations. Vendor compatibility routes are labelled; the library adds no aliases. Only structural interface facts are shipped, with authored comments and no vendor runtime or copied documentation prose.

`kind:'inventory'` requires full config/state/status and exact IDs on known device entries. `kind:'update'` requires state/status; config is not synthesized. The native families are `inverse3`, `verse_grip`, `wireless_verse_grip` and the raw `custom_verse_grip` mirror. Custom grips can legitimately appear in both wireless and raw arrays; they are not deduplicated. Structural alternatives do not identify hardware subtype. Keep the reported configuration and native fields.

`packet` is typed; `raw.packet` is the same parsed tree with an open JSON type for unknown fields. `raw.bytes` is an owned copy of the exact input view; `raw.text` keeps spelling and whitespace. Duplicate JSON keys, malformed UTF-8, unsafe rounded integers and invalid known fields reject. Parsed records are frozen; typed bytes remain caller-owned. Named quaternion components, negative zero, source clock strings and missing fields survive without unit conversion or invented timestamps.

`decodeHaplyEvent()` preserves the service-wide event envelope and arbitrary native data. The [events channel](https://docs.haply.co/inverseSDK/service/events/) uses a separate read-only socket. Those events can describe other sessions/devices; attribution and permission require their own policy in connected hosting.

## Native HTTP without a second response format

```js
import {
  prepareHaplyHttpRequest,
  decodeHaplyHttpResponse,
} from 'health-codec/local/haply';

const request = prepareHaplyHttpRequest('getSessionProfile', {
  path: { session_id: 7 },
});
// request={operation,method,path,mutates,deprecated,body?};no fetch call.
const response = decodeHaplyHttpResponse(
  'getSessionProfile',
  httpStatus,
  responseBytes,
);
```

Requests use the documented route's default native format. Selectors remain explicit, integer session parameters remain integers, and setting-key paths preserve their hierarchy. The helper does not pick an endpoint, authenticate, retarget a session or execute mutations. Its `mutates` flag separates native GETs from writes/resets; it is metadata, not authorization. HTTP success is separate from a native `packet.ok:false`. Error bodies and original unknown details remain accessible.

Explicit `?format=plain/json` overrides are outside this selected decoder contract; they remain follow-up work before full HTTP connection support. The schema calls `SettingValue` an object while its description permits any JSON value. Current types/validation follow the object declaration; no scalar setting shape is guessed.

## Control boundary and specification conflicts

The [current protocol](https://docs.haply.co/inverseSDK/service/realtime/websocket-protocol/) describes monitoring-only `probe_position`/`probe_orientation` triggers. `haplyProbe` builds one exact-ID trigger without force/configuration. Do not substitute the older zero-force streaming example for passive monitoring. Connected3.5 compatibility and endpoint ownership still require validation.

`encodeHaplyCommand` validates known native fields and preserves explicit `execute:false`; it rejects outgoing typos that the service may silently ignore. It includes the native force/position/torque/transform/configuration/extension shapes but does not execute them or infer hardware limits, servo timing, expiry or stop acknowledgement. Wireless extension writes require20 bytes; the raw receive schema instead defines12 integers. Those are separate contracts.

Two conflicts prevent a managed actuator claim:the [control guide](https://docs.haply.co/inverseSDK/service/realtime/control-commands/) uses degrees for joint-position commands, while the schema says radians; the same guide describes per-tick commands returning idle when sends stop, while the force schema describes persistence until replacement/session end. Values stay native and no silence-based stop is asserted. The prose example's `defaults` preset also differs from the schema's `device_defaults` enum; outgoing tools follow the pinned enum. Mount/configuration and workspace transforms likewise retain their distinct native layouts.

## Resource limits and checks

Each complete message defaults to 1 MiB UTF-8, 65,536 parsed/copied values, depth 32 and 1,048,576 structural-validation steps. Caps are configurable up to 16 MiB, 1,048,576 values, depth 128 and 16,777,216 steps. Outgoing own-data snapshots have a separate estimated heap budget of eight times the wire limit, then the encoded wire is checked independently. Accessors, functions, cycles, shared buffers and non-JSON native inputs reject before serialization. No history cache, prefetch, per-sample timer or automatic polling is created.

Focused checks include20 cases, 50 independent Python-generated HTTP vectors, positive/negative TypeScript hints, an actual browser module-worker workflow, and an isolated offline core-only install. `haply-audit.json` records exact executed results. Generate types from a trusted directory containing matching downloaded YAML and parsed JSON files with `node packages/health-codec/scripts/generate-haply-types.mjs /reference/directory`; YAML conversion is development-only and adds no runtime dependency.

Next:Force Dimension, then OpenHaptics and Novint/libnifalcon. Haply's managed output and native/vendor acceptance gates remain explicit; mid-air/ultrasound follows the force-feedback group.
