# Sysmex CN-series laboratory reports

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [Sysmex CN-series9.03 typed ASTM reports](../../src/integrations/sysmex-cn/README.md)

**External resources** · [Analyzer manual](https://doclib.siemens-healthineers.com/rest/v1/view?document-id=1178778)

<details>
<summary>On this page</summary>

- [Decode one report](#decode-one-report)
- [Native output contract](#native-output-contract)
- [CAL, LOT and QC comments](#cal-lot-and-qc-comments)
- [Live feed and remaining work](#live-feed-and-remaining-work)
- [Source and checks](#source-and-checks)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/astm.svg" width="28" height="28" alt="ASTM laboratory protocol">

**Selected CN9.03 software contract: 3/3 complete**, covering source/typed application codec and [owned common/native feed plus result references](SYSMEX-CN-FEED.md). Import `health-codec/clinical/sysmex-cn`. [Owned folder](../../src/integrations/sysmex-cn/README.md) · [field inventory](../../src/integrations/sysmex-cn/fields.json) · [audit](../../evidence/audits/sysmex-cn-audit.json) · [shared ASTM tools](ASTM.md). [Final model/resource audit](SYSMEX-CN-AUDIT.md) is complete; physical/site acceptance remains deferred.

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

The [step 2 guide](SYSMEX-CN-FEED.md) covers common/native setup and callbacks, serial/accepted TCP, worker HTTP, 146default code/name references, twenty platelet evaluations, MDA/cross-mixing and raw image references. All use the same original report. The [final model/resource audit](SYSMEX-CN-AUDIT.md) is complete; physical matching firmware and site acceptance remain priority 1, last. No host ordering, re-analysis, dilution/IPU setting writes, calibration control, file acquisition, curve samples or clinical interpretation is implemented.

## Source and checks

Primary source: Sysmex, **CN-6000/CN-3000, CN-6500/CN-3500 ASTM Host Interface Specifications**, Revision9.03, revision-history date December 8, 2025, [manufacturer-hosted document](https://doclib.siemens-healthineers.com/rest/v1/view?document-id=1178778). The 171-page, 6,491,889-byte PDF SHA256 is `57675720a29025d367a4296998fd8c429bd4974e63d5c1960fe52279b74f904f`. Many tables are scanned; source checks included visual table review rather than assuming blank extraction meant absent content. The manufacturer PDF and vendor software are not redistributed. The owned JSON contains factual field positions and original documentation, independently generated into types.

The source specifies serial/Ethernet, ASTM E1381-02 framing and E1394-97 presentation. For TCP the IPU is the client and LIS host the server (PDF17/157). Serial parameters include selectable rates and UART formats (PDF16). The [common/native feed](SYSMEX-CN-FEED.md) implements the selected receive lifecycle using these source facts; parsing alone does not open a connection or acknowledge frames.

Step 1 verification: **16 new tests plus 117 focused ASTM/CS/Atellica/cobas regressions**, strict literal-model/native-output consumer types, an actual browser module worker and a fresh offline core-only install. An independent Python byte generator supplies 128 vectors covering every high ISO-8859-1 octet, four selected models, 256 repeated QC controls and 44,122 exact application bytes. Browser bundle checks include only CN and canonical ASTM code; no other device/transport/backend runtime. These checks establish the declared software boundary, not all-model/firmware or physical compatibility.
