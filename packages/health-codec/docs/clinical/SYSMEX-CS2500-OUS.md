# Sysmex CS-2500 out-of-US 3.02

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Select the profile explicitly](#select-the-profile-explicitly)
- [Native results and platelet views](#native-results-and-platelet-views)
- [Source and boundary](#source-and-boundary)
- [Verification](#verification)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/astm.svg" width="28" height="28" alt="ASTM laboratory protocol">

The selected OUS3.02 receive-only software profile is complete **3/3**: source and typed application codec, common/native feed, and resource/package audit. It shares the existing `health-codec/clinical/sysmex-cs2500` entry point and ASTM transport engine. [US/default and transport guide](SYSMEX-CS2500.md) · [profile facts](../../src/integrations/sysmex-cs2500/profiles/ous302.json) · [audit receipt](../../evidence/audits/sysmex-cs2500-ous-audit.json).

## Select the profile explicitly

```js
import { createHealthApi } from 'health-codec/api';
import {
  parseSysmexCs2500Message,
  sysmexCs2500Device,
  sysmexCs2500Results,
  sysmexCs2500PlateletResults,
} from 'health-codec/clinical/sysmex-cs2500';

const profile = 'sysmex-cs2500-ous-3.02-e1394-97';
const report = parseSysmexCs2500Message(applicationBytes, { profile });
const allResults = sysmexCs2500Results(report);
const plateletResults = sysmexCs2500PlateletResults(report);

const lab = createHealthApi({
  lab: sysmexCs2500Device({
    profile,
    source: {
      targetUserId: owner,
      connectionId: 'lis-feed',
      deviceId: 'configured-cs2500',
      transport: 'serial',
    },
    mode: 'passive-tap', // Authorized sender mirror; its receiver owns acknowledgments.
    openPort: (signal) => openSelectedPort(signal),
  }),
}).device('lab');
await lab.start({});

try {
  const reading = await lab.getEvents();
  if (reading.status === 'ok') {
    for (const item of sysmexCs2500PlateletResults(reading.data.events)) {
      console.log(item.kind, item.parameter, item.result.native.value.raw);
    }
  }
} finally {
  await lab.disconnect();
}
```

`applicationBytes`, `owner` and `openSelectedPort` are supplied by the host. Parsing consumes exactly one CR-terminated H…L application report. Feed setup uses the same authorized port, source attribution, cancellation and bounded read/cleanup options as the US guide. For direct serial or an accepted TCP connection, select receiver mode and provide the awaited `acceptFrame` policy. The IPU is the TCP client; the caller owns the listener. No new server, backend or device chooser is required by this profile.

Omitting `profile` still selects US3.01. The header carries `CS-2500` and `E1394-97`, which cannot identify region, revision or firmware. The full profile literal is a host assertion; short aliases and automatic profile selection are rejected. TypeScript requires explicit selection for OUS types. The common `getEvents()`, `stream('events')`, `disconnect()` and native `.api.connection().api.port()` keep the same handles and concrete port type. Native and common reads share one cursor; callbacks are awaited before another report is requested.

## Native results and platelet views

The source uses the same 125 named field mappings across ten record variants. Six OUS result-field hints add specific documentation for test identifiers, values, units, flags, status and completion times. Every original record, field, component, raw byte and unknown extension stays accessible. `sysmexCs2500Results()` includes ordinary coagulation/DOAC/ratio results, unknown assays and platelet records without coercion or global assay mapping.

`sysmexCs2500PlateletResults()` returns flat discriminated views alongside those native results:

- `evaluation`: eleven documented labels, with literal reference metadata below.
- `unknown-evaluation`: future `~` labels, retaining their unedited output.
- `maximum`: a documented default code **and** name must match.
- `curve-reference`: `Platelet` or `Superimpose`, preserving the exact raw escaped path.

Each view points to its original `result.native` and record indices. Repeated codes and SetIDs are retained; there is no grouping, deduplication, interpolation or calculation. Reference units and display formats describe source tables; actual native values, units, status and times remain authoritative.

| Evaluation parameter | Reference unit | Native display format |
| --- | --- | --- |
| `~Abs PPP` | mOD | ` #####` |
| `~Abs PRP_s` | mOD | ` #####` |
| `~Max` | % | `####.#` |
| `~Fin` | % | `####.#` |
| `~Lag Phase` | sec | `####.#` |
| `~AUC` | %*sec | `######` |
| `~VMax` | %/sec | ` #####` |
| `~VMax Time` | sec | `  ####` |
| `~VMax Angle` | deg | `###.##` |
| `~APAL` | none | `  ##.#` |
| `~CPAL` | none | `  ##.#` |

Formats have width six; `-` masks replace numeric digits without removing padding or decimal position. `~APAL`/`~CPAL` may omit the test code and use calculation time in R13; other evaluation records use measurement completion time. The source marks evaluation R7/R9 unused; unexpected values are retained rather than discarded. Source result-type values `9`/`A` remain native.

The 29 maximum-aggregation references are ADP/ADP2–5 (671–675), APAL-1/APAL-10 (676–677), Epi/Epi2–5 (681–685), Col/Col2–5 (701–705), CPAL-1/CPAL-5 (706–707), Ris/Ris2–5 (711–715), and Ara/Ara2–5 (721–725). Names include the native `%` suffix; units are `%`, format `####.#`. These defaults do not identify a remapped assay or establish device capabilities. Unmatched records remain in the generic results.

`Platelet` carries measurement-completion time; code-less `Superimpose` carries image-creation time. Neither time is converted to UTC or replaced by host receipt time. PNG references are not images or waveform samples: this library does not fetch files, access shares or decode curves. Generic CSV/other references also remain native. Earlier absorbance codes 531–582 are not output after software01-70 according to this source; any received records remain unedited without a earlier decoder.

## Source and boundary

Primary source: Sysmex, **CS-2500 ASTM Host Interface Specifications for out of US**, Revision3.02, November 18, 2020, [manufacturer-hosted document](https://doclib.siemens-healthineers.com/rest/v1/view?document-id=777341). The 74-page, 1,078,699-byte PDF has SHA256 `3045e208db72661c96ea6a236d294e213482355016dbdbb4c9def3ef049b08b0`. Only factual mappings and original implementation are packaged; the PDF and vendor software are not redistributed.

Transport and settings: pp13–15/62; record tables: pp22–46; platelet evaluation tables15–17: pp37–38; default platelet references: pp65–66; output/calibration notes: pp73–74. CR after every record and explicitly configured ISO-8859-1 are the selected contract. Serial settings must match the site; 9600/8N1 is one documented choice. Maximum frame text is 63,993 bytes plus seven framing bytes. Earlier E1394-95, no-CR streams, other encodings, CN profiles and unspecified software versions require separate work.

Platelet host orders are unsupported by this source. Output depends on IPU evaluation/reaction-curve settings; the library does not alter them. CAL/LOT views reuse the native schema; unexpected comments are retained even where platelet/formula results normally omit them. No ordering, re-analysis, calibration control, clinical interpretation or native acquisition-stop acknowledgment is inferred.

## Verification

Focused receipts cover 117 core and 24 Node tests, strict consumer/native-port types, an actual browser module worker, authenticated HTTP over a worker-owned accepted TCP feed, and fresh offline core-only/core+Node installs. A 4,097-report OUS window covers 73,746 native frames in 257 host reads, preserves the host wire-event index 81,938, requires no extra read and releases scratch storage after close. Synthetic vectors include all eleven evaluations, all 29 code/name pairs, code-less levels, masks, repeated identifiers, unknown labels, raw image references and arbitrary byte fragmentation.

`scripts/reference-cs2500-ous.py` independently matches all 29 default rows and eleven evaluation units against PDF coordinates and verifies the source hash/page count. Its caller-supplied PyMuPDF dependency is development-only. `scripts/check-sysmex-cs2500-ous.mjs` checks shipped source/type/profile/audit pointers and synchronized queue state. These receipts establish the selected software boundary. Physical matching firmware, UART/cable/network configuration and site acceptance remain priority 1, last.
