import {
  notificationDevice,
  type NotificationSourceOptions,
  type NotificationConnection,
} from "../../api/notification.js";
import {
  createBrainAliveDecoder,
  type BrainAliveOptions,
  type BrainAliveReading,
} from "./codec.js";
/** Common EEG/motion/events over host-owned BA_FLEX notifications. Connect/start/stop remain the host's concrete typed native tools. */
export function brainAliveDevice<Input, C extends NotificationConnection>(
  options: BrainAliveOptions & NotificationSourceOptions<Input, C>,
) {
  const config = {
    ...options,
    scale: options.scale ? { ...options.scale } : undefined,
  };
  createBrainAliveDecoder(config);
  return notificationDevice(
    "brainalive",
    options,
    () => createBrainAliveDecoder(config),
    {
      eeg: (r: BrainAliveReading) => (r.kind === "signal" ? r.eeg : undefined),
      accelerometer: (r: BrainAliveReading) =>
        r.kind === "signal" ? r.accelerometer : undefined,
      gyroscope: (r: BrainAliveReading) =>
        r.kind === "signal" ? r.gyroscope : undefined,
      events: (r: BrainAliveReading) => r,
    },
  );
}
