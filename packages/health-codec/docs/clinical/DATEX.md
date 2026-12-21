# GE / Datex-Ohmeda DRI: passive record and serial foundation

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Source and model distinctions](#source-and-model-distinctions)
- [Native output and ownership](#native-output-and-ownership)
- [Serial framing and limits](#serial-framing-and-limits)
- [Evidence and next work](#evidence-and-next-work)

</details>
<!-- end guide navigation -->

Priority 9 → bedside monitors → GE: selected Datex earlier software baseline 3/3 is complete.
The public `health-codec/clinical/datex` import contains an independent bounded
record decoder and incremental serial deframer. It imports no Node, Python,
serial, Java/DDS, LSL, BrainFlow or vendor backend. The selected IntelliVue
baseline remains3/3 complete. [Native physiology and common getters](DATEX-COMMON.md)
now add the selected earlier class layouts over authorized transmitting feeds.
[Explicit host-reviewed startup/stop](DATEX-ACTIVE.md) is implemented.
The [final model/resource audit](DATEX-AUDIT.md) is complete; physical GE monitor
compatibility has not been established.

```js
import { createDatexFramer } from 'health-codec/clinical/datex';

const decoder = createDatexFramer({ profile: 'datex-dri-40byte' });
for (const chunk of authorizedSerialChunks) {
  for (const { record } of decoder.push(chunk)) {
    for (const item of record.subrecords) {
      if (item.kind === 'waveform') onWave(item.name, item.samples, record);
    }
  }
}
decoder.finish(); // Detect a truncated final record/escape.
```

This example assumes a synchronous host-owned iterable of chunks. Call `push`
from an asynchronous reader/callback instead when appropriate. The host owns
port selection, permission, baud rate, flow control, read deadlines and cleanup.
No callback executes on its own: the decoder processes only supplied bytes.
`decodeDatexRecord(bytes,{profile:'datex-dri-40byte'})` handles an already
deframed record without serial flags or checksum. A browser module worker can
run either function; a fresh core-only package installation needs no backend.

## Source and model distinctions

The layout is pinned to the original public
[PyCollect headers](https://github.com/UN-GCPDS/python-pycollect/blob/c6cfdc1d204d412a07dc9dfce30e2a84324b71c2/pycollect/headers.py),
[constants](https://github.com/UN-GCPDS/python-pycollect/blob/c6cfdc1d204d412a07dc9dfce30e2a84324b71c2/pycollect/dataconstants.py)
and [receive decoder](https://github.com/UN-GCPDS/python-pycollect/blob/c6cfdc1d204d412a07dc9dfce30e2a84324b71c2/pycollect/decode.py).
The six-byte waveform and 40-byte record headers were cross-checked against
[VSCaptureWave's original structures](https://github.com/BySlin/VSCaptureWave/blob/8d19948ea3b6d2c263dac7c57522d88859d9b331/VSCapture/Class2.cs).
The pinned sources, hashes and exact validation are in
[datex-step1-audit.json](../../evidence/audits/datex-step1-audit.json). No source runtime is executed or
required. Source code and captures stay out of the package.

GE is not one interchangeable protocol. The original
[OpenICE serial decoder](https://github.com/mdpnp/mdpnp/blob/ea30b5d9ea91292353c36e87852dff84c32a3e23/devices/ge/src/main/java/org/mdpnp/devices/ge/serial/GESerial.java)
uses a big-endian bed message with a60-byte header, whereas Datex DRI uses the
selected little-endian40-byte layout. Its
[demo](https://github.com/mdpnp/mdpnp/blob/ea30b5d9ea91292353c36e87852dff84c32a3e23/interop-lab/demo-devices/src/main/java/org/mdpnp/devices/ge/serial/DemoGESerial.java)
reports a generic serial-device identity; its Dash icon is not model evidence.
The decoder's parameter fields total68 bytes although its guard checks67 bytes;
its trailing word is not verified. We do not import these behaviors or claim
that decoder establishes Solar/Dash compatibility.

| GE route under review | Available evidence | Current health-codec scope |
| --- | --- | --- |
| Datex/S/5/Bx50-style DRI | Pinned original PyCollect/VSCapture layouts and receive paths | Passive40-byte record, serial escaping/checksum and 26 waveform identifier layouts implemented. No confirmed physical model/firmware, startup or complete physiological/alarm database yet. |
| Solar8000 / Dash bed-message route | Original OpenICE source; [VitalRecorder's own device list](https://vitaldb.net/docs/?documentId=VitalRecorder%2FSupported_Devices.md) names separate device families | Separate source/model/length/checksum/units audit pending. Datex parser does not decode these bed messages. |
| Current B-series / CARESCAPE / Canvas | [VitalRecorder's connection guide](https://vitaldb.net/docs/?documentId=VitalRecorder%2Fconnection-guide%2Fdevices%2FREADME.md) lists distinct models/connectors; this alone is not a binary specification | Exact approved model/software/interface documents needed before enabling startup or making compatibility claims. |
| HL7 / central / EHR gateways | Existing IHE/HL7, OpenICE, SDC and FHIR routes | These remain available separately; gateway access is not proof of native Datex, Solar or Dash protocol support. |

Manufacturer Record Specification8005313 and model Data Output GuideDOC1024106
were identified as source follow-ups, but a complete original approved copy was
not obtained/read in this increment. Public search excerpts and third-party
device lists are discovery evidence only. In particular, serial settings are
not inferred from a different monitor's service manual or a connector photo.

## Native output and ownership

`DatexRecord` contains one copied owned `raw` record, `profile`, `header`,
ordered `subrecords` and `prefix`. All native header words are retained:
length, record number, DRI level, plug ID, unsigned r_time seconds, reserved
bytes/word, main type and all 8descriptors. Descriptor offsets are relative to
the data area following the header. Entries at/after 0xff remain visible but
inactive. Active offsets must be unique and within the record. Subrecords keep
descriptor order; their byte extents end at the next greater offset/end of data.
Unordered descriptors therefore retain their native identity without guessing
that the next descriptor is physically later in the buffer.

`kind:'waveform'` is interpreted only for main type1 and these pinned IDs:
ECG1–3, INVP1–6, PLETH, CO2, O2, N2O, AA, AWP, FLOW, RESP, EEG1–4, VOL,
TONO_PRESS, SPI_LOOP_STATUS, ENT_100 and EEG_BIS. The names do not grant a
getter or attest that a monitor offers those channels. Unknown IDs and requests
(type0) remain `kind:'opaque'`. Main type0, subtypes1–3 now have separate native
physiological envelopes/classes. Auxiliary, alarm and network records remain opaque.

Waveforms retain native signed count, status/reserved words, gap bit, raw extent,
sample bytes, owned `Int16Array samples` in wire order and trailing bytes. The
sample count must fit its actual extent. Unaligned little-endian words use
DataView, so there is no platform-endian or alignment assumption. Raw byte views
share the owned record; the samples are a separate native-endian numeric copy.
Input mutations cannot change the decoded record. Returned arrays are mutable;
changing a returned raw view changes its sibling raw views. Readonly types
describe handles, not frozen array contents.

There is no implicit waveform scaling, filtering, sample-rate/time interpolation,
timestamp conversion, unit inference or source identity from a descriptor.
`datexSpecialValue(word)` recognizes the six pinned special words (invalid,
not updated, discontinuity, under/over range, not calibrated). Undefined means
unclassified, not valid. References differ in their threshold use; control and
unknown words stay in `samples` without filtering. Per-channel status semantics,
clock interpretation and calibrated units require the appropriate device spec.

## Serial framing and limits

The deframer recognizes0x7e flags and strict0x7d5d/0x7d5e escapes, including
escaped checksums. It verifies the low8 bits of the sum of unescaped record bytes
against the final unescaped checksum byte. This is an additive checksum, not a
CRC or authenticated transport. Shared/repeated delimiters and arbitrary chunk
splits are supported; noise before a start flag is a format error.

The selected profile requires reserved checksum values0x7d/0x7e to be escaped.
The audited reference **writers** contain inconsistent checksum/escaping logic
(summing escaped bytes or appending a raw reserved checksum); the receive
decoders instead verify the unescaped sum. This library implements the explicitly
documented strict receive contract and does not use those writers to send
commands. A device emitting a different framing contract needs specification
review; it is not automatically detected or repaired.

Defaults / hard maxima are 1490 record bytes (40+1450), 8active descriptors,
64 frames per push (maximum 256) and 65536 encoded bytes per push (maximum 1 MiB).
Limits may be lowered. Only one partial record of at most 1491unescaped bytes is
retained; no recording history, retry, poller or transport queue is created.
Encoded length is bounded even across many tiny chunks. A malformed record,
checksum, escape or capacity fault closes and clears the framer. A failed push
returns no partial batch; the caller must treat that stream as failed.

`finish()` closes and detects an unfinished frame/escape. `close()` discards a
partial frame and is repeatable. After closure, `push`/`finish` throw the public
`DatexError` with code `closed`. Other codes are `input`, `capacity`, `format`
and `checksum`; errors do not embed raw data. Options reject unknown fields
and accessors without executing their getters. SharedArrayBuffer input is
rejected to avoid concurrent mutation during decode. Chunk input must come from
the decoder's own JavaScript realm (cross-worker messages create local arrays).

## Evidence and next work

15focused checks cover native fields/ownership, all 26wave IDs, unaligned and
special words, descriptor order/end markers, malformed lengths/counts/offsets,
every chunk split, all 256checksum octets, bounded histories and fail-closed
lifecycle. Independent Python struct vectors cover256 records, all 65,536 signed
words and all 256checksums. Strict public type hints, actual browser module-worker
and offline core-only installation proofs are recorded in the audit.

Step 2 is complete for the selected earlier physiology and authorized-feed scope;
see [the common guide](DATEX-COMMON.md) for native layouts and gaps. Step 3 is
complete for reviewed startup/request/stop, ownership/cleanup and the
[final model audit](DATEX-AUDIT.md). Additional/newer and network-only layouts remain explicit follow-ups.
Solar/Dash and current-family differences remain separately tracked. Physical
and clinical acceptance remain priority 1, last.
