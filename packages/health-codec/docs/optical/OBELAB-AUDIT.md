# OBELAB final selected-route audit

The selected OBELAB baseline is **3/3 complete**: observed LSL/common access, scoped standard SNIRF recordings and the final source/model/resource audit. Overall OBELAB remains **partial/access-gated** for proprietary radio/SDK/recording contracts. Priority7 continues with Hamamatsu; physical/current vendor acceptance stays priority1,last.

[LSL/reference usage](OBELAB.md) and [recording usage](OBELAB-SNIRF.md) retain the same canonical raw/common and `.api` vocabulary. [Final evidence](../../evidence/audits/obelab-final-audit.json) links the earlier proofs separately. Optional native backends stay independently installed and load on use. No manufacturer SDK,analysis program,recording,PDF or proprietary algorithm is bundled.

## Implemented routes and native boundaries

| Route                            | Concrete supported scope                                                                                                                                                                                                                           |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `health-codec/local/obelab`      | Exact observed UID/channel/unit/quantity declarations through the existing NIRS owner;generic host/native connection hints,raw full-source arrays/XML/quality/markers/clocks and browser gateway composition.                                      |
| `health-codec-node/obelab`       | The same declarations over one existing isolated liblsl inlet. Vendor software/publisher availability is a host prerequisite,not a physical device handshake.                                                                                      |
| Lite channel reference           | One checked2022table with21pairings and Adult/Kids nominal spacing/availability evidence. It does not identify a device,column order,measured optode geometry or anatomy. Unsupported18/21 and conflicting Kids auxiliary spacing remain explicit. |
| `health-codec/files/obelab`      | Required exact native SubjectID/optional observed string-tag pins on a canonical SNIRF recording;selected-subject manifest and native data/aux/stim/dataset scope.                                                                                 |
| `health-codec-node/obelab/snirf` | Host-fixed absolute file/subject/owner/bounds and empty setup,using the existing lazy HDF5 worker. All standard raw/processed/probe/measurement/time/aux/event/extension types remain native.                                                      |
| Numeric task-marker codec        | `encodeNirsitByteMarker(value)` returns one owned unsigned byte for1..255. Existing TCP port composition is loopback-tested;it is an external task-event input,not sensor acquisition or an acknowledged recording command.                        |

Quantities,units,rates,source permissions and identity mappings stay explicit. No silent intensity-to-hemoglobin conversion,automatic channel rejection,gap filling,time rebasing,anatomy lookup or proprietary coherence processing is introduced. A host's `model` declaration is provenance,not device attestation. Actual file probe/measurement metadata is never replaced by the Lite reference.

## EYE PC numeric task markers

The manufacturer's [EYE PC2.6 manual](https://obelab.com/upload_file/down/%5BOBELAB%5DNIRSIT_Eye_PC_Tool_Manual_v2.6_Eng.pdf),chapter2.6,documents external numeric Byte markers at the task receiver,port60000. Select Byte mode in the vendor tool and use an explicitly authorized receiver IP. That port is not established as the physical headset's raw-sensor endpoint. String-mode encoding/framing is not specified sufficiently here and remains unimplemented.

```js
import { openTcpPort } from 'health-codec-node/ports';
import { encodeNirsitByteMarker } from 'health-codec/local/obelab';

const port = openTcpPort({
  host: approvedReceiverIp,
  port: 60000,
  timeoutMs: 5000,
  maxPacketBytes: 1,
});

try {
  await port.ready;
  await port.write(encodeNirsitByteMarker(9));
  // Reuse this owned port for subsequent explicit task events.
} finally {
  await port.close();
}
```

The encoder rejects zero,nonintegers,strings,BigInt and out-of-range values instead of truncating or converting them to ASCII. It adds no delimiter,timestamp,task-name mapping or queue. The existing port owns bounded asynchronous I/O,write exclusivity,abort/deadline and cleanup. Local write completion does not prove vendor receipt,persistence,timing or model compatibility. The [one-shot example](../../../health-codec-node/examples/obelab-markers.mjs) validates before opening;reuse a persistent owned port for repeated events. No marker is sent at import/construction or sensor startup.

The manual describes TCP and a UDP receiver mode. This increment tests the byte codec and TCP composition only;it does not claim an implemented UDP-specific sender,automatic broadcast,task synchronization algorithm or String-mode protocol. No guessed acquisition/laser/gain/baseline/firmware control is added to a data handle's `.api`.

## Model and software dispositions

