# ESPHome native protocol

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Expected messages and field hints](#expected-messages-and-field-hints)
- [Presence and raw data](#presence-and-raw-data)
- [Framing boundaries](#framing-boundaries)
- [Limits,provenance and verification](#limitsprovenance-and-verification)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/esphome.svg" width="22" height="22" alt="ESPHome"> Priority10 / ESPHome step3 is **complete**:native wire codec (3a),[optional Node TCP/Noise transport (3b)](ESPHOME-TRANSPORT.md) and [selected native/common device startup (3c)](ESPHOME-DEVICE.md). [Final review4/4](ESPHOME-FINAL.md) records model,permission and deployment limits. This pure codec entry does not connect to a device.

```ts
import {
  encodeEsphomeNativeMessage,
  createEsphomeNativeFrameDecoder,
  decodeEsphomeNativePacket,
} from 'health-codec/local/esphome/native';

// Explicit serialization only;no bytes are sent.
const hello = encodeEsphomeNativeMessage(
  'HelloRequest',
  {
    client_info: 'My app',
    api_version_major: 1,
    api_version_minor: 15,
  },
  'plaintext',
);

const decoder = createEsphomeNativeFrameDecoder({ format: 'plaintext' });
for (const packet of decoder.push(receivedBytes)) {
  const event = decodeEsphomeNativePacket(packet);
  if (event.kind === 'message' && event.name === 'SensorStateResponse') {
    console.log(event.message.data.state, event.message.data.missing_state);
    console.log(event.packet.bytes, event.message.raw.fields);
  }
}
decoder.finish(); // Call at EOF;rejects a partial frame.
```

The codec runs in browser/worker and Node 22+ with no additional package. It loads no TCP, crypto, web GET/SSE, server, native backend or external protobuf runtime. Network acquisition belongs to the separately selected [Node native transport](ESPHOME-TRANSPORT.md), with permission decisions owned by the host. The existing [web GET/SSE devices](ESPHOME.md) remain available now.

## Expected messages and field hints

All 184 shapes in the pinned2026.10.1 `api.proto` are typed, covering160 wire IDs, 24 nested structures, 50 enum groups and 882 fields. This includes discovery, states/logs, entity controls, services, capabilities/wizards, time, camera, voice/audio, Bluetooth proxy/GATT, Z-Wave, serial/USB identity, infrared/RF and Sendspin fields. Having a schema does not establish device support, authorization, an implemented session workflow or a medical interpretation of its values.

```ts
import {
  encodeEsphomeProtobuf,
  decodeEsphomeProtobuf,
  esphomeNativeSchemas,
  esphomeNativeEnums,
  esphomeNativeMessageId,
} from 'health-codec/local/esphome/native';
import type { SensorStateResponse } from 'health-codec/local/esphome/native';

const value: SensorStateResponse = {
  key: 0x89abcdef,
  state: 0,
  missing_state: false,
};
const bytes = encodeEsphomeProtobuf('SensorStateResponse', value);
const decoded = decodeEsphomeProtobuf('SensorStateResponse', bytes);
// decoded.data.state is number|undefined;64-bit native fields use bigint.
const id = esphomeNativeMessageId('SensorStateResponse'); // literal25
const field = esphomeNativeSchemas.SensorStateResponse.fields.state;
const debug = esphomeNativeEnums.LogLevel.LOG_LEVEL_DEBUG;
```

Literal message names select their concrete expected I/O shape. Field hints document native wire number/type, repetition, firmware length/feature metadata and upstream deprecation. `decodeEsphomeNativePacket()` narrows its concrete message type by `kind` and `name`. Unknown future IDs remain `{kind:'unknown',type,packet}`; nested-only structures have no wire ID. Enum values remain numeric and open to future values; the frozen enum tree supplies the known named constants.

The schema's message direction, feature conditions and field limits are descriptive. A low-level encoder can serialize a command; it neither sends it nor grants permission to use it. The future read/session workflow must enforce its own allowed operations. The upstream schema retains old authentication/earlier-named fields for wire compatibility; they are preserved as native facts, without adding an alternate library format, login alias or old-password setup workflow. ESPHome removed password authentication in 2026.1.0; the upcoming session will use explicit encryption settings.

## Presence and raw data

Decoded `.data` contains only wire-present fields. An omitted protobuf scalar is distinct from an explicitly encoded zero, false, empty string or empty bytes. Consumers implementing protobuf semantic defaults must make that interpretation explicitly. A sensor's `missing_state` and omitted `state` are separate native facts; this codec does not synthesize unavailable readings. IEEE754 NaN, Infinity and signed zero stay numeric; unit metadata remains wherever the native message supplied it. Native sensor floats are different from the formatted strings returned by ESPHome's web API.

`uint64` is always `bigint`, including Bluetooth addresses; no rounding, decimal coercion or implicit JSON conversion occurs. Log/camera/audio/proxy fields declared `bytes` remain `Uint8Array`. String fields require valid UTF8; encoding rejects isolated UTF16 surrogates rather than replacing them. Binary data may contain arbitrary bytes. No host receipt, patient identity, device acquisition clock or physical device identity is manufactured by a pure decoder.

`raw.bytes` owns the exact original protobuf payload. `raw.fields` lists top-level TLV spans, wire types, field numbers, known/name markers and byte offsets, including duplicates, unknown fields and recognized field numbers with a different wire type. Embedded unknown fields stay in the original payload bytes. Output byte views share that owned payload where possible; they never retain the caller's input buffer. Treat returned bytes as immutable if they are used as evidence. Raw records cover the original message; they are not an editable serialization tree.

Repeated packed and unpacked native values concatenate. Duplicate embedded singular messages merge their fields; duplicate scalar values use the final native value. The encoder emits exactly the explicitly supplied fields, including defaults, and uses valid unpacked repeated scalars. Protobuf serialization is not canonical:re-encoding parsed data can change order, packing, unknown fields or duplicate spelling. Use original raw bytes when byte identity matters. Native signed 32 uses protobuf two's complement or ZigZag according to its declared type; fixed 32 is little-endian unsigned. Unknown groups are skipped with matching bounded nested endings; malformed tags, overflowed varints, lengths and invalid strings fail with sanitized errors.

## Framing boundaries

Plaintext uses `0x00`, varint payload length, varint message type, and payload. This parser accepts types0..65535 and up to three bytes per header varint, including noncanonical bounded spelling; it performs no resynchronization, auto-detection or encryption downgrade. Unknown IDs remain inspectable. Firmware may impose a smaller receive limit than the library; do not assume its compiled buffers accept the library maximum.

Noise outer framing is separately selected with `{format:'noise'}`. Its output is an **opaque** `{format:'noise',bytes,payload}`. A zero-length client hello, handshake body and encrypted data are not distinguished or authenticated by this framing layer. `encodeEsphomeNoiseFrame()` adds only the marker/uint16 envelope. There is no PSK, provisioning behavior, handshake, tag verification or claimed encrypted session here.

After an authenticated transport decrypts a Noise data frame, `decodeEsphomeNoiseData()` parses its big-endian16-bit type and declared payload length. Any remaining native padding stays in `.trailing`. `encodeEsphomeNoiseData()` builds the corresponding unencrypted body for the transport to encrypt. Payload max 65,515 bytes leaves room for the 4-byte message header and 16-byte AEAD tag in the outer65,535-byte frame. Calling these helpers on ciphertext does not authenticate it.

One frame cursor permits one active push iterator; consume it before reusing or modifying its input chunk. Complete frame output owns exact bytes. `.finish()` requires a frame boundary at EOF; `.close()` intentionally discards partial data and fences further input, including a suspended push iterator. Multiple coalesced or byte-split frames are handled without a queue of completed frames. Transport owners must bound read/callback work and yield when consuming a long synchronous iterator.

## Limits,provenance and verification

Protobuf defaults:max 64 KiB input/output (max 8 MiB), 16,384 field/packed-element work credits (max 131,072), 16 nested levels (max 32, root level0). Expanded decoded objects/TLVs are bounded by these budgets and report a conservative `retainedBytes` estimate. Byte limits are payload limits rather than a JS heap hard quota. One exact-sized output allocation follows a bounded encoding plan; frame assembly uses a grown buffer and block copies. Repeated data appends in linear time. There are no timers, hidden background jobs or automatic worker spawns.

Frame defaults:max 65,535 payload bytes; plaintext can explicitly raise this to 1 MiB, Noise remains uint16-limited. Per-push chunks default 1 MiB, max 8 MiB. Capacity/field/depth failures use `EsphomeNativeError('capacity')`; invalid caller shapes use `input`, malformed wire data uses `protocol`. Upstream bytes, addresses, keys and exception text do not enter error messages.

The frozen native schema and expected-output interfaces are generated together by `scripts/generate-esphome-native-schema.mjs <local-api.proto> [--check]`. The extractor checks the pinned normalized source SHA256, counts, every field/enum clause, unique message/field IDs and all referenced types. There is one authoritative source contract, not separately maintained earlier schemas. [Pinned source facts](../../src/integrations/esphome/native-source.json) and [MIT attribution](../../src/integrations/esphome/NATIVE-NOTICE) accompany the generated metadata; no upstream runtime or firmware is redistributed.

199 focused checks cover every message plus framing/presence/bounds/raw behavior. Google's installed protobuf6.33.5 independently decodes all 184 encodings and produces reference bytes for all 184; 17 packed encodings differ while preserving the expected values. Tests consume that reference fixture without installing Python/protobuf for users. Node and an actual browser module worker exercise all 184 shapes and 160 framed dispatches. Strict installed declaration checks and a core-only offline package proof cover distribution. These are protocol/software checks; native network, Noise security/session interoperability and physical-device acceptance are not claimed by step 3a.
