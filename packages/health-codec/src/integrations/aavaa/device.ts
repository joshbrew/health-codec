import {
  notificationDevice,
  type NotificationSourceOptions,
  type NotificationConnection,
} from "../../api/notification.js";
import {
  createAavaaV3Decoder,
  AavaaV3Error,
  type AavaaV3Options,
  type AavaaV3Notification,
} from "./codec.js";
export type AavaaV3Metric = "eeg" | "emg" | "ecg" | "eog";
/** One host-verified electrical role, plus complete notification events. Same analog rows are not asserted to be four distinct modalities.
 * Supply only normal signal-mode notifications; status/impedance controls belong to the concrete native host API.
 */
export function aavaaV3Device<
  const Metric extends AavaaV3Metric,
  Input,
  C extends NotificationConnection,
>(
  metric: Metric,
  options: AavaaV3Options & NotificationSourceOptions<Input, C>,
) {
  if (!["eeg", "emg", "ecg", "eog"].includes(metric))
    throw new AavaaV3Error("input");
  const config = {
    floatByteOrder: options.floatByteOrder,
    tickByteOrder: options.tickByteOrder,
    scale: options.scale ? { ...options.scale } : undefined,
  };
  createAavaaV3Decoder(config);
  const selected = (r: AavaaV3Notification) => r.batch?.electrical;
  const routes = {
    [metric]: selected,
    events: (r: AavaaV3Notification) => r,
  } as { [K in Metric]: typeof selected } & {
    events: (r: AavaaV3Notification) => AavaaV3Notification;
  };
  return notificationDevice(
    "aavaa-v3",
    options,
    () => createAavaaV3Decoder(config),
    routes,
  );
}
