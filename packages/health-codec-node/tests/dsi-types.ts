import { dsiDevice } from "health-codec-node/dsi";
import type { LslInletSession } from "../src/index.js";
const d = dsiDevice(
  {
    uid: "observed",
    eeg: [{ key: "channel:0", label: "C3" }],
    triggers: [{ key: "channel:1", label: "TRG", bits: 4 }],
  },
  {
    libraryPath: "C:/owned/lsl.dll",
    source: {
      targetUserId: "u",
      connectionId: "c",
      deviceId: "d",
      transport: "lsl",
    },
  },
);
const native: LslInletSession = d.api.connection();
native.clockCorrection();
d.setup(
  // @ts-expect-error Source/UID/runtime are pinned at trusted registration.
  { source: { targetUserId: "other" } },
  { signal: new AbortController().signal },
);
dsiDevice(
  { uid: "observed", eeg: [{ key: "channel:0", label: "C3" }] },
  {
    libraryPath: "C:/owned/lsl.dll",
    source: {
      targetUserId: "u",
      connectionId: "c",
      deviceId: "d",
      transport: "lsl",
    },
    // @ts-expect-error No receiver DSP may be silently attached to this source profile.
    processing: {},
  },
);
