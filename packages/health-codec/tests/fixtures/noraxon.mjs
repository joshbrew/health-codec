export const source = {
  targetUserId: "fixture-owner",
  connectionId: "mr-fixture",
  deviceId: "board",
  transport: "http",
};
export const header = (index = 0, extra = {}) => ({
  index,
  id: `sensor-${index}`,
  name: `native-${index}`,
  type: index === 1 ? "vector3.accel" : "real.emg",
  device: "Ultium",
  units: index === 1 ? "g" : "mV",
  samplerate: 1000,
  timestamp0_pc_us: 123456789,
  ppm: 25,
  ...extra,
});
export const headers = (extra = {}) => ({
  ver: 1,
  headers: [header(), header(1)],
  nativeExtra: { retain: "yes" },
  ...extra,
});
export const samples = () => ({
  channels: [
    { index: 0, sampleindex: 0, samples: [-0, 1.25, -2.5] },
    { index: 1, sampleindex: 7, samples: [1, 2, 3, 4, 5, 6] },
  ],
  nativeExtra: "untouched",
});
export function mockFetch(responses = {}) {
  const calls = [];
  const fetcher = async (url, options) => {
    const path = new URL(url).pathname;
    calls.push({ path, options });
    const value =
      responses[path] ??
      (path === "/headers" ? headers() : path === "/samples" ? samples() : {});
    return typeof value === "function"
      ? value(url, options)
      : new Response(
          typeof value === "string" ? value : JSON.stringify(value),
          { headers: { "content-type": "application/json" } },
        );
  };
  return { fetcher, calls };
}
