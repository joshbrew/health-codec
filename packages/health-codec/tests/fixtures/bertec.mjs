import { readFileSync } from "node:fs";
export const reference = JSON.parse(
  readFileSync(new URL("./bertec-reference.json", import.meta.url), "utf8"),
);
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "force-session",
  deviceId: "selected-plates",
  transport: "native",
};
export const metadataInput = (reference) => ({
  profile: "bertec-2.57-le-pack8",
  libraryVersion: 0x257,
  devices: [],
  control: {
    size: 24,
    syncPinMode: 0,
    auxPinMode: 0,
    internalClockSource: 0,
    internalClockFrequency: 0,
    deviceFilterBitmask: 0,
  },
  settings: {
    averaging: 0,
    lowpassFiltering: 0,
    autozeroEnabled: 0,
    computedChannelsFlags: 0,
    maxBufferedFrames: 1024,
  },
  memorySnapshot: "host-owned",
});
