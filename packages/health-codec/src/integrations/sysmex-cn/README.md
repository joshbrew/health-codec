# Sysmex CN-series9.03 typed ASTM reports

<!-- generated overview -->

[Driver directory](../README.md#clinical-and-laboratory) · [Guide](../../../docs/clinical/SYSMEX-CN.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected CN9.03 analyzer reports via serial/TCP receiver**

Four model labels, native/QC/image fields and worker/HTTP source checks. Actual firmware/region/site acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### App-supplied data · `sysmexCnDevice`

#### Setup

Supply `input` when creating the driver. See the [driver guide](../../../docs/clinical/SYSMEX-CN.md) for the accepted values. Pass the [connection or input settings](../../../docs/clinical/SYSMEX-CN.md) as `setup` (`SysmexCnSetup`).

`input` uses `SysmexCnOptions { source, mode, model }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { sysmexCnDevice } from 'health-codec/clinical/sysmex-cn';

const sensor = sysmexCnDevice(input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEvents();

  if (result.status === 'ok') {
    console.log(result.data.events);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `sysmexCnDevice` |
| --- | --- |
| Read once | `getEvents()` |
| Stream names | `events` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close`, `stats` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `records`, `profile`, `model`, `original` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.records, data?.profile);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('events')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 4) {
      await saveBatch(pending.splice(0));
    }
    if (++count === 10) break;
  }
} finally {
  if (pending.length) await saveBatch(pending.splice(0));
}
~~~

#### Handle events and stops

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
  onData(data, reading) {
    console.log(reading.receivedTimeMs, data);
    return ++count < 10;
  },
  onError(error) {
    console.error(error);
  },
  onStop(end) {
    console.log(end.reason);
  },
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

<img src="../../../assets/icons/astm.svg" width="28" height="28" alt="ASTM laboratory protocol">

Owned [route manifest](integration.json) · [source and usage guide](../../../docs/clinical/SYSMEX-CN.md).

Selected CN9.03 analyzer-to-host **software3/3 complete**:source/typed application codec and [owned common/native feed and result-reference views](../../../docs/clinical/SYSMEX-CN-FEED.md). The host explicitly selects CN-3000, CN-6000, CN-3500 or CN-6500; the header must match. Typed native fields and flat result/CAL/LOT/QC views preserve exact bytes, padding, masks, units, unknowns and unzoned source times. No transport or backend opens during import/parsing.

`fields.json` owns 130 factual field mappings across eleven variants. `models.ts` and `field-map.ts` are generated by `scripts/generate-sysmex-cn-types.mjs`. `parser.ts` owns CN direction/model/hierarchy checks using the canonical ASTM application parser. `results.ts` selects native results and comment repetitions without merging assays or reports. CN's LOT format is plain lots; QC has repeated control entries; CAL includes native dates/calibrator lots. The CS-2500 runtime is not imported.

`client.ts`/`device.ts` bind the canonical ASTM receiver and common pull handles;`views.ts`/generated `reference.ts` use factual `references.json`. Native `.api` retains concrete ports/sockets. [Final resource/package/model/long-window audit](../../../docs/clinical/SYSMEX-CN-AUDIT.md) complete. No all-revision, physical firmware or site acceptance claim. Physical/account verification stays priority1,last.

<!-- generated driver guide -->

## Sysmex CN-series laboratory reports

<img src="../../../assets/icons/astm.svg" width="28" height="28" alt="ASTM laboratory protocol">

**Selected CN9.03 software contract: 3/3 complete**, covering source/typed application codec and [owned common/native feed plus result references](../../../docs/clinical/SYSMEX-CN-FEED.md). Import `health-codec/clinical/sysmex-cn`. [Owned folder](README.md) · [field inventory](fields.json) · [audit](../../../evidence/audits/sysmex-cn-audit.json) · [shared ASTM tools](../../../docs/clinical/ASTM.md). [Final model/resource audit](../../../docs/clinical/SYSMEX-CN-AUDIT.md) is complete;physical/site acceptance remains deferred.

## Decode one report

```js
import {
  parseSysmexCnMessage,
  sysmexCnResults,
  sysmexCnComments,
} from 'health-codec/clinical/sysmex-cn';

const report = parseSysmexCnMessage(applicationBytes, { model: 'CN-6500' });
for (const result of sysmexCnResults(report)) {
  console.log(result.model, result.sampleKind, result.test.code);
  console.log(result.native.value.raw, result.native.units.raw);
  console.log(result.native.abnormalFlags.repetitions);
  console.log(result.native.completedTime.raw);
}
for (const comment of sysmexCnComments(report)) {
  if (comment.kind === 'quality-control') {
    console.log(comment.analyzedTime, comment.controlLot);
  }
}
console.log(report.original.raw); // Complete checked H…L byte snapshot.
```

Supply exactly one analyzer-to-host application message with CR after every record. Decode ENQ/STX/checksum/EOT framing with the shared ASTM tools before passing application bytes. The source must use the selected fixed `|`, backslash, `^`, `&` delimiters and host-configured ISO-8859-1 text. Incoming host orders have different O3/O5 meanings and are rejected. Lowercase H/L, outside padding, incomplete reports, mismatched model labels and other ASTM version labels are rejected.

The required `model` is one of `CN-3000`, `CN-6000`, `CN-3500`, `CN-6500`; its exact literal is retained in the output type. The header must agree, but that does not authenticate hardware or detect document revision, software firmware or destination region. The fixed output profile is `sysmex-cn-9.03-e1394-97`. Other revisions/encodings and manufacturer-specific exporters need separate contracts. No connection, chooser, server, ACK, order or SDK loads during import or parsing.

