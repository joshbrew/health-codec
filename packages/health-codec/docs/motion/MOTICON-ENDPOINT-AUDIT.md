# Moticon selected baseline: 3/3 reviewed

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

The selected source/framing/TCP/common/worker baseline is complete. Overall
Moticon direct-device coverage remains **partial/contract-gated**:Endpoint
payloads are opaque protobuf and direct Insole BLE is not implemented.
[Final evidence](../../evidence/audits/moticon-endpoint-final-audit.json) records the source pins,
exact limits, focused checks and followups. No new backend or dependency is added.

| Route | Implemented scope | Boundary |
| --- | --- | --- |
| Recorded OpenGo text | Existing incremental native columns/events/metadata and selected sensor getters | Observed export profile; current model/format acceptance remains |
| Desktop numeric UDP | Existing host-selected layout/peer/native clocks/units and sensor getters | No sensor configuration, SDK unit inference or direct radio access |
| Endpoint host bytes | Exact independent u16BE framing, owned raw/shared payload, native session, activity/profile | No protobuf field/sensor/command interpretation |
| Endpoint incoming Node TCP | Host-fixed local/peer literals, one selected connection, demand reads, native diagnostics | Raw TCP peer filter is not TLS or device authentication |
| Worker HTTP/browser | Canonical server device map, scoped identity, typed wire, read-only getters | Host setup remains fixed; native tools are not implicitly remote commands |
| Direct Insole BLE / ReGo | Source/access audit only | Exact contracts and matching vendor materials still required |

For minimal setup and full TypeScript/JSDoc handles, see [core framing](MOTICON-ENDPOINT.md)
and [incoming TCP/worker guide](MOTICON-ENDPOINT-TCP.md). There is one `.api`
surface. No compatibility alias, parallel wire format or product-specific backend
is introduced. Raw SDK payloads retain all setup/metadata/control envelopes,
including empty ones; no first-message skipping or rounding occurs.

## Final fixes and resource checks

A reproduced close-before-bind-failure race previously waited out the close
deadline because no native listener close event arrives after a failed bind.
The settled failure now completes the pending close. The ordinary error path,
successful late bind, exclusive bind conflict and active socket cleanup retain
their existing ownership boundaries. A reset/missing native peer address is
also rejected inside the connection callback rather than escaping it.

Six new checks plus 86related focused regressions pass. New checks cover:

- Actual server-worker shutdown during a pending read, followed by binding the
  exact released listener port. This proves local socket/worker cleanup under
  tested default budgets; it does not attest phone acquisition stopped.
- Immediate close followed by bind failure, with acknowledged `forced:false`.
- Canonical IPv6 expanded/compressed loopback peer selection.
- Idle cancellation with buffered phone data, zero delivered chunks, released
  decoder workspace and acknowledged native close.
- A deliberately stalled consumer followed by 4,096 synthetic envelopes and FIN.
  Every raw envelope and the concatenated499,592 bytes match; expected SHA256 is
 `50f62ce34396f30bba84a2971f47db0a26225cb4810752a58a26f339e9851f80`.
  No idle chunk delivery occurs and observed Node buffering stays within the
  configured65,536 bytes. This is a software stress check, not a physical capture
  or universal OS memory bound.
- Twelve partial-envelope abort/reopen cycles on the same fixed port, with
  fresh common sessions, explicit partial-byte receipts and no forced close.

Strict core/Node hints, actual Edge module-worker TCP/worker HTTP and isolated
offline core+Node package checks pass. The isolated proof also exercises real
worker shutdown and fixed-port reuse. No optional native backend, vendor SDK,
real phone, insole or patient data is used. Existing independent512 synthetic
framing vectors remain separate step 1 evidence.

The transport uses paused/readable-mode TCP, no JS packet queue and one selected
peer. Consumer histories, OS buffers and a sending application's buffers remain
outside library allocation bounds. Soft high-water backpressure and checked
readable-buffer overflow are distinguished in the guide. Returned owned bytes
are never silently dropped/replaced; core drains already-owned complete envelopes
after FIN. Native `closed` and core session `closed` can differ while those
complete envelopes remain to be consumed.

Close is bounded locally and waits for accepted/rejected sockets and the
listener. Core retains its cross-integration byte-port lease until native
acknowledgment and pending I/O settlement. The existing server allows a3s inner
cleanup grace and 5s outer shutdown wait; the passing proof uses default 2s native
close waits. Larger/hung native-close budgets are not proven by that check.
Generic server cleanup-budget alignment remains a named followup; no unrelated
server supervision change is bundled into this Moticon pass.

## Sources and remaining contracts

The [source audit](../../evidence/audits/moticon-endpoint-step1-audit.json) pins Guide3.4 dated2025-06-24
and the original research example. Current manufacturer
[software/SDK distinctions](https://moticon.com/opengo/software) and
[SDK FAQ](https://moticon.com/faqs/opengo-do-you-offer-a-software-development-kit-sdk)
were rechecked. The public Python package remains an export/report reader;
product-level SDK descriptions do not supply matching protobuf/GATT definitions.
No manual, vendor schema or research code is redistributed.

Remaining named contracts:

- **Endpoint sensor schemas:**authorized matching `common.proto/service.proto`,
  message/version/model captures and native field/unit/clock/status semantics.
  The raw Endpoint route remains usable with an application's authorized decoder.
- **Direct Insole BLE/control/storage:**matching `common.proto/insole.proto`,
  GATT services/characteristics, MTU/fragmentation, handshake/control/acknowledgment,
  calibration/recording/storage and original model/firmware vectors.
- **Other models/current exports/ReGo:**separate versioned product/radio/export
  contracts; no compatibility inferred from OpenGo framing or desktop units.
- **Server cleanup budgets:**align longer/hung native close waits with canonical
  server supervision; default successful local teardown is the tested scope.
- **Physical/account acceptance:**real phone/insole/desktop/firmware/rate/loss,
  platform and calibration acceptance stays priority 1, last.

Priority 8's selected actionable baselines are now reviewed; all 6targets still
have explicit partial/access gates. Continue with priority 9/bedside monitors.
