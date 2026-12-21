# IntelliVue selected baseline: final audit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

The selected read-only Data Export baseline is complete (3/3). This closes the
source/codec, common workflow/active UDP and model/resource audit increments.
GE, Dräger and Mindray remain queued within priority 9. Physical monitor and
current-firmware acceptance remain in priority 1, last.

Use [INTELLIVUE-ACTIVE.md](INTELLIVUE-ACTIVE.md) for the few-line setup and native
API, [INTELLIVUE-COMMON.md](INTELLIVUE-COMMON.md) for typed selectors and
[INTELLIVUE-METADATA.md](INTELLIVUE-METADATA.md) for native attributes and clocks.
The canonical `.api` retains association, MDS, transport diagnostics, original
frames, quality, units and close receipts. The browser shares the same handles
through authenticated worker HTTP; it does not open UDP itself.

## Model and connection boundaries

The source is Philips Data Export Programming Guide 453564588011, August 2015,
339 pages, SHA-256
`ab0cfc6aa0fc61740320242305672367762f0fbb426d8f9dd30487f6b9ec6605`.
Its original URL and reference pins are in [the source audit](../../evidence/audits/intellivue-step1-audit.json).
Page numbers below are the printed guide pages. These are documented route
conditions, not completed hardware compatibility tests.

| Family / route | Source conditions | This implementation |
| --- | --- | --- |
| IntelliVue X2, MP and MX; Avalon FM | Guide p9 describes IntelliVue software ≤L.xx.xx and Avalon ≥J.3. | Explicit caller-selected 2015 guide profile; no inference that newer firmware or every family member behaves identically. |
| LAN Data Export | UDP/IP; guide p10 says IntelliVue LAN export is unavailable while connected to the Philips LAN / Information Center. Export can be all, anonymous or off (pp16–17). | Fixed authorized unicast peer and source port; no discovery, automatic network reconfiguration or central-station bypass. |
| MP2 / X2 | LAN only with M8023A external power supply; hosted X2 exports through its host (p16). | Requires the actual enabled export endpoint. No RS232 claim for these models. |
| MIB/RS232 | Separate fixed/variable-baud framing; Rev G+ can combine LAN and one MIB port, but only one connection obtains wave polling (pp10, 16). | Serial framing and device setup are outside this selected UDP route. A raw packet feed must already be deframed by its authorized host. |
| Network addressing | BootP/DHCP or configured address; source guide describes IPv4 configuration (pp16–17). | IP literals only. Node IPv4 and IPv6 transport paths have synthetic localhost tests; IPv6 monitor interoperability is unverified. |
| Monitor measurements | Guide p10 excludes some second-level calculations and exclusively VueLink/IntelliBridge-window numerics. Exported metadata and poll acceptance constrain what exists. | Select native objects/groups and inspect accepted capabilities; no promise that every channel or getter exists on every monitor. |

Native identifiers, version differences, unknown AVAs and unknown choices remain
available as opaque data. Middle Name / Encounter ID numeric identifiers missing
from the reviewed source tables remain unassigned. Data Export alarm packets
remain observations; the guide does not permit this interface as a real-time
alarming system (p10). A successful release closes this association, not the
monitor's acquisition or other clinical software.

## Bounded ownership and shutdown

One canonical datagram owner supplies the read cursor and bounded writer. Native
invoke IDs skip live reservations; linked transactions retain bounded source
packets with explicit expiry. Periodic replies are accepted during their retired
request's remaining response window and rejected after expiry. Renewal does not
create a second reader or unbounded queue. Keepalive is demand-driven while a
read is waiting; there is no hidden background data poller.

The final pass fixes the ten-second timeout floor at the 3.3-second native poll
boundary (guide p27), and applies the negotiated receive envelope to remote-error
and other Data Export messages as well as recognized observation commands.
Monitor clocks, quality and raw values are retained without synthesizing UTC or
loss-free delivery.

`closeTimeoutMs` bounds native session cleanup (default 2000 ms, maximum 30000 ms).
The server's `cleanupTimeoutMs` is a separate, host-selected total acknowledgment
budget (default 3000 ms, range 100–60000 ms). Set it above the adapter's close
budget, with scheduling margin. For example, a host registry may select
`closeTimeoutMs:5000` and `startHealthDemoWorker` may select
`cleanupTimeoutMs:7000`. The outer HTTP worker allows an additional two seconds
to deliver the receipt and finish its own shutdown.

`HealthService.close()`, demo server close and demo worker close all return
`{forced:boolean}`. Unconfirmed adapter receipts (`forced:true` or
`portClosed:false`) propagate through bulk cleanup. A failed explicit disconnect
ends its server session, preventing that session from bypassing the physical
resource lease. Unconfirmed cleanup retains the existing 130-second quarantine
within the running service; it is not a persistent or cross-process lock. A new
service/process needs its own host-level resource policy. Clean adapter shutdown
releases the lease. An absent optional receipt still uses the adapter's normal
fulfilled cleanup contract; the server cannot prove what arbitrary native code
has done.

## Reproducible evidence

- The sustained virtual-time check reads 131,076 native observation frames over
  about 18.2 hours of simulated session time. It wraps the 16-bit periodic
  sequence and uses all 65,535 invoke IDs available while one live ID stays
  reserved. Each iteration checks one reader, zero retained linked bytes and an
  empty transport queue. This is a deterministic lifecycle check, not a measured
  throughput or all-day physical-monitor test.
- Focused checks exercise late reply acceptance/expiry, oversized native errors,
  the timeout boundary, adapter-forced cleanup, unclosed ports, explicit
  disconnect quarantine and worker cleanup deadlines.
- Actual local UDP / acquisition-worker HTTP confirms a release response delayed
  3100 ms completes under a custom 7000 ms host budget. A separate forced adapter
  receipt reaches the outer worker unchanged.
- Fresh offline core+Node installation and an actual browser module-worker
  proof exercise the public imports without downloading optional backends.
  Independent Python wire vectors and strict consumer type checks cover the
  canonical public types. Exact results are recorded in
  [intellivue-final-audit.json](../../evidence/audits/intellivue-final-audit.json).

No Philips SDK, reference implementation, manual, patient capture or native
runtime is bundled. The core import remains browser compatible; the chosen Node
host uses its built-in UDP/worker modules. Other devices and optional gateway,
LSL, BrainFlow, Java/DDS or Python backends are not imported by this route.
