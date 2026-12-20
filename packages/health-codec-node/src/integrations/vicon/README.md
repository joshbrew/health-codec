# Vicon Tracker OSC selected UDP

[Core guide](../../../../health-codec/docs/motion/VICON.md). Public `health-codec-node/vicon` exposes `viconOscUdpDevice`. It composes the core typed codec/common handle with the canonical [selected UDP receiver](../../transports/network/udp.mjs). No vendor SDK or optional backend is imported. Existing acquisition workers and authenticated server handlers provide threading and access.
