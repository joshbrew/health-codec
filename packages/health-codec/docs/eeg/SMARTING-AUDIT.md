# SMARTING selected direct baseline

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [mBrainTrain SMARTING host-pinned numeric/marker LSL and canonical recordings](../../src/integrations/smarting/README.md)

**External resources** · [SMARTING product page](https://mbraintrain.com/smarting-s/)

<details>
<summary>On this page</summary>

- [Implemented access](#implemented-access)
- [Metadata correction](#metadata-correction)
- [Current model review](#current-model-review)
- [Control, export and access dispositions](#control-export-and-access-dispositions)
- [Resources, threading and evidence](#resources-threading-and-evidence)

</details>
<!-- end guide navigation -->

The selected direct baseline is complete, **3/3 steps**: numeric LSL with explicit
EEG/motion mapping; opaque marker inlets and canonical recording interoperability;
and this final model, source, control and resource audit. These are concrete data
routes. Direct SDK/radio control and vendor-specific stored status/loss schemas
remain requirements listed below; no hardware acceptance is implied.

## Implemented access

| Route | Canonical access | Exact scope |
| --- | --- | --- |
| Observed numeric LSL | `smartingLslSourceDevice` / Node `smartingLslDevice` | Host-pinned actual UID/source/name/type/rate/rows; Float32/Float64; literal EEG and gyro/accelerometer/magnetometer selections; all extra rows available through raw and `getProfile()`. |
| Observed marker LSL | `smartingLslMarkerSourceDevice` / Node `smartingLslMarkerDevice` | Single irregular `Markers` row. Opaque string codes follow the vendor's functional example; Int32 is explicit interoperability. `getEvents()` retains empty/zero/held/Unicode/NUL codes and source times. |
| Standard BDF | Existing `openEdf` / `edfDevice` with `format: 'bdf'` | Exact host index/label mapping, signed 24 counts/all native rows/header metadata and optional file-defined calibration; standard TAL text, finite cursor and owned cleanup. No guessed vendor status masks. |
| Standard XDF | Existing `readXdf` / recording worker | Typed native stream chunks, original XML, missing-timestamp masks, independent clock observations, unknown chunks and completeness evidence. No duplicate brand parser, reconstructed times or automatic synchronization. |

The two SMARTING factories share `health-codec/local/smarting`; the two Node
factories share `health-codec-node/smarting`. The file routes use existing
`health-codec/files/edf`, `files/edf-device` and `files/xdf` entries. All expected
I/O types and examples are documented in [SMARTING.md](SMARTING.md) and
[markers/recordings](SMARTING-MARKERS-RECORDINGS.md). Native tools stay under
`.api.connection()` with the concrete supplied inlet type. No aliases or extra
application wire format are introduced.

## Metadata correction

The native LSL reader accepts channel `name` when `label` is absent. The final
review found that SMARTING's original checks did not compare that fallback field
with the pinned row label. Both numeric and marker adapters now recognize and
check `name`-only metadata. Contradictory/duplicate names fail before data pulls;
the owned inlet is closed. An explicit label takes precedence when both exist,
matching the native reader. Original XML retains both fields and unknown metadata.
No row name is used to infer physiology or a device model.

Explicit empty/malformed known declarations remain rejected by the strict XML
profile. Absent channel metadata can still use explicit observed native fallback
pins. The selected profile is deliberately stricter than accepting arbitrary LSL
XML: namespace/attribute/entity and known-field ambiguity checks remain in place.

## Current model review

These are vendor product descriptions, **not accepted device profiles**. The API
does not turn them into default channel counts, montage, units, stream encoding,
sample rates, clock corrections, sensor orientation or control commands.

| Family | Public capability relevant to route selection | Boundary |
| --- | --- | --- |
| Classic SMARTING | Separate classic Windows streamer/SDK listings and classic support FAQs. | No current classic SDK ABI, exact serial frame or universally valid montage is inferred. |
| [SMARTING S](https://mbraintrain.com/smarting-s/) | 16 EEG channels, 250/500 Hz and accelerometer; PC workflow. | Bluetooth version/product count does not specify protocol bytes or current outlet metadata. |
| [PRO](https://mbraintrain.com/smarting-pro-32/) | 32-channel line; advertised wireless rates up to 1000 Hz and on-device rates up to 2000 Hz; motion and configurable acquisition modes. | On-device and wireless rates are distinct. Actual active rows/ExG mode and publisher processing need observed declarations. |
| [PRO X](https://mbraintrain.com/smarting-pro-x/) | 64-channel line; wireless up to 1000 Hz and on-device up to 4000 Hz, including configurable bipolar rows and motion. | Do not add eight extra EEG channels to the advertised total or assume identical raw/cleaned outlets. |
| [Smartfones](https://mbraintrain.com/smartfones-eeg-headset/) | 11 EEG positions, used with compatible S/PRO/PRO X amplifiers. | Headgear is not a separate Bluetooth/SDK device or automatically observed eleven-row outlet. |
| [Spectra](https://mbraintrain.com/smarting-spectra-hyperscanning/) | Multi-person system; page describes a 16-channel platform and software use with PRO/PRO X. | Product name does not select one width, publisher schema or common source clock. Each actual outlet and participant attribution remains explicit. |

The API retains every native row even when no common getter is mapped to it.
Additional bipolar/ExG physiology, impedance, battery and quality meanings are
not inferred from channel names or product pages. Unsupported common projections
do not remove access to those raw/profile rows.

## Control, export and access dispositions

| Area | Current disposition and requirement |
| --- | --- |
| Direct SDK/CLI | Access required: exact authorized headers/runtime version, architecture, callbacks, error and lifetime/threading contracts. Public SDK listing/email form is not an ABI. No placeholder success or bundled SDK. |
| Serial/Bluetooth hardware protocol | Specification required: exact frames, counters, CRC, layouts, commands and ownership. COM pairing and Bluetooth product descriptions do not supply these bytes. |
| UDP/TTL/UTC triggering | Specification required for command/payload/time semantics before adding a sender or decoder. No default port, packet encoding, trigger width or UTC mapping is guessed. LSL marker reception is independently implemented. |
| Device/SD transfer and configuration | Actual host-owned files can use canonical standard readers. No remote disk selection, formatting, storage-management or acquisition-control command is added. |
| BDF status/loss and native file variations | Exact model/version schema and fixtures required. Standard counts, TAL text, headers and rows remain accessible without interpreting undocumented status words. |
| XDF/EDF conversion | Existing import is separate from conversion. No lossless converter or recovery of lost precision/marker timing is claimed. |
| Clock/loss/processing | Original clocks, repeats and queue evidence stay native. No UTC, synchronization, exact loss, interpolation, fill mask, ASR state or source filter reversal is invented. |

The [vendor download page](https://mbraintrain.com/download/) still exposes SDK
email and detailed-guide role checks. No form was submitted, account invented,
private download accessed or vendor code/recording redistributed. Public workflow
pages are useful scope evidence; a missing exact contract remains explicit rather
than being filled with a synthetic SDK or guessed protocol implementation.

The vendor's [data-loss guidance](https://support.mbraintrain.com/faq/data-loss-monitoring)
describes Android repeated-last-sample behavior and app counters. Flatlines or
repeated codes alone do not establish which samples were filled or how many were
lost. Its [format guidance](https://support.mbraintrain.com/faq/file-format-data-storage)
supports BDF/XDF selection without defining every stored status/clock field.

## Resources, threading and evidence

Construction/import stays inert. Explicit Node starts reuse one existing optional
isolated liblsl host per selected outlet. The core adapter can run in a browser
worker or use an explicitly supplied gateway. Existing async bulk I/O, shared
profile snapshots and pull/abort/late-ready/cleanup owners remain canonical.
There is no new global poller, sample history, backend, SDK download/install hook
or per-sample worker message. The authenticated acquisition worker and HTTP/socket
handles keep canonical health wire v1.

Defaults/maxima remain documented in the route guides: all native rows count
toward sample/value and retained backing/output limits; strings and marker-event
caps fail visibly instead of truncating. LSL processes/FFI and format readers have
their own explicit bounds. Caller-retained history and OS/native buffers are
outside JavaScript output caps; this is not a total-heap or hard-real-time guarantee.
Closing an inlet/file does not claim the remote device stopped acquiring.

The final focused pass records **39 checks**: 28 core including two new metadata
regressions and two standard-file checks, four Node/server checks, four actual
liblsl C outlet/inlet formats using `name`-only channels, one real browser worker,
one actual offline core/Node install and one source/route audit. Strict core/Node
consumers and package/catalog/credential checks pass. Earlier 97-check numeric
and 36-check marker/recording increments retain their original historical evidence.
All native sources and standard files are synthetic; no physical headset or
vendor SDK/recording was used.

The selected baseline is complete. Remaining SDK/radio/UDP/status specifications
and actual model/runtime/OS/firmware, metadata, units/calibration, processing,
source clocks/loss and sustained throughput acceptance stay explicit under
priority 1, last. Priority 6 advances to **ProComp**, then HeartMath.
