export const source = {
  targetUserId: "fixture-owner",
  connectionId: "insoles",
  deviceId: "selected-insoles",
  transport: "moticon-text",
};
export const labels = [
  "time",
  "left pressure 1[N/cm²]",
  "right pressure 16[N/cm²]",
  "left total force[N]",
  "left acceleration X[g]",
  "right angular Z[dps]",
  "left center of pressure X[-0.5...+0.5]",
  "Right Events label[]",
  "Right Events[]",
  "external EMG[mV]",
];
export const header = [
  "# Start timestamp: 1700000000000",
  "# Start time: 14.11.2023 12:00:00.000",
  "# Duration: 00:00.030",
  "# Sensor insoles: SYNTHETIC-L, SYNTHETIC-R",
  "# Size: 3",
  "# Recording type: live",
  "# Notes: synthetic only",
  "# Custom: one",
  "# Custom: two",
  "# " + labels.join("\t"),
].join("\n");
export const rows = [
  ["0.01", "1.25", "", "120", "-0", "3", "0.25", "heel strike", "1", "0.5"],
  ["0.03", "NaN", "2.5", "140", "0.125", "-inf", "0.1", "", "", "0.75"],
].map((r) => r.join("\t"));
export const text = header + "\n" + rows.join("\n") + "\n";
export const bytes = () => new TextEncoder().encode(text);
export const layout = {
  profile: "opengo-desktop-udp-text",
  clock: { unit: "native-unspecified", clockId: "installed-desktop-clock" },
  columns: [
    { label: "timestamp", kind: "time", unit: "native-unspecified" },
    { label: "left total_force", kind: "force", unit: "N", side: "left" },
    { label: "left acc_x", kind: "accelerometer", unit: "g", side: "left" },
  ],
};
export function datagramPort(packets = ["12.5 120 -0", "12.51 140 0.1"]) {
  let closed = false,
    calls = 0,
    reads = 0;
  return {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    get closeCalls() {
      return calls;
    },
    get reads() {
      return reads;
    },
    async read() {
      reads++;
      return {
        bytes: new TextEncoder().encode(packets.shift() ?? "12.6 150 0.2"),
        receivedTimeMs: 1234,
        peer: { address: "127.0.0.1", port: 9000 },
      };
    },
    async close() {
      calls++;
      closed = true;
      return { forced: false };
    },
  };
}
