export { fakeDatagrams } from "./xsens.mjs";
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "synthetic-natnet",
  deviceId: "motive",
  transport: "udp",
};
export const options = (port, extra = {}) => ({
  profile: "natnet-4.2",
  source,
  openDatagrams: () => port,
  timeoutMs: 100,
  closeTimeoutMs: 20,
  ...extra,
});
