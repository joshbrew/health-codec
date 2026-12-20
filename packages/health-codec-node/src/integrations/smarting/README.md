# SMARTING optional LSL route

`lsl.mjs` registers one exact host-observed numeric outlet without startup I/O.
Native liblsl stays optional until start. Public:`health-codec-node/smarting`;
declaration:`../../smarting.d.ts`. Core owns validation/types/common projections
at `health-codec/local/smarting`. No new SDK/Bluetooth decoder/backend/RPC format.

[SMARTING.md](../../../../health-codec/docs/eeg/SMARTING.md) records I/O,bounds,source pins
and remaining work. Selected baseline3/3 implemented.

`lsl/markers.ts` in core and `smartingLslMarkerDevice` in Node add exact observed
opaque string/int32 event handles. [Marker/recording contracts](../../../../health-codec/docs/eeg/SMARTING-MARKERS-RECORDINGS.md) describe
canonical BDF/XDF reuse,raw clocks/codes and remaining SDK/radio/UDP/status gates.

[Final selected scope audit](../../../../health-codec/docs/eeg/SMARTING-AUDIT.md) records source/model/resource dispositions
and SDK/radio/status requirements. Native channel name fallback is checked;
explicit label takes precedence. ProComp next;physical acceptance priority1,last.
