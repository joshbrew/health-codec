# Datex native requests and serial byte encoding

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Physical interface and model boundaries](#physical-interface-and-model-boundaries)
- [One native representation](#one-native-representation)
- [Physiological requests](#physiological-requests)
- [Waveform requests](#waveform-requests)
- [Native inspection and errors](#native-inspection-and-errors)
- [Evidence and remaining step3 work](#evidence-and-remaining-step3-work)

</details>
<!-- end guide navigation -->

Priority 9 → bedside monitors → GE/Datex: step 3 is in progress. Its request-wire
portion is complete. The selected earlier software baseline is 3/3 with its
[active request/stop session](DATEX-ACTIVE.md) and [final audit](DATEX-AUDIT.md).
These pure functions
open no port and add no automatic writes to `datexDevice` / `openDatexFeed`.

```js
import {
  encodeDatexPhysiologyRequest,
  encodeDatexWaveformRequest,
  decodeDatexRequest,
  datexSerialSettings,
} from 'health-codec/clinical/datex';

const physiology = encodeDatexPhysiologyRequest({
  profile: 'datex-dri-40byte',
  driLevel: 9,
  recordType: 1,
  intervalSeconds: 5,
  classMask: 14,
});
const waveform = encodeDatexWaveformRequest({
  profile: 'datex-dri-40byte',
  driLevel: 9,
  requestType: 0,
  waveformIds: [1, 8],
});
const native = decodeDatexRequest(physiology.record, {
  profile: 'datex-dri-40byte',
});
// physiology.record / physiology.serial / physiology.checksum are caller-owned.
// datexSerialSettings is an inert,immutable host-port configuration object.
```

The example illustrates native bytes, not a complete monitor startup sequence.
A low-level host may explicitly write `.serial` through its own authorized
transport. The library's [active session](DATEX-ACTIVE.md) coordinates the
host-reviewed plan, ownership, write completion, read/stop ordering and cleanup.
Selecting a native request value does not establish a model's capability or
an acknowledgment/duration/stop-scope contract.

## Physical interface and model boundaries

The publicly indexed manufacturer
[Data Output Quick Reference Guide, DOC1024106 Rev3](https://www.scribd.com/document/862231759/Patient-Monitors-Data-Output-Guide-DOC1024106-Rev-3)
states19200baud, 8data bits, even parity, one stop bit and RTS/CTS hardware
handshaking for its documented DRI serial route. `datexSerialSettings` exposes
exactly those values and fits the existing `openSerialBytePort` options. It
does not override other GE serial interfaces, configure a monitor, request port
permission or identify the connected model.

That guide names S/5 variants, FM, Light, Cardiocap/5, B40 and CARESCAPE
B450/B650/B850; it also documents a B40 connector/pin-direction exception and
an ATEN UC-232A requirement on the listed CARESCAPE monitors. These are
documented prerequisites, not completed health-codec hardware compatibility
tests. The host must match the actual model/software/interface and cabling.
The full original guide was not obtained; only its publicly indexed content
was reviewed. No manufacturer manual is bundled.

The old big-endian GE Solar/Dash bed-message candidate remains distinct.
The Datex earlier record profile does not imply support for every B-series,
CARESCAPE or Canvas firmware or every serial connector on those products.

## One native representation

Both request encoders return `DatexEncodedRecord`:

| Field | Exact meaning |
| --- | --- |
| `record` | Copied native record, 49 bytes for physiology or 72for waveforms; little-endian record/body words |
| `serial` | Full0x7e-delimited packet, including escaped record bytes and escaped checksum |
| `checksum` | Low8 bits of the sum of the unescaped native record bytes |

Arrays are mutable caller-owned outputs; changing `record` does not change
`serial`. Readonly type declarations describe the handles, not frozen byte arrays.
Every request starts from a fresh zeroed buffer. Header record number, plug ID,
time and reserved bytes are zero. The caller selects outgoing `driLevel`
explicitly; there is no probing/negotiation. The first descriptor is command type0
at offset 0, the second is 0xff, and later unused descriptors are zero.

`frameDatexRecord(record,{profile,maxRecordBytes?})` is the same canonical serial
formatter over arbitrary native records. It copies input and checks the
40..1490-byte declared-length envelope. It does not validate or repair nested
payload conformance; use the native decoder for that separate task. Its default
and maximum bound is 1490 bytes; the bound can be lowered.

The formatter sums the original record before escaping data **and checksum**
bytes 0x7d/0x7e. It does not reproduce the audited reference writers' inconsistent
escaped-byte sums or raw reserved checksums. This matches the existing receive
decoder's contract and the publicly indexed framing description in
[EP4021288A1](https://patents.google.com/patent/EP4021288A1/en).
The maximum allocation is `2*(record.length+1)+2`, at most 2984 bytes. No history,
network, device object or worker is created by these functions.

## Physiological requests

`encodeDatexPhysiologyRequest` accepts only:

| Option | Native interpretation / width |
| --- | --- |
| `profile` | Required `datex-dri-40byte` |
| `driLevel` | Header unsigned 8-bit word, 0..255 |
| `recordType` | `phdb_rcrd_type`:1displayed, 2ten-second trend, 3sixty-second trend, 4auxiliary |
| `intervalSeconds` | Exact signed 16-bit `tx_interval`,-32768..32767 |
| `classMask` | Exact unsigned 32-bit `phdb_class_bf`; basic enabled=0, denyBasic=1, ext1=2, ext2=4, ext3=8 |

The 9-byte body is record type, signed interval, class word and zero reserved word.
The record header's descriptor type remains0; `recordType` is not put into that
descriptor. The author of the original
[open anaesthesia workstation](https://www.nickalls.org/dick/xenon/xenon2014b.pdf)
documents this distinction and manufacturer correspondence about an ambiguous
old interval table. The encoded shape is cross-checked against the pinned
[PyCollect declarations](https://github.com/UN-GCPDS/python-pycollect/blob/c6cfdc1d204d412a07dc9dfce30e2a84324b71c2/pycollect/headers.py)
and original VSCapture structures recorded in the earlier source audit.

This low-level encoder preserves native signed intervals and all class-mask bits.
It does not classify every representable value as a supported subscription.
In particular, 0/-1 have documented special effects; 0must not be assumed to stop
only one selected stream. Trend prerequisites/cadences, minimum intervals,
class availability, stop scope and firmware behavior must be established in
the active policy. Unknown mask bits are explicit, not silently dropped.

## Waveform requests

`encodeDatexWaveformRequest` accepts `profile`, `driLevel`, `requestType` and
`waveformIds`. The 32-byte body contains a native signed request word, zero
reserved word, eight type slots and 20zero reserved bytes. Request words0/1/2
are continuous start, continuous stop and timed start in the pinned constants.
Encoding2alone does not establish a duration or completion contract.

IDs retain caller order. The list may have0..8unique unsigned IDs in 0..254.
Reference examples include1=ECG1, 8=PLETH and 18=EEG1; 0is CMD. A list shorter
than 8gets one0xff terminator and zeroed inactive slots; 8IDs use all slots.
An empty list and CMD are representable native layouts, not assertions about a
model's stop behavior. This function does not infer rates, bandwidth limits,
available channels or acceptance from a list of names. Duplicate, sparse and
accessor entries are rejected without executing them.

## Native inspection and errors

`decodeDatexRequest(unescapedRecord,{profile})` produces a discriminated
`DatexNativeRequest`. It requires one command descriptor at offset 0 and the
exact selected9/32-byte body. It preserves the original owned `DatexRecord`
and shared body view. Physiology retains record type, interval, class mask and
reserved word. Waveform inspection retains the request word, reserved word,
**all 8type slots**, including inactive contents, and 20reserved bytes.

Unknown/native field values and reserved bits are available for inspection.
The main `decodeDatexRecord` continues to expose request payloads as opaque;
request interpretation is this explicit opt-in view. An observer does not
thereby gain a write grant. Inappropriate body lengths, main types or multiple
command subrecords fail with `DatexError('format')`. Invalid input/profile/widths
use `input`, and configured size overflows use `capacity`. Error messages contain
no payload. Shared buffers, accessor options and extra fields are rejected.

## Evidence and remaining step3 work

14 new focused checks cover exact layouts, widths, zeroed reserved fields, all native
request kinds/list lengths, all 256checksum octets, worst-case escaping, native
unknown/reserved inspection, inert validation and caller-owned buffers. A
simulated Web Serial port verifies the exact UART options and one explicitly
supplied write; the codec itself sends none. With 61related core and 4Node checks,
79focused checks pass. Strict public types, browser module-worker and offline
core-only install proofs exercise the exported API without optional backends.

Independent Python struct encoding checks65,536physiological requests across
every signed interval and 6,912waveform requests across all header levels,
request words and list lengths. The 7,639,112native+serial bytes have a pinned
SHA-256 in [datex-step3-control-audit.json](../../evidence/audits/datex-step3-control-audit.json).
This is format evidence with synthetic data, not monitor acceptance.

Step 3 parts are tracked explicitly:

1. Request-wire codecs and documented UART prerequisites:implemented.
2. Opt-in active observation request/stop coordinator:implemented; see [active sessions](DATEX-ACTIVE.md).
3. Final model/resource/long-window audit:implemented; see [final audit](DATEX-AUDIT.md).

Passive/common feeds remain available as before. No new startup, automatic write,
stop acknowledgment, model identity or clinical/physical claim is made by this
increment. Physical/current-firmware acceptance stays priority 1, last.
