# Mendi V4 messages

<img src="../../assets/icons/mendi.svg" width="28" height="28" alt="Optical sensor protocol">

Priority 7, Mendi **3/3 selected steps complete; overall partial/access-gated**. This guide documents the original independent six-message codec. See the [BLE/common/native workflow](MENDI-BLE.md) and [final model/resource/access audit](MENDI-AUDIT.md). Entry remains `health-codec/local/mendi`. The codec itself opens no radio. Official research/API/export access and physical acceptance remain separate.

```js
import { decodeMendiMessage } from 'health-codec/local/mendi';

// A complete value from the explicitly identified Frame characteristic:
const packet = decodeMendiMessage('frame', notificationBytes);
console.log(packet.value.ir_l, packet.value.red_l, packet.value.amb_l);
console.log(packet.present, packet.raw); // encoded fields and original owned bytes
```

Literal message kinds infer their complete native field types. `MendiPacket` is also a discriminated union, so narrowing `kind` narrows `value`. JSDoc describes units, defaults, limits and raw preservation. There is one decoder and one packet format; no aliases or alternate compatibility response tree.

## Checked source and conflicting interpretations

The selected contract is [`device_v4.proto`](https://github.com/eugenehp/mendi/blob/6810bd1cc99f3deaece28206eaf0ef7975595562/proto/device_v4.proto), cross-checked against the same revision's [UUID declarations](https://github.com/eugenehp/mendi/blob/6810bd1cc99f3deaece28206eaf0ef7975595562/src/protocol.rs), [parser](https://github.com/eugenehp/mendi/blob/6810bd1cc99f3deaece28206eaf0ef7975595562/src/parse.rs) and [client](https://github.com/eugenehp/mendi/blob/6810bd1cc99f3deaece28206eaf0ef7975595562/src/mendi_client.rs). These are community implementation evidence, not an official manufacturer compatibility guarantee. Reference sources were inspected, not executed or added as dependencies. [Audit and hashes](../../evidence/audits/mendi-step1-audit.json).

Another [community Python client's README](https://github.com/BioMycoBit/mendi-ble-python/blob/e3b60ae5eb0bd1a6fe01116138324a4ed5b7b7be/README.md) labels ABB5 as optical streaming and interprets one byte in an example payload as brain activity. In the selected V4 schema, ABB5 is **Diagnostics**, with a nested ADC message and self-test flags. These claims cannot be combined into one optical protocol. No two-second CCCD polling, HbO/HbR conversion or activity score is copied from that interpretation. Firmware-specific alternatives require their own evidence and explicit profile.

The manufacturer's [Bluetooth help](https://help.mendi.io/hc/en-gb/articles/23407503222684-Mendi-Won-t-Connect-Bluetooth-Connectivity) documents its application connection workflow, not this wire schema. The characteristic UUID namespace is vendor-specific: `fc3eabbN-c6c4-49e6-922a-6e551c455af5`, not the Bluetooth SIG base UUID.

## Complete selected message surface

`mendiProtocol.service` and `.characteristics` expose the full UUIDs as frozen metadata. Pass the exact kind corresponding to the observed characteristic; payload shape is never used to guess its origin.

| Kind / suffix        | Native fields                                                                                | Interpretation and limits                                                                                                                                                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frame` / ABB1       | `acc_x/y/z`, `ang_x/y/z`, `temp`; `ir_l/red_l/amb_l`, `ir_r/red_r/amb_r`, `ir_p/red_p/amb_p` | Fifteen signed int32 words and one float32. Temperature is Celsius; motion and optical values remain counts. No nominal acceleration/gyro scaling, intensity subtraction, sampling rate, timestamp or hemoglobin concentration is invented. |
| `sensor` / ABB2      | `read`, `address`, `data`                                                                    | Boolean, uint32 address and full fixed32 word. No eight-/24-bit truncation or register operation.                                                                                                                                           |
| `imu` / ABB3         | `read`, `address`, `data`                                                                    | Uint32 requested byte count/address and owned native bytes. Values outside a nominal eight-bit/ten-byte convention are retained within the packet bound.                                                                                    |
| `adc` / ABB4         | `voltage`, `charging`, `usb`                                                                 | Uint32 millivolts and booleans; no guessed percentage or battery-health model.                                                                                                                                                              |
| `diagnostics` / ABB5 | optional `adc`, `imu_ok`, `sensor_ok`                                                        | Absent ADC remains absent. Self-test flags are not optical samples or a universal signal-quality score.                                                                                                                                     |
| `calibration` / ABB6 | `offset_l/r/p`, `enable`, `low_power_mode`                                                   | Float32 offsets documented in mA and booleans, retained without clamping or enabling calibration.                                                                                                                                           |

The schema's 33 field declarations include all six messages; Diagnostics additionally preserves its nested ADC occurrences. Negative optical values, full signed ranges, high register bytes, nonfinite floats and signed zero are retained. Exact float payload bits remain in `raw`.

## Packet, presence and ownership

Every packet has `schema`, `kind`, `value`, `present`, `fields`, `raw` and `nested`. `value` applies proto3 scalar defaults; `present` distinguishes encoded zero/false from omitted values. Scalar duplicates use the last value. Repeated Diagnostics ADC occurrences merge only their encoded fields. `nested` retains each individual ADC occurrence before merging.

`fields` records every field's number, wire type and start/end offsets, including duplicates and unknowns. Offsets refer to that packet's `raw` bytes and include its tag and length prefix. A nested ADC's offsets refer to its own raw view. No unknown field or original encoding is silently discarded. Known fields with the wrong wire type reject. Supported wire types are varint, fixed64, length-delimited and fixed32; deprecated groups and reserved wire types reject explicitly. UInt32 values wider than 32 bits reject rather than truncate; int32 words use the protobuf low signed 32 bits. Boolean nonzero encodings retain their exact original bytes.

The decoder validates capacity before copying the input once. IMU data and nested raw packets are bounded views into this owned copy; modifying the caller's input afterward cannot alter the result. Returned metadata and scalar objects are frozen; typed arrays remain caller-owned mutable data, not immutable storage. Keep or transfer a packet only as long as needed. There is no internal waveform history, queue, native dependency or worker per value.

The default per-packet limit is 512 bytes and 128 field occurrences, including nested fields. `maxBytes` accepts 1–65536 and `maxFields` accepts 1–4096. Oversized input, malformed/truncated data, overflow, zero tags and impossible lengths fail with `MendiError` (`input`, `capacity` or `format`). Empty Frame notifications reject; the other five empty proto3 messages yield explicit defaults. A syntactically valid packet does not attest its model, firmware, ownership or actual sensor origin. A packet containing only unknown fields must not be promoted to a valid optical observation just because its proto3 defaults are zero.

The caller provides exactly one complete characteristic value. This is not an arbitrary serial byte-stream reassembler, an MTU-fragment merger or proof of physical-device sampling boundaries. Native device sequence numbers and clocks are absent from this schema; future handles must label host receipt time separately.

## Validation and remaining steps

Focused checks cover all six messages, full integer ranges, presence/defaults, duplicates, nested merging, unknown fields, input isolation, float bits and malformed/capacity boundaries. A separate Python standard-library `struct`/integer oracle generates original synthetic vectors; an actual browser module-worker proof and an offline package install verify the public import without backends. These are code/format checks, not a physical-headset or manufacturer-export acceptance claim.

Step 2 is implemented in the [BLE/host common/native workflow](MENDI-BLE.md), reusing existing GATT/Capacitor/callback/wire/server owners. The [final audit](MENDI-AUDIT.md) completes selected step3 and records official research-access gates. Priority7 continues with Moxy; physical acceptance remains priority1,last. No backend is installed automatically.
