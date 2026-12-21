# Roche/Hitachi cobas c 311 — New Mode ASTM reports

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [Roche/Hitachi cobas c 311 New Mode v1.3 ASTM reports](../../src/integrations/cobas-c311/README.md)

**External resources** · [Host interface manual](https://yoctobe.com/wp-content/uploads/2025/06/host-interface-manual-cobas-c-311.pdf)

<details>
<summary>On this page</summary>

- [Common report workflow](#common-report-workflow)
- [Direct receiver and serial configuration](#direct-receiver-and-serial-configuration)
- [Native data and interpretation](#native-data-and-interpretation)
- [Bounds, ownership and evidence](#bounds-ownership-and-evidence)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/astm.svg" width="28" height="28" alt="ASTM laboratory protocol">

`health-codec/clinical/cobas-c311` independently reads analyzer-to-host **New Mode v1.3** reports. It uses the shared [ASTM wire, receiver and application layers](ASTM.md), with no vendor runtime or mandatory dependency. It covers assay reports, QC, sample comments, result alarms, queries, photometric/ISE calibration and photometric absorbance data. Physical analyzer, cable, firmware, site and clinical acceptance remain pending.

The source is the Roche-authored **Host Interface Manual — New Mode, Version 1.3, May 2011**, publicly available from [this mirror](https://yoctobe.com/wp-content/uploads/2025/06/host-interface-manual-cobas-c-311.pdf). Its SHA256 is `17e584dd515eda16b9c7f571a84030fdfbcda68b5c3714a1bbb0ad1a6824633e`. This is a versioned profile, not a claim for newer c311 firmware, older protocol modes, other cobas models or all ASTM analyzers. Source PDF/prose are not redistributed. The original factual [field inventory](../../src/integrations/cobas-c311/fields.json) and [coverage evidence](../../evidence/coverage/cobas-c311-coverage.json) describe the boundary.

## Common report workflow

```js
import { createHealthApi } from 'health-codec/api';
import {
  cobasC311Device,
  cobasC311Results,
} from 'health-codec/clinical/cobas-c311';

// Host supplies a selected, owned AstmPort. This mode reads a sender-side mirror
// whose actual receiver already handles ACKs; it cannot acknowledge an analyzer.
const lab = createHealthApi({
  lab: cobasC311Device({
    source: {
      targetUserId: owner,
      connectionId: 'lab-mirror',
      deviceId: 'configured-c311',
      transport: 'serial',
    },
    mode: 'passive-tap',
    openPort: (signal) => openSelectedMirror(signal),
  }),
}).device('lab');
await lab.start({});
const report = await lab.getEvents();
if (report.status === 'ok') {
  for (const result of cobasC311Results(report.data.events)) {
    console.log(
      result.test.applicationCode,
      result.native.value.raw,
      result.native.units.raw,
    );
  }
  // Calibration/absorbance/query/unknown records are in this same typed tree.
  for (const record of report.data.events.records) {
    if (record.kind === 'absorbance')
      console.log(record.native.deltaAbsorbance.repetitions);
  }
  console.log(report.raw.rawMessage.raw, report.raw.frames);
}
await lab.disconnect();
```

`getEvents()` and `stream('events')` consume one complete H-through-L report at a time. Here `data.events` is the typed native report, rather than fabricated per-assay health events. Use one cursor to select every desired assay, QC, alarm and calibration record. The route does not provide a generic glucose getter, infer a patient owner, merge specimens, poll assays, filter reruns or discard blanks. Direct read/stats/close tools remain at `lab.api.connection()`; do not consume that cursor concurrently with common getters.

For application bytes already obtained from a trusted source, use `parseCobasC311Message(bytes)`. For an owned live port without common handles, use `connectCobasC311(options)` and `await connection.read()`. Native typed fields have JSDoc with one-based field positions and source notes. The parser keeps unknown extra fields in `record.fields` and original bytes in `record.raw` / `message.original.raw`.

## Direct receiver and serial configuration

```js
const connection = await connectCobasC311({
  source,
  openPort,
  mode: 'receiver',
  acceptFrame: async (frame, { signal, source }) => {
    // Explicit host implementation. Complete the required persistence/capacity
    // policy before returning true; propagate failures and observe cancellation.
    await appendToOwnedJournal(frame.raw, { signal, source });
    return true;
  },
});
const batch = await connection.read();
await connection.close();
```

Receiver mode writes only ENQ grants and frame ACK/NAK according to the host policy. It is demand-driven: a deployment must keep demanding reads and meet the actual analyzer's protocol timing. Frame acceptance precedes vendor application projection and **does not mean clinical or semantic acceptance**. No bundled durable journal, background ACK service, test-order sender, result-query sender, auto-rerun request, calibration control or cancellation engine is installed.

The audited manual B-2/PDF8 specifies RS-232C half-duplex, configurable 4800/9600/19200 baud, recommended 9600 with 8 data bits/no parity/1 stop bit. Supported configurations include 7-bit even/odd parity with 1 or 2 stop bits, and 8-bit no parity with 1 or 2 stop bits or even/odd parity with 1 stop bit. Match the analyzer and the actual cable/bridge configuration explicitly. The manual's cable pinout is separate; this library cannot select a safe physical cable. `health-codec/local/serial-port` supplies explicit UART options in browsers where Web Serial is available. Node's built-in TCP route can read a separately configured serial bridge; c311 is **not** claimed to have a native TCP interface.

The [Node registration example](../../../health-codec-node/examples/cobas-c311-devices.mjs) pins the mirror endpoint, source and passive mode in trusted host code. Start it through the existing `health-codec-node/server` module worker demo. Remote clients cannot replace its port, owner, mode or acceptance policy. No serial SDK is downloaded. The passive input must contain the analyzer's ENQ/frame/EOT bytes, not both sides of an arbitrary bidirectional capture and not just concatenated application text.

## Native data and interpretation

The generated discriminated record tree has **14 record kinds and 83 named fields**, including explicit unknown variants:

| Records | Content |
| --- | --- |
| H, L | Native sender/receiver, message meaning/mode, processing/version, termination |
| P, O | Birth date/sex/age; specimen ID, instrument specimen components, repeated ordered tests, action, priority, specimen and native times |
| R | Native test identifier, quantitative/qualitative components, unit text, abnormal flag, initial/rerun status, operator, pipetting time, module |
| C after O | Padded sample comments, source and category |
| C after R | Native numeric alarm payload; no automatic alarm dictionary normalization |
| Q | Requested sample/range/test/status, observable without sending a response |
| M-PCR | All standard absorbance/alarm/prozone components; SD, calibration alarm and optional reagent/calibrator details |
| M-ICR | Sodium/potassium/chloride calibration/data alarms and all eight native data components per ion |
| M-ABS | Reaction cell, duration, declared count, repeated cell blanks and delta-absorbance points |
| Unknown C/M/record | Raw bytes/fields retained; structural scope never guessed |

Important source-specific details:

- **R9 `F` means initial and `C` means rerun.** `cobasC311Results()` reports those as `run`, preserving the source field. These are not silently mapped to generic final/corrected meanings.
- **O12 `N` means patient and `Q` means control on uploads.** Host download `A`/`C`, O26 download `O` and H11 `TSDWN`/`RSREQ` are rejected by this receive-only profile. Unknown meanings remain native; header content is not device authentication or full conformance validation.
- R4 can contain a qualitative code alone, a quantitative string or qualitative-plus-measurement components. Six spaces can mean no result or overflow. Blank, zero, very large integers and decimal precision remain exact strings. No missing/normal/valid flag is invented.
- R3's fourth component uses **slash tokens** for application/dilution/pre-dilution; O5 uses another component layout and can repeat. Result helpers retain extra slash tokens/components and reject repeated R3 identifiers instead of choosing one. `test` strings retain their native escape encoding.
- O3 can be sample ID, a comment, QC name or lot according to configuration. Rack/sample IDs and P fields are not a globally unique patient identity or the authenticated host owner.
- Native times stay strings without timezone inference. Host `receivedTimeMs` records receipt of the frame completing L, not acquisition or verified UTC. Absorbance reaction minutes and point counts do not define a sample clock. No scale, optical-density calibration, concentration or sensor sample rate is inferred.
- PCR's detail fields retain all components even where table scalar annotations and examples disagree. ISE EMF/slope/concentration values stay native; no unit scaling is guessed.
- The detailed M tables define header scope, while the ABS syntax illustration places ABS after R/C. `parentRecordIndex` therefore stays header-scoped for M-ABS; proximity is not used to bind a waveform to an assay.
- The manual's data-alarm table contains a host-code collision/inconsistency around rows58/59. Alarm strings are retained; this profile does not fabricate an authoritative alarm mapping.
- The source specifies F/S/R/E escapes and discarding unknown escapes. This reader deliberately retains the original encoding, including unknown escapes, rather than destructively applying that rule. Opt-in external decoding is separate. Atellica's odd-hex extension is not applied here.

Recognized results require message-local P→O→R hierarchy. A new patient, query, M record or unknown non-null record clears stale specimen context. Supported comments attach only at the documented scope; unknown/mis-scoped comments remain raw and clear context. No partial report is returned on a structural failure. Null records are preserved. This is a bounded structural reader, not a full analyzer validation or laboratory rules engine.

## Bounds, ownership and evidence

Both c311 and Atellica use one `connectAstmMessages()` implementation. Its default whole-message deadline is 15s, maximum 5min; intermediate frames never renew it. Default frame text is 240 bytes plus 7 framing bytes. Default retained frame references4096 (maximum 65536), retained native bytes 8 MiB (maximum 32 MiB), record64 KiB/message4 MiB and 8192 records; see [ASTM](ASTM.md) for remaining limits. Native full frames can include neighboring reports and must not be treated as a patient-filtered export. Each returned frame has owned byte copies so a caller cannot overwrite an unread suffix.

Reads are exclusive, source/port ownership is shared across ASTM/vendor readers, cancellation closes acquisition, hot input yields periodically, and unresolved close quarantines the port. There is no read-ahead/background queue. Canonical `data/raw` and `health-codec/rpc/wire` v1 carry typed reports and native bytes over existing worker HTTP, with no second internal format or alias.

`tests/fixtures/cobas-c311-reference.py` independently creates five synthetic report categories and ten240-byte-bounded checksum frames using Python's standard library. Focused tests exercise every capture split, qualitative/blank/large values, all 57 absorbance points, calibration details, custom delimiters, raw unknowns, direction/scope rejection, owner leases, deadline/abort/close, retained-byte limits and mutation isolation. Strict consumer tests check concrete native hints and reject invented getters/setup overrides. The actual Node worker/TCP/authenticated-HTTP proof reads all five reports and is repeated after an isolated offline archive installation. No real patient data, physical analyzer, firmware or hospital acceptance is implied.
