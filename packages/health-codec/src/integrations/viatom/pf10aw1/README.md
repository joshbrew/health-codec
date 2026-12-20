# PF10AW1 branch / Bluetooth A5 and native files

Public entry:`health-codec/local/viatom/pf10aw1`;[complete model/setup/I/O/live/file/stored/clock/bounds guide](../../../../docs/home-health/viatom/VIATOM-PF10AW1.md).

- `native.ts`:five explicit SDK selections and custom E8FB GATT,full INFO pin,explicit reply-counter policy,optional feed writes,one bounded passive queue,read-only config/battery/list and canonical F2/F3/F4 download.
- `codec.ts`:selected command vocabulary and canonical A5 framing;typed INFO38/config18/parameters/wave/status/count-and-slot file list. Native raw/extensions/unknown codes survive.
- `types.ts`:all expected live/query/identity/file-list/native connection I/O with concrete model/profile/family hints.
- `device.ts`:familiar selected SpO2/HR/PPG/events/profile getters,one canonical native `.api.connection()` and one passive FIFO.
- `recording.ts`:pinned10-byte-header/48-byte-trailer stored edition with finite unsigned byte pairs,all header/trailer/reserved words,unchanged encoded seconds and preserve-only checksum.
- `recording-device.ts`:provided bytes or native complete END+clean-close acquisition into the same finite common reader.

Parent `info38.ts`,`five-byte-wave.ts`,`byte-pair-cursor.ts`,`command-session.ts`,`file-transfer.ts`,`file-acquisition.ts` and bounded-queue/ownership primitives are canonical. Classical PF/POD policies remain in [pf-pod](../pf-pod/README.md);PF-10AW1 and PF-10AW-1 must stay distinct.

No implicit clock/config/measurement/reset/factory write,polling/heartbeat timer,SDK/backend install,calibration/filtering or physical acceptance claim. Browser/Capacitor/host providers own permissions. The source/typed/runtime boundary and implementation evidence are in the complete guide and `viatom-coverage.json#pf10Aw1`.
