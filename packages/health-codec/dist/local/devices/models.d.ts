import type { DevicePacket, DecoderSettings } from './types.js';
/** Native counts with known channel names. Calibration is explicit; samples are never silently converted to volts or physical acceleration. */
export type SampleDevicePacket<Stream extends string, Channels extends string, Metadata extends object> = Omit<DevicePacket, 'kind' | 'stream' | 'samples' | 'metadata'> & {
    kind: 'samples';
    stream: Stream;
    samples: Record<Channels, Float64Array>;
    metadata: Metadata & Record<string, unknown>;
};
type Eeg16Channel = 'eeg1' | 'eeg2' | 'eeg3' | 'eeg4' | 'eeg5' | 'eeg6' | 'eeg7' | 'eeg8' | 'eeg9' | 'eeg10' | 'eeg11' | 'eeg12' | 'eeg13' | 'eeg14' | 'eeg15' | 'eeg16';
type Eeg32Channel = Eeg16Channel | 'eeg17' | 'eeg18' | 'eeg19' | 'eeg20' | 'eeg21' | 'eeg22' | 'eeg23' | 'eeg24' | 'eeg25' | 'eeg26' | 'eeg27' | 'eeg28' | 'eeg29' | 'eeg30' | 'eeg31' | 'eeg32';
type Eeg128Channel = Eeg32Channel | 'eeg33' | 'eeg34' | 'eeg35' | 'eeg36' | 'eeg37' | 'eeg38' | 'eeg39' | 'eeg40' | 'eeg41' | 'eeg42' | 'eeg43' | 'eeg44' | 'eeg45' | 'eeg46' | 'eeg47' | 'eeg48' | 'eeg49' | 'eeg50' | 'eeg51' | 'eeg52' | 'eeg53' | 'eeg54' | 'eeg55' | 'eeg56' | 'eeg57' | 'eeg58' | 'eeg59' | 'eeg60' | 'eeg61' | 'eeg62' | 'eeg63' | 'eeg64' | 'eeg65' | 'eeg66' | 'eeg67' | 'eeg68' | 'eeg69' | 'eeg70' | 'eeg71' | 'eeg72' | 'eeg73' | 'eeg74' | 'eeg75' | 'eeg76' | 'eeg77' | 'eeg78' | 'eeg79' | 'eeg80' | 'eeg81' | 'eeg82' | 'eeg83' | 'eeg84' | 'eeg85' | 'eeg86' | 'eeg87' | 'eeg88' | 'eeg89' | 'eeg90' | 'eeg91' | 'eeg92' | 'eeg93' | 'eeg94' | 'eeg95' | 'eeg96' | 'eeg97' | 'eeg98' | 'eeg99' | 'eeg100' | 'eeg101' | 'eeg102' | 'eeg103' | 'eeg104' | 'eeg105' | 'eeg106' | 'eeg107' | 'eeg108' | 'eeg109' | 'eeg110' | 'eeg111' | 'eeg112' | 'eeg113' | 'eeg114' | 'eeg115' | 'eeg116' | 'eeg117' | 'eeg118' | 'eeg119' | 'eeg120' | 'eeg121' | 'eeg122' | 'eeg123' | 'eeg124' | 'eeg125' | 'eeg126' | 'eeg127' | 'eeg128';
type FreeEegChannels<C extends 16 | 32 | 128> = C extends 16 ? Eeg16Channel : C extends 32 ? Eeg32Channel : Eeg128Channel;
export type Eeg8Channel = 'eeg1' | 'eeg2' | 'eeg3' | 'eeg4' | 'eeg5' | 'eeg6' | 'eeg7' | 'eeg8';
/** Nine samples/channel, 24-bit count representation, nominal 250 Hz. Status bytes and all nine native counters are retained. */
export type Ads131m08Packet = SampleDevicePacket<'ads131m08', Eeg8Channel, {
    counters: Uint8Array;
    status: Uint8Array;
    representation: 'legacy-offset-binary' | 'signed-24-be';
}>;
/** One sample/channel and six IMU axes. Nominal rate is firmware/profile-specific; electrode/IMU gains require explicit calibration. */
export type FreeEegPacket<Channels extends 16 | 32 | 128 = 16 | 32 | 128> = SampleDevicePacket<`freeeeg${Channels}`, FreeEegChannels<Channels> | 'ax' | 'ay' | 'az' | 'gx' | 'gy' | 'gz', {
    imu: 'native-counts';
    calibrationRequired: true;
}>;
/** One to seven eight-channel records; signed interpretation is opt-in and unscaled. */
export type CognixionPacket = SampleDevicePacket<'cognixion-one', Eeg8Channel, {
    counters: Uint8Array;
    status: Uint8Array;
    representation: 'signed-24-be-explicit' | 'unsigned-24-be-unscaled';
}>;
/** 32 red and infrared samples in count units; the custom firmware's nominal cadence is 96 Hz.
 * dieTemperatureC is null for an invalid fractional nibble. This is sensor die temperature, not inferred body temperature.
 */
