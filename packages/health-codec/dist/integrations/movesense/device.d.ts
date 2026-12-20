import type { HealthMetric } from '../../api/types.js';
import { type MovesenseOptions, type MovesenseConnection, type MovesenseCloseReport, type MovesenseResponse } from './client.js';
import { type MovesenseReading, type MovesenseStream } from './protocol.js';
type Setup = Partial<Pick<MovesenseOptions, 'source' | 'expectedSerial' | 'openLink'>>;
type Native<S> = S extends MovesenseStream<infer T> ? T : never;
/** Only mapped getters appear, with the selected firmware's exact native data hints. Common getter/stream completion unsubscribes; disconnect closes the owned link.
 * Host-pinned identity/link factory cannot be retargeted by request setup. Full typed GSP tools remain on .api.connection().
 */
export declare function movesenseDevice<const Mapping extends Partial<Record<HealthMetric, MovesenseStream<unknown>>>>(mapping: Mapping, options?: Omit<MovesenseOptions, 'source' | 'expectedSerial' | 'openLink' | 'onReading' | 'onError' | 'signal'> & Setup): import("../../api/callback.js").CallbackDeviceDefinition<Partial<Pick<MovesenseOptions, "expectedSerial" | "openLink" | "source">>, Omit<MovesenseConnection, "close"> & {
    close(): Promise<void>;
    readonly lastCloseReport: MovesenseCloseReport | undefined;
}, MovesenseReading<unknown>, { [K in Extract<keyof Mapping, "accelerometer" | "activity" | "audio" | "bloodPressure" | "bodyComposition" | "cadence" | "devices" | "ecg" | "eda" | "eeg" | "emg" | "eog" | "events" | "force" | "gaze" | "glucose" | "gyroscope" | "heartRate" | "hrv" | "hydration" | "imaging" | "lipids" | "magnetometer" | "nirs" | "nutrition" | "oxygenSaturation" | "power" | "ppg" | "pressure" | "profile" | "pupil" | "respiration" | "sleep" | "speed" | "steps" | "temperature" | "torque" | "video" | "weight">]: {
    select: (r: MovesenseReading) => Native<Mapping[K]> | undefined;
    start: (c: Omit<MovesenseConnection, "close"> & {
        close(): Promise<void>;
        readonly lastCloseReport: MovesenseCloseReport | undefined;
    }) => Promise<void>;
    stop: (c: Omit<MovesenseConnection, "close"> & {
        close(): Promise<void>;
        readonly lastCloseReport: MovesenseCloseReport | undefined;
    }) => Promise<MovesenseResponse | undefined>;
}; }>;
export {};
