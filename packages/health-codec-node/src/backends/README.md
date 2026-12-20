# Optional Node backends

[requirements.mjs](requirements.mjs) holds the optional package inventory, presence checks, and error type. Applications can inspect these through `health-codec-node/backends`. A presence check resolves the selected package without evaluating it.

[load.mjs](load.mjs) is the internal loader used when a route starts. WebSocket serving and clients select `ws`, native acquisition selects `koffi`, Pupil Core selects `zeromq`, HDF5 file readers select `h5wasm`, and the HaptX ROS host selects `rclnodejs`.

Device folders own their configuration and acquisition code. Shared libraries, Python environments and vendor SDKs remain host-supplied. [Backend setup](../../../health-codec/docs/start/BACKENDS.md)