| Family / software | What the public evidence establishes                                                                                                                                                                                   | Remaining boundary                                                                                                                                                                             |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NIRSIT            | [Product page](https://www.obelab.com/product/product_nirsit.php) and EYE PC guide describe acquisition,replay,exports and external event inputs.                                                                      | No complete raw serial/WLAN framing,identity/control/error/clock contract is established by those UI instructions. No default204/48-channel stream schema is inferred from a research example. |
| Lite Adult / Kids | [Adult](https://www.obelab.com/product/product_nirsit-lite.php),[Kids](https://www.obelab.com/product/product_nirsit-lite-kids.php) and pinned channel/user manuals distinguish models and optical reference metadata. | Current radio/USB/dongle commands,firmware availability,calibration/status semantics and actual publisher/file versions still need their own checked contracts.                                |
| NIRSIT ON / ON+   | The [ON page](https://www.obelab.com/product/product_nirsit-on.php) advertises a distinct monitoring product;the family menu includes ON+.                                                                             | No transplant of Lite geometry,nominal rates,LSL schema or clinical quantities. Model-specific access/data/runtime contracts are not established.                                              |
| SPORTS / STAND UP | Separate manufacturer [SPORTS](https://www.obelab.com/product/product_nirsit-sports.php) and [STAND UP](https://www.obelab.com/product/product_standup.php) pages.                                                     | These product/application claims do not establish a common device protocol or file schema. No factory alias silently maps them onto a reviewed model.                                          |
| Scan / Quest      | Manufacturer [Scan](https://www.obelab.com/info/notice_view.php?nt_idx=107) and [Quest](https://www.obelab.com/info/notice_view.php?nt_idx=108) announcements identify newer measurement/analysis platforms.           | Announcements are not versioned export/API contracts. Exact files,metadata,processing and runtime behavior remain to be accepted.                                                              |

The standard project lists OBELAB as a SNIRF exporter;the selected reader supports the checked standard contract,not blanket current-software conformance. Real OBELAB exports and physical sources remain unaccepted. The old analysis manual's DB/MAT/raw and processed workbook workflows remain separate. Exact table/variable/sheet/column/encoding/unit/owner/clock/missing-value contracts and authorized vectors are required before adding proprietary parsers. Unknown or rejected cells are not zero-filled or mislabeled as raw signals.

## Resource proof and ownership

`packages/health-codec-node/scripts/check-obelab-resources.mjs` is reproducible with an explicit host Python/h5py and the existing optional HDF5 backend. It uses only original synthetic data. It combines an instrumented controlled backend with an actual independently generated HDF5 worker source:

| Proof                       | Measured result                                                                                                                                                                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Controlled canonical reader | 8MiB logical optical matrix;zero waveform reads at readiness;161requested rows in exactly3reads of64/64/33;maximum512returned sample bytes;zero idle reads after EOF;one backend close.                                                                                                                |
| Actual HDF5 worker          | Two subjects,each with an8MiB logical matrix;one visible subject;the same161-row range and a separate distant last-row read;maximum512sample bytes per returned block under256-point/1024-byte per-read limits. Other-subject native reads reject;readonly file hash stays unchanged;close is awaited. |

The actual HDF5 file is sparse/chunked/compressed (38784physical bytes in this run),not a densely stored16MiB recording. Event-loop heartbeats occurred during actual worker work. Timings/heartbeat counts are machine-specific observations,not sustained throughput,latency or total-RAM guarantees. Readiness I/O counters belong to the instrumented controlled backend;the worker proof does not invent native byte counters. Returned sample-byte figures exclude time/probe/bridge/WASM/cache overhead.

The profile adds no growing waveform history or per-value worker. Metadata/path sets remain bounded by the selected backend's limits. The same scoped recording guards common and native calls;malformed custom subject/series declarations,another subject,prefix collisions and traversal-like requests cannot widen its captured allowlist. Ownership failures close the owned recording;unconfirmed cleanup is reported. Host authorization and immutable exports are still prerequisites;no concurrent-writer snapshot or arbitrary-content redaction is promised.

## Validation and next work

Current focused checks:24core profile/recording cases,10Node cases (actual LSL,HDF5,authenticated gateway/server and numeric TCP loopback),one resource proof and one real offline two-package install:36checks. Two new marker regressions and the new resource proof are included. Strict core/Node hints,source hashes,registry pointers and package boundaries are checked. The browser gateway code ran in an owned Node worker;this is not actual browser-engine,phone,headset or clinical acceptance. Earlier30-check LSL and47-check recording audits remain separate historical evidence rather than newly added counts.

Remaining explicit follow-ups are direct radio/SDK contracts,proprietary DB,MAT,raw workbook/CSV,processed workbook/CSV and String-mode markers. Physical/current exporter/model/firmware/OS/runtime/permissions and sustained acceptance stays priority1,last. OBELAB is partial/access-gated overall;advance priority7 to Hamamatsu.
