import type { LocalBufferOptions } from '../../api/local.js';
import type { NeurosityFactory, NeurositySetup, NeurosityConnection } from './sdk/client.js';
import type { NeurosityEegStream, NeurosityEventStream, NeurositySdk, NeurosityReading, NeurosityReadingFor } from './sdk/models.js';
/** Setup may omit values pinned by the host's factory. Identity mismatches fail before creating an SDK. */
export type NeurosityDeviceSetup<Sdk extends NeurositySdk> = Partial<NeurositySetup<Sdk>>;
/** Common EEG/motion/events workflow. Default EEG is rawUnfiltered; raw is device-filtered.
 * .api.connection().sdk preserves the exact supplied SDK type, including native controls and model-specific operations.
 * SDK cloud authentication and fallback remain real cloud access, even when Bluetooth carries samples.
 */
export declare function neurosityDevice<Sdk extends NeurositySdk, Eeg extends NeurosityEegStream = 'rawUnfiltered'>(options: NeurosityFactory<Sdk> & LocalBufferOptions & Partial<NeurositySetup<Sdk>> & {
    readonly eeg?: Eeg;
    readonly events?: readonly NeurosityEventStream[];
}): import("../../api/callback.js").CallbackDeviceDefinition<Partial<NeurositySetup<Sdk>>, NeurosityConnection<Sdk>, NeurosityReading, {
    eeg: {
        select: (r: NeurosityReading) => import("./sdk/models.js").NeurosityStreamMap[Eeg] | undefined;
        start: (c: NeurosityConnection<Sdk>) => void;
        stop: (c: NeurosityConnection<Sdk>) => void;
    };
    accelerometer: {
        select: (r: NeurosityReading) => import("./sdk/models.js").NeurosityAccelerometer | undefined;
        start: (c: NeurosityConnection<Sdk>) => void;
        stop: (c: NeurosityConnection<Sdk>) => void;
    };
    events: {
        select: (r: NeurosityReading) => NeurosityReadingFor<"calm"> | NeurosityReadingFor<"focus"> | NeurosityReadingFor<"osVersion"> | NeurosityReadingFor<"settings"> | NeurosityReadingFor<"signalQuality"> | NeurosityReadingFor<"signalQualityV2"> | NeurosityReadingFor<"status"> | NeurosityReadingFor<"streamingState"> | undefined;
        start: (c: NeurosityConnection<Sdk>) => void;
        stop: (c: NeurosityConnection<Sdk>) => void;
    };
}>;
