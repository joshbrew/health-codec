# Xsens MVN selected UDP

[Core guide](../../../../health-codec/docs/motion/XSENS.md). Public `health-codec-node/xsens` exports `mvnUdpDevice`,which composes the canonical core codec/device with the [shared selected UDP transport](../../transports/network/udp.mjs). No optional SDK/backend is imported. Existing acquisition workers and server handlers supply threading and authenticated access.
