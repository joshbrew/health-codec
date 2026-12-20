# OptiTrack selected UDP/multicast

[Core guide](../../../../health-codec/docs/motion/OPTITRACK.md). Public `health-codec-node/optitrack` exports `natNetUdpDevice`. It composes the core4.2 parser/common handle with the canonical [selected UDP transport](../../transports/network/udp.mjs). Explicit IPv4 group/interface membership is optional and released with the socket. No SDK or private command client is bundled. Existing acquisition workers and authenticated server handlers supply threading and access.