## Native output contract

The inventory has **130 named field mappings across eleven variants**. Every known native field is an `AstmField`, retaining its raw lexical value, repetitions, components and absent/empty/null state. Each typed record also holds the original `AstmRecord`; the message holds all original bytes. Unexpected fields, unknown records and comments remain accessible through these native objects. The generated JSDoc names the field position and selected CN-specific meaning.

| Record variant | Named fields | CN source PDF pages |
| --- | --- | --- |
| Header | 14 | 25–26 |
| Patient | 35 | 27–28 |
| Inquiry | 13 | 29–34 |
| Order | 31 | 35–43 |
| Result | 14 | 44–74 |
| Termination | 3 | 81 |
| CAL, LOT, QC, unknown comment | 5 each | 75–81 |
| Unknown record | 0 named; original retained | 21 |

`sysmexCnResults()` selects every R record in source order. Its structural patient/order/record indices refer only to this message. O12 `N`/`Q` gives `sample`/`quality-control`; other values give `uninterpreted`. Source identifiers never establish account ownership. R3 components provide native code, parameter, dilution ratio, result type, extended request/result, reflex request, replication and extra components. Repeated R3 identifiers remain visible natively, but the flat selector rejects ambiguity rather than choosing a value.

Numeric data stays text. Ordinary coagulation values, masks (`*`, `/`, `+`, `-`, `X`), blank units, large immuno counts/concentrations, HIL values and unknown outputs are not trimmed, rounded, converted or restricted to the ordinary six-character display width. Configurable codes and names are not global assay identifiers. CN-6500/CN-3500 immuno outputs distinguish count/concentration; other models are not assigned those capabilities automatically. Source status is not a clinical validation assertion.

CN-specific details retained in hints and native fields include:

- P5 uses the source patient ID; fields after P2 are normally unused on QC reports.
- O4 may include sampling mode and a four-digit sample sequence. QC/overlay output may omit sequence values. Leading spaces and zeros remain.
- Q11 may carry `P` platelet or `C` immediate cross-mixing inquiry; Q13 may carry `N` first measurement or `C` re-analysis. Settings affect output; nothing is executed.
- R13 may be blank on partial `S` output. Other records use measurement completion, calculation (`~APAL`/`~CPAL`), image creation (`Superimpose`) or graph-MDA validation time. These are unzoned native times, never replaced with receipt time or converted to UTC.

## CAL, LOT and QC comments

CN permits CAL → LOT → QC after results, with conditional omissions. `sysmexCnComments()` returns one entry per native repetition, without joining, deduplicating or carrying comments across reports. Classification requires `I` source/format, a known homogeneous text tag and a preceding result/order context. Mixed/unknown comments stay native and form a scope barrier; unknown records cannot cause following results to inherit an earlier specimen context.

| Kind | Native C4 components | Structural parent |
| --- | --- | --- |
| `calibration` | CAL, calculated parameter code, standard-curve date, calibration ID, calibrator LOT | Preceding result |
| `reagent-lots` | LOT, assay-group code, up to five **plain LOT values** | Order |
| `quality-control` | QC, assay-group code, latest QC time, control name (unused), control LOT; repeated controls separated by backslash | Order |

Empty slots and extra components remain. Reagent lots are not name/lot pairs. Immuno transmission order can describe the R1R2R3/R4R5 reagents. QC controls may repeat, and native data is preserved even if the source calls a field unused. Parent indices express source hierarchy, not an inferred relationship to every calculated assay.

## Live feed and remaining work

The [step2 guide](../../../docs/clinical/SYSMEX-CN-FEED.md) covers common/native setup and callbacks,serial/accepted TCP,worker HTTP,146default code/name references,twenty platelet evaluations,MDA/cross-mixing and raw image references. All use the same original report. The [final model/resource audit](../../../docs/clinical/SYSMEX-CN-AUDIT.md) is complete;physical matching firmware and site acceptance remain priority1,last. No host ordering,re-analysis,dilution/IPU setting writes,calibration control,file acquisition,curve samples or clinical interpretation is implemented.

## Source and checks

Primary source: Sysmex, **CN-6000/CN-3000, CN-6500/CN-3500 ASTM Host Interface Specifications**, Revision9.03, revision-history date December8,2025, [manufacturer-hosted document](https://doclib.siemens-healthineers.com/rest/v1/view?document-id=1178778). The 171-page, 6,491,889-byte PDF SHA256 is `57675720a29025d367a4296998fd8c429bd4974e63d5c1960fe52279b74f904f`. Many tables are scanned; source checks included visual table review rather than assuming blank extraction meant absent content. The manufacturer PDF and vendor software are not redistributed. The owned JSON contains factual field positions and original documentation, independently generated into types.

The source specifies serial/Ethernet, ASTM E1381-02 framing and E1394-97 presentation. For TCP the IPU is the client and LIS host the server (PDF17/157). Serial parameters include selectable rates and UART formats (PDF16). The [common/native feed](../../../docs/clinical/SYSMEX-CN-FEED.md) implements the selected receive lifecycle using these source facts; parsing alone does not open a connection or acknowledge frames.

Step1 verification: **16 new tests plus 117 focused ASTM/CS/Atellica/cobas regressions**, strict literal-model/native-output consumer types, an actual browser module worker and a fresh offline core-only install. An independent Python byte generator supplies 128 vectors covering every high ISO-8859-1 octet, four selected models, 256 repeated QC controls and 44,122 exact application bytes. Browser bundle checks include only CN and canonical ASTM code; no other device/transport/backend runtime. These checks establish the declared software boundary, not all-model/firmware or physical compatibility.
