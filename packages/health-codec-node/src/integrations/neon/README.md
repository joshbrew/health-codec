# Pupil Labs Neon Node transport

Public import: `health-codec-node/neon`. [Full setup, native data, common getters, clocks and limits](../../../../health-codec/docs/motion/NEON.md).

- [RTSP/UDP](rtsp.mjs): explicit host selection, DESCRIBE/SETUP/PLAY, bounded RTP/RTCP, keepalive and TEARDOWN. No interleaved TCP, SRTP, outgoing receiver reports, retransmission or video decoding.
- [Status WebSocket](status.mjs): existing optional `ws` runtime, frame bounds, normal TLS verification, no redirects/compression. Distinct from the core native WebSocket data source.
- [Time echo](time-echo.mjs): explicit selected IP/port, exact uint64 and fractional offsets, no automatic clock correction.

Construction/imports are inert. Whole acquisition can run in a Node worker; common server/gateway wrappers remain shared. Eight synthetic local network/worker checks pass; actual Companion/glasses/firmware/network timing remain unverified. No new runtime dependency or vendor binary is added.

The explicit `createNeonWebSocketStreamFactory` data source lives in `health-codec/local/neon` and uses Node22/browser native WebSocket without the optional ws peer. Both routes share the core `createNeonRtspInterleavedDecoder`;UDP control still rejects interleaved media. Source/query/host policy stays explicit. [Browser source,workflow and bounds](../../../../health-codec/docs/motion/NEON.md#browser-websocket-acquisition).
