import { createHealthApi } from "health-codec/api";
import {
  brainFlowProfileDevice,
  brainFlowProfiles,
  groupBrainFlowProfileBatch,
} from "health-codec-node/profiles";
const source = {
    targetUserId: "u",
    connectionId: "c",
    deviceId: "d",
    transport: "brainflow",
  },
  native = { libraryPath: "explicit", source };
const api = createHealthApi({
  iron: brainFlowProfileDevice("ironbci-32", { metrics: ["ecg", "emg"] }),
  knight: brainFlowProfileDevice("neuropawn-knight"),
  imu: brainFlowProfileDevice("neuropawn-knight-imu"),
  listener: brainFlowProfileDevice("biolistener", {
    metrics: ["eeg", "gyroscope", "temperature"],
  }),
});
await api.device("iron").start({ ...native, params: { serial_port: "COM3" } });
// @ts-expect-error Serial path is required even with a profile-owned board ID.
api.device("iron").start(native);
const knight = api.device("knight"),
  rejectedGain = {
    ...native,
    params: { serial_port: "COM3", other_info: '{"gain":6}' },
  };
// @ts-expect-error Ignored native gain options are rejected by this profile.
knight.start(rejectedGain);
// @ts-expect-error Base Knight has no IMU getter.
api.device("knight").getAccelerometer();
const field: "other_channels" =
  brainFlowProfiles["neuropawn-knight-imu"].metrics.accelerometer.field;
void field;
const result = await api.device("imu").getMagnetometer();
if (result.status === "ok") {
  const values: Float64Array = result.data.magnetometer.channels[0].values,
    status: Float64Array = result.raw.channels[9].values;
  const grouped = groupBrainFlowProfileBatch(
    result.raw,
    api.device("imu").api.profile(),
  );
  void [values, status, grouped.data.eeg];
}
await api.device("listener").start({
  ...native,
  allowDiscovery: true,
  params: { ip_address: "127.0.0.1", ip_port: 12345 },
});
const listener = api.device("listener"),
  missingAcceptance = {
    ...native,
    params: { ip_address: "127.0.0.1", ip_port: 12345 },
  };
// @ts-expect-error A local bind address does not pin a device; acceptance is explicit.
listener.start(missingAcceptance);
// @ts-expect-error Bind address and first tried port must be explicit.
api.device("listener").start({ ...native, allowDiscovery: true });
// @ts-expect-error No inferred pulse metric from the BioListener electrical rows.
api.device("listener").getHeartRate();
// @ts-expect-error Only the three selected metrics are exposed on this handle.
api.device("listener").getEcg();
await api.device("listener").start({
  ...native,
  playback: true,
  params: { file: "signals.tsv", file_aux: "motion.tsv" },
});
const ready = await api.device("listener").api.connection().ready;
const battery: number | undefined =
  ready.descriptors[0].metadata.description.battery_channel;
void battery;
const auxOnly = createHealthApi({
  aux: brainFlowProfileDevice("biolistener", { metrics: ["gyroscope"] }),
}).device("aux");
await auxOnly.start({
  ...native,
  playback: true,
  params: { file_aux: "motion.tsv" },
});
const missingAuxFile = {
  ...native,
  playback: true as const,
  params: { file: "signals.tsv" },
};
// @ts-expect-error Selected auxiliary metrics need their own file;the default preset file cannot substitute.
listener.start(missingAuxFile);
