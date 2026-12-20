import type { DeviceReading } from './client.js';
import type { DevicePacket } from './types.js';
import type {
  Ads131m08Packet,
  BlueberryPacket,
  CognixionPacket,
  CytonPacket,
  EnvironmentPacket,
  FreeEegPacket,
  Max3010xPacket,
  Mpu6050Packet,
  MuseChannelMap,
  MusePacket,
} from './models.js';

/** The second nRF bank preserves routing metadata and addresses electrodes 9–16. */
export type NrfSecondBankPacket = Omit<Ads131m08Packet, 'stream' | 'samples'> & {
  stream: 'ads131m08-bank2';
  samples: Record<'eeg9' | 'eeg10' | 'eeg11' | 'eeg12' | 'eeg13' | 'eeg14' | 'eeg15' | 'eeg16', Float64Array>;
};
type NrfPacket<S extends string> = S extends 'eeg'
  ? Ads131m08Packet
  : S extends 'eeg2'
    ? NrfSecondBankPacket
    : S extends 'ppg'
      ? Max3010xPacket
      : S extends 'imu'
        ? Mpu6050Packet
        : S extends 'environment'
          ? EnvironmentPacket
          : DevicePacket;
/** Expected native decoder outputs for a literal registered profile and characteristic.
 * Dynamic firmware/text formats remain DevicePacket. Transport IDs and decoder stream names are intentionally distinct.
 * Custom decoders supplied at setup must honor this same profile/characteristic contract.
 */
export type ProfilePacket<Id extends string, Stream extends string = string> = Id extends 'muse'
  ? Stream extends keyof MuseChannelMap | 'telemetry' | 'control'
    ? MusePacket<Stream>
    : DevicePacket
  : Id extends 'nrf5x' | 'nrf5x-singleended'
    ? NrfPacket<Stream>
    : Id extends 'blueberry'
      ? BlueberryPacket<'blueberry'>
      : Id extends 'blueberry2'
        ? Stream extends 'long' | 'short'
          ? BlueberryPacket<`blueberry2-${Stream}`>
          : DevicePacket
        : Id extends 'freeeeg16'
          ? FreeEegPacket<16>
          : Id extends 'freeeeg32' | 'freeeeg32-optical'
            ? FreeEegPacket<32>
            : Id extends 'freeeeg128'
              ? FreeEegPacket<128>
              : Id extends 'cognixion-one'
                ? CognixionPacket
                : Id extends 'cyton' | 'cyton-daisy'
                  ? CytonPacket
                  : Id extends 'ads131m08'
                    ? Ads131m08Packet
                    : Id extends 'max3010x'
                      ? Max3010xPacket
                      : Id extends 'mpu6050'
                        ? Mpu6050Packet
                        : Id extends 'bme280'
                          ? EnvironmentPacket
                          : DevicePacket;

/** Full original reading, with the selected registered packet shape; raw bytes are never replaced by a projection. */
export type ProfileReading<Id extends string, Stream extends string> = Omit<
  DeviceReading,
  'profileId' | 'stream' | 'packet'
> & {
  profileId: Id;
  stream: Stream;
  packet: ProfilePacket<Id, Stream>;
};
type SerialSample<Id extends string> = Id extends 'nrf5x' | 'nrf5x-singleended'
  ? Ads131m08Packet | NrfSecondBankPacket | Max3010xPacket | Mpu6050Packet | EnvironmentPacket
  : ProfilePacket<Id>;
type AsSample<P> = P extends { kind: 'samples' }
  ? P
  : P & { kind: 'samples'; samples: Record<string, Float64Array> };
/** Serial event records are not promoted to samples. Text-based/custom firmware channel names remain dynamic. */
export type ProfileSerialReading<Id extends string, Metric extends string> = Omit<
  DeviceReading,
  'profileId' | 'packet'
> & {
  profileId: Id;
  packet: Metric extends 'events'
    ? DevicePacket & { kind: 'status' | 'log' | 'unknown' }
    : AsSample<SerialSample<Id>>;
};
