# Optional WFDB file worker and FLAC process

`health-codec-node/wfdb` supplies an explicit header/signal/segment/annotator file map to one owned worker. Ordinary records use Node built-ins and the core codec. Reads are consumer-driven;handles use a16-entry LRU;buffers transfer rather than expanding into JSON.

FLAC508/516/524 requires `flac:{pythonPath}` pointing at a host-installed SoundFile/NumPy/libsndfile environment. One persistent parent-owned process starts only when a FLAC group is selected. It has a separate16-handle LRU,bounded binary range replies,native metadata caps and cleanup on close/abort/timeout. No backend is installed,downloaded or bundled. Python source is original bridge code.

Compact WFDB and explicitly selected AHA annotation clocks remain native and typed. See [the complete guide](../../../../health-codec/docs/files/WFDB.md) and [route ownership](../../../../health-codec/src/integrations/wfdb/integration.json). Synthetic/reference acceptance does not establish real medical export or clinical/site acceptance.

Annotation export: the core owns structured compact/AHA encoders and validated byte-exact copying. The optional Node sink stages bounded chunks and atomically publishes a new exact path only after source completion. Existing destinations are never replaced. See the guide for format limits,source cancellation and filesystem requirements.

Application annotation reads share one HealthEventBatch data/raw shape through openWfdbAnnotations/readAnnotations. Browser and Node use one coordinator;source-native fields and EOF stay under raw. WFDB/AHA are external boundary codecs,not internal model versions. Persist batches with the existing health wire codec.
