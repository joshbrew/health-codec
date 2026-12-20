# TELEMED optional Node file inspection

[Guide](../../../../health-codec/docs/imaging/TELEMED-NATIVE-AUDIT.md) · [core route manifest](../../../../health-codec/src/integrations/telemed/integration.json).

`health-codec-node/telemed-inspect` exports one bounded read-only `inspectTelemedWrapper` operation and sanitized error type. `inspect.mjs` owns file/PE inspection; `wrapper-contract.json` owns the independently recorded source-package export/hash facts. No FFI,COM,SDK,backend discovery,installer,process launch or scanner access occurs. The public declaration/entry is `src/telemed-inspect.d.ts`/`.mjs`.

Actual scanner access is unimplemented pending the explicit native ownership/clock/resource work in the guide. File playback belongs to the core TELEMED integration and imports no Node code. Native dependency installation remains opt-in and is unnecessary for this tool.
