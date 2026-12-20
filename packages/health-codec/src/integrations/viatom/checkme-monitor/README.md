# Checkme Monitor / CheckADV fixed stream

Owned modules exported from `health-codec/local/viatom`. [Full guide](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-MONITOR.md);[transport/source manifest](../integration.json).

- `types.ts`: exact43-byte profile,raw ECG/pulse/analysis/status shapes,explicit calibration/header/startup policies and native diagnostics.
- `codec.ts`: strict bounded A55A framing and on-demand full native projection;no checksum/identity guess.
- `native.ts`: selected GATT/host ownership,bounded raw-frame queue,passive or explicit byte01 startup and fenced close.
- `device.ts`: canonical selected getters/events/profile and complete `.api.connection()` tools.

BLE/explicit host byte-link stream plus pure codec. Uses shared command-GATT/ViAtom host-link ownership and pull/wire/worker infrastructure. Separate framing from classic LE/Pod;no SDK,backend,implicit scan/clock/measurement control. Other Monitor/Pro formats and physical firmware acceptance remain explicit.

Native43-byte decode/framing/queue/cleanup/common projections now delegate to `../checkme/stream-*.ts`,shared with selected Pro passive live. Monitor-specific rate25Hz,scale and optional01 policy remain here;canonical neutral public stream types replace Monitor-only structural names without compatibility aliases.
