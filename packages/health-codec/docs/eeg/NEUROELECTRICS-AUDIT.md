# Neuroelectrics selected direct baseline

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [Neuroelectrics Enobio / Starstim EASY, NEDF, NIC TCP and LSL](../../src/integrations/neuroelectrics/README.md)

**External resources** · [Neuroelectrics products](https://www.neuroelectrics.com/product-page-1/sdk)

<details>
<summary>On this page</summary>

- [Choose a route](#choose-a-route)
- [Control and SDK scope](#control-and-sdk-scope)
- [Export and file scope](#export-and-file-scope)
- [Models, clocks and resources](#models-clocks-and-resources)
- [Evidence and follow-ups](#evidence-and-follow-ups)

</details>
<!-- end guide navigation -->

The selected direct baseline is complete, **3/3 steps**: NIC TCP acquisition and
granted marker writes; exact historical NIC LSL offerings and selected NEDF
recordings; and this final source, control, export, model and resource audit.
This covers the implemented routes below. It does not mean every Neuroelectrics
product, SDK method or file variant is implemented or physically accepted.

## Choose a route

| Data source | Core entry / Node entry | Common access and native data |
| --- | --- | --- |
| EASY/INFO recording | `health-codec/local/neuroelectrics` | `neuroelectricsDevice`: EEG, events and explicit optional motion. All original columns, numeric lexemes, INFO fields and source Unix-ms clocks. `.api.readEasy`, `.api.readInfo` and batch projections are pure native tools. Each getter reopens the first batch; streams replay to EOF. |
| Running NIC TCP data server | `health-codec/local/neuroelectrics/tcp` / `health-codec-node/neuroelectrics/tcp` | `neuroelectricsTcpSourceDevice` / `neuroelectricsTcpDevice`: shared continuous EEG/events cursor, exact signed Int32 nV rows and frame bytes. `.api.connection()` exposes native reads, diagnostics, close and `writeMarker` only when explicitly granted. No NIC control connection is opened. |
| Exact NIC LSL outlet | `health-codec/local/neuroelectrics/lsl` / `health-codec-node/neuroelectrics/lsl` | `neuroelectricsLslSourceDevice` / `neuroelectricsLslDevice`: one getter matching the selected kind, EEG/accelerometer/events/profile. `.api.connection()` keeps the native inlet accessible. Original Float32/Int32 values, Float64 timestamps, descriptor and bounded original XML. |
| Selected NEDF recording | `health-codec/files/neuroelectrics-nedf` / `health-codec-node/neuroelectrics/nedf` | `neuroelectricsNedfDevice` / `neuroelectricsNedfFileDevice`: shared finite EEG/events/explicit optional motion cursor; `.api.connection()` also gives native header and raw recorded stimulation tracks. Original Int32/Int16/Uint32 words, padded header and counted positions. |
| NIC EDF export | Existing `health-codec/files/edf` | Use the separate generic reader with the file's own calibration, prefilter and clock declarations. This is not a lossless NEDF-to-EDF conversion. |

All definitions plug into the existing `createHealthApi` object tree. Select only
the entries and devices the application needs. No combined backend or new RPC
format is introduced. The existing acquisition worker can host the Node routes
through authenticated HTTP/socket handles using canonical health wire v1.
Host-selected endpoints, paths, source identities, layout and calibration remain
host configuration. Remote setup does not choose arbitrary targets or load an SDK.

See the complete expected I/O, examples and limits in
[EASY/INFO](NEUROELECTRICS.md), [TCP](NEUROELECTRICS-TCP.md),
[LSL](NEUROELECTRICS-LSL.md) and [NEDF](NEUROELECTRICS-NEDF.md).

## Control and SDK scope

The [current SDK page](https://www.neuroelectrics.com/product-page-1/sdk) offers
the Enobio WiFi C libraries, CLI, documentation and examples by request. It is
not an ABI specification. The same page has conflicting platform descriptions:
its prose mentions Windows/Linux and 32-bit support, while its compatibility
list names Windows 11 and recent macOS. No platform ABI is inferred from either.
Direct SDK loading requires the exact authorized headers, library/runtime version,
architecture, callback ownership and error/cleanup contracts. No guessed FFI
bindings, SDK downloads, install hooks or placeholder successful calls are shipped.

[MatNIC2](https://www.neuroelectrics.com/matnic2) describes Free/Pro MATLAB control
of NIC2. The current vendor
[OCS guide](https://supportne.freshdesk.com/support/solutions/articles/35000319273-online-change-of-stimulation-ocs-for-tacs-using-matnic-pro)
provides MATLAB-level connect/setup, protocol load/start, status, online parameter
changes, abort and disconnect calls. It does not supply their TCP opcodes,
message framing, response payload schemas, handshake or full `deviceSettings`
shape. A MATLAB return value is not evidence of applied hardware state; the
guide describes requests that NIC can ignore without a returned error.

The search-indexed 2021 MatNIC manual URL returned **HTTP 404** during this review.
Search excerpts describe MATLAB functions and some earlier statuses; they do not
provide a reviewed, complete wire contract. These are specification-required
follow-ups, not implemented controls. A current authorized toolkit or a versioned
public wire specification and fixtures would allow independent implementation.
No control-port status parser, protocol/template loader, recording start/stop,
stimulation command or command retry is exposed by the current data adapters.
TCP marker writes use the separately documented data-port contract only.

No direct SDK logs, battery, impedance or command getter is claimed. LSL quality
is a native quality stream, not a translated impedance measurement. Existing
generic HTTP/socket infrastructure can carry a future reviewed adapter without
adding another backend or application wire format.

## Export and file scope

The vendor's [format guide](https://supportne.freshdesk.com/support/solutions/articles/35000294937-nic2-data-formats)
distinguishes native EASY/NEDF from postprocessed 16-bit EDF export. Its EDF
description includes a 0.1 Hz high-pass filter on EEG and possible clipping;
accelerometer channels are treated separately. Preserve those source header
claims. No inverse filtering, regained bit depth or raw-data equivalence is claimed.

| Format/mode | Disposition |
| --- | --- |
| EASY/INFO | Implemented finite import; explicit supplied layout, all original fields retained. |
| NEDF 1.2 flat EEG / 1.4 EEG at 500 Hz | Implemented, including 1.4 motion and combined EEG/stimulation logs. Raw ADC counts are separate from optional caller-supplied calibration. |
| NEDF stimulation-only 1.4 | Present in pinned public NEPy source, but not implemented in this selected EEG baseline. This is a deliberate mode exclusion, not an access gate. It needs a separate non-EEG capability/clock contract and fixtures before admission. |
| NEDF 1.3, additional sensors, other rates/encodings | Not implemented. Exact variant framing and fixtures need review; a header declaration alone cannot determine a new byte layout. |
| Compressed input | Existing explicit bounded container decoding may be supplied by the host. The NEDF reader does not guess compression from an extension or decompress implicitly. |
| SDEEG/Holter SD recording | Specification-required. Public overview identifies the format but supplies no exact byte decoder. Do not route it through NEDF based on an extension. |
| NIC EDF output | Separate generic EDF reader; preserve preprocessing/calibration/precision metadata. |
| Vendor protocol/template/log/export automation | Specification-required for control schemas. No vendor-native writer or automatic NIC conversion is claimed. Applications can persist existing canonical raw/common responses through the existing wire. |

The [pinned format audit](../../evidence/audits/neuroelectrics-format-audit.json) and
[NEDF audit](../../evidence/audits/neuroelectrics-nedf-audit.json) retain source hashes and byte facts.
No vendor code, recording or manual is redistributed in the package.

## Models, clocks and resources

Vendor product listings identify Enobio 8/20/32 and Starstim 8/20/32. These names
are not discovery results or a promise that every NIC/firmware generation emits
the selected historical profiles. Select the actual channel layout or observed
LSL descriptor. Starstim tES is not assumed to supply EEG; clinical Dx/Eos,
discontinued Home products and EEG/fNIRS combinations are not automatically
covered by a research EEG route. Their exact route/model acceptance remains explicit.

Raw clocks remain different: EASY source Unix claims, TCP local counted samples,
LSL uncorrected source timestamps and NEDF counted file positions/header start.
No shared clock or cross-route synchronization is inferred. TCP clock IDs now
include the full user/connection/device tuple, encoded without separator ambiguity.
Choose a fresh `connectionId` when restarting a counted acquisition. A data socket
or local transport write does not prove source acquisition, device stop or marker
recording. Existing close receipts preserve that distinction.

The final review reuses existing bounds: EASY incremental row/chunk/batch budgets;
TCP one bounded byte owner and bulk decoder; one optional existing liblsl process
per explicitly started outlet; NEDF lazy ranges and one finite owned cursor. No
idle polling, per-sample worker message, global backend, SDK service or second
decoded history queue is added. Async Node I/O and bulk decoding can run in the
existing acquisition worker. Caller-retained history and OS/native buffers are
outside JavaScript output budgets; no total-heap guarantee is claimed.

## Evidence and follow-ups

The final focused pass covers **66 core + 13 Node checks**, including the new
TCP clock-isolation regression and actual authenticated worker/server routes.
An actual offline two-package install exercises the changed TCP path. The source,
route and package audit is reproducible with `check-neuroelectrics-audit.mjs`.
Strict core/Node type consumers and catalog/package/credential checks also pass.
Earlier browser module-worker, liblsl C outlet/inlet, independent Python word
oracle and ownership/deadline proofs remain recorded in their route audits;
they are historical evidence, not new physical-device tests.

The selected baseline is complete. Remaining work is explicit: authorized direct
SDK and MatNIC wire contracts; SDEEG schema; excluded NEDF mode/variant extensions;
and actual NIC/model/firmware/OS, calibration, clocks, sustained throughput and
device/account acceptance. Physical/live-account acceptance remains priority 1,
last. The next priority-6 target is SMARTING, then ProComp and HeartMath.
