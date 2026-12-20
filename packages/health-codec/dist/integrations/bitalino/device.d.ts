import type { HealthMetric } from '../../api/types.js';
import type { BitalinoChannel, BitalinoModel } from './codec.js';
import type { BitalinoOptions, BitalinoConnection, BitalinoBatch } from './client.js';
type Setup<M extends BitalinoModel> = Omit<BitalinoOptions<M>, 'model' | 'channels' | 'sampleRateHz'>;
/** Typed common device with only mapped getters (e.g. {ecg:[0],emg:[1]}).
 * Selecting an ADC channel does not prove sensor identity or calibrate counts. All mapped channels
 * are acquired together; each getter consumes a new batch and raw retains every selected channel.
 * Host-pinned source/openPort cannot be retargeted by setup. start opens an idle port;
 * the first read starts acquisition. disconnect sends a best-effort stop and releases the port.
 */
export declare function bitalinoDevice<const Model extends BitalinoModel, const Mapping extends Partial<Record<HealthMetric, readonly BitalinoChannel[]>>>(model: Model, mapping: Mapping, options: Pick<BitalinoOptions<Model>, 'sampleRateHz'> & Partial<Setup<Model>>): import("../../api/pull.js").PullDeviceDefinition<Partial<Setup<Model>>, BitalinoConnection<Model>, BitalinoBatch, { [K in Extract<keyof Mapping, "accelerometer" | "activity" | "audio" | "bloodPressure" | "bodyComposition" | "cadence" | "devices" | "ecg" | "eda" | "eeg" | "emg" | "eog" | "events" | "force" | "gaze" | "glucose" | "gyroscope" | "heartRate" | "hrv" | "hydration" | "imaging" | "lipids" | "magnetometer" | "nirs" | "nutrition" | "oxygenSaturation" | "power" | "ppg" | "pressure" | "profile" | "pupil" | "respiration" | "sleep" | "speed" | "steps" | "temperature" | "torque" | "video" | "weight">]: {
    read: (c: BitalinoConnection<Model>) => Promise<BitalinoBatch>;
    select: (b: BitalinoBatch) => BitalinoBatch;
}; }>;
export {};