export type Max3010xPacket = SampleDevicePacket<'max3010x', 'red' | 'infrared', {
    adcBits: 18 | 19 | 24;
    layout: 'red-ir' | 'legacy-alternating-pairs';
    dieTemperatureC: number | null;
    temperatureIntegerRaw: number;
    temperatureFractionRaw: number;
}>;
/** Twenty six-axis samples, nominal 100 Hz, signed native counts. Full-scale range is required before conversion; temperatureRaw is unconverted. */
export type Mpu6050Packet = SampleDevicePacket<'mpu6050', 'ax' | 'ay' | 'az' | 'gx' | 'gy' | 'gz', {
    temperatureRaw: number;
    rangeRequired: true;
}>;
/** Three native integer/fraction pairs. Physical fields exist only when explicit decimal widths and pressure scale were provided. */
export type EnvironmentPacket = SampleDevicePacket<'bme280-firmware' | 'bmp280-firmware', 'temperatureInteger' | 'temperatureFraction' | 'pressureInteger' | 'pressureFraction', {
    header: Uint8Array;
    conversion: 'integer-fraction-pairs' | NonNullable<DecoderSettings['environmentDecimals']>;
}> & {
    samples: Partial<Record<'humidityInteger' | 'humidityFraction' | 'temperature' | 'pressure' | 'humidity', Float64Array>>;
};
/** One optical sample per channel, nominal 40 Hz. ratio=null when the infrared denominator is zero; ratioValid states this explicitly. */
export type BlueberryPacket<Stream extends string = string> = SampleDevicePacket<Stream, 'red' | 'infrared' | 'infrared2', {
    prefix: Uint8Array;
    ratio: number | null;
    ratioValid: boolean;
}>;
/** Cyton transmits one eight-electrode bank per packet. Daisy banks alternate and are not simultaneous samples.
 * ax/ay/az exist only for the accelerometer footer. Native deviceTime exists only for supported timestamp footers.
 */
export type CytonPacket = Omit<SampleDevicePacket<'cyton-board-bank' | 'cyton-daisy-bank', Eeg16Channel, {
    packetType: number;
    aux: Uint8Array;
    bank: 0 | 1;
    firmwareAveraged: boolean;
    counterZeroMayBeStartupInvalid: boolean;
    auxPrefix?: Uint8Array;
}>, 'samples'> & {
    samples: Partial<Record<Eeg16Channel | 'ax' | 'ay' | 'az', Float64Array>>;
};
export interface MuseChannelMap {
    eeg0: 'TP9';
    eeg1: 'AF7';
    eeg2: 'AF8';
    eeg3: 'TP10';
    eeg4: 'AUX';
    ppg0: 'ambient';
    ppg1: 'infrared';
    ppg2: 'red';
    accelerometer: 'x' | 'y' | 'z';
    gyroscope: 'x' | 'y' | 'z';
}
/** Muse optical/electrical channels stay in native counts; metadata supplies the documented conversion coefficient where known.
 * EEG:12 samples/packet at nominal256Hz; PPG:6 at64Hz; IMU:3 at52Hz. Counter is a device packet counter, not UTC.
 */
export type MuseSamplePacket<S extends keyof MuseChannelMap> = SampleDevicePacket<`muse-${S}`, MuseChannelMap[S], {
    calibration?: {
        microvoltsPerCount: 0.48828125;
    } | {
        gPerCount: 0.0000610352;
    } | {
        degreesPerSecondPerCount: 0.0074768;
    };
}>;
/** Fuel gauge millivolts/battery percent are explicit projections of retained raw words; temperatureRaw has no invented Celsius conversion. */
export type MuseTelemetryPacket = Omit<DevicePacket, 'stream' | 'metadata'> & {
    stream: 'muse-telemetry';
    metadata: {
        batteryRaw: number;
        batteryPercent: number;
        fuelGaugeRaw: number;
        fuelGaugeMillivolts: number;
        unknownWord: number;
        temperatureRaw: number;
    } & Record<string, unknown>;
};
/** A control fragment is UTF-8 text, not an independently complete command response. Use the stateful control decoder to assemble messages. */
export type MuseControlPacket = Omit<DevicePacket, 'stream' | 'metadata'> & {
    kind: 'log';
    stream: 'muse-control';
    text: string;
    metadata: {
        fragment: true;
        padding: Uint8Array;
    } & Record<string, unknown>;
};
export type MusePacket<S extends keyof MuseChannelMap | 'telemetry' | 'control'> = S extends keyof MuseChannelMap ? MuseSamplePacket<S> : S extends 'telemetry' ? MuseTelemetryPacket : MuseControlPacket;
export {};
