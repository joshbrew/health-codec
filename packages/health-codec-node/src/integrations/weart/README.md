# WEART TCP worker

Owned optional Node transport for [WEART](../../../../health-codec/docs/haptics/WEART.md).
The core integration.json points here;the core package never imports this backend.

Public entry: health-codec-node/weart,connectWeartTcp. client.mjs owns one bounded
request lane for reads and one for status writes;worker.mjs alone owns the native
TCP socket,parser and deadlines. options.mjs snapshots approved own-data fields
on both sides. No vendor SDK/addon,Python/C++,dynamic package install or reconnect.
The passive entry grants no actuator/global control and performs no automatic polling.

Stage3a adds health-codec-node/weart/session (selected native cache/callbacks) and
health-codec-node/weart/device (weartDevice common factory). selection.mjs owns one
inventory/hand/model contract checked independently in worker and parent;
selected.mjs owns bounded caches/fresh waits/native callback credit;device.mjs
uses the shared pure callback bridge for lossless matching common streams.
No other device/backend is imported. Stage3b adds control-input.mjs (host/worker
policy and request snapshots),control-owner.mjs (finite native output/global
leases,hold/keepalive/status deadlines and cleanup) and recovery.mjs (canonical
endpoint reservations/quarantine and incident-specific external recovery).
Controller instance/polling/keepalive are absent without explicit host control
roles;status polling runs only while owned state exists. lifecycle.mjs retains
uncertain cleanup for the generic native registry,including initializing owners.
Final source/server/package review is complete. See examples/weart-server.mjs for
a host-pinned HTTP demo;socket support remains separately optional. Receipt/stop
state is software-only,not physical confirmation.

Raw native records can span both hands/devices. endpointRawAccess:true and exact
expected inventory are required host grants,not proof of physical ownership or
per-hand privacy. Complete native bytes,unknown fields,source clocks and optional
model payloads remain accessible through canonical .api and native callbacks.
