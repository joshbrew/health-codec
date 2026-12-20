import {decodeMax3010x,decodeMuse,decodeAds131m08,decodeFreeEeg,decodeMpu6050,decodeEnvironment} from 'health-codec/local/devices';
declare const bytes:Uint8Array;
const ppg=decodeMax3010x(bytes)[0];
const red:Float64Array=ppg.samples.red;const temperature:number|null=ppg.metadata.dieTemperatureC;void red;void temperature;
// @ts-expect-error Optical counts are typed arrays, not a scalar normalized amplitude.
const scalar:number=ppg.samples.red;void scalar;
// @ts-expect-error This optical decoder does not create an EEG electrode.
ppg.samples.eeg1;
const eeg=decodeMuse(bytes,'eeg1')[0];const af7:Float64Array=eeg.samples.AF7;void af7;
// @ts-expect-error A concrete Muse characteristic selects its actual electrode/channel.
eeg.samples.TP9;
const telemetry=decodeMuse(bytes,'telemetry')[0];const battery:number=telemetry.metadata.batteryPercent;void battery;
const ads=decodeAds131m08(bytes)[0];const counterBytes:Uint8Array=ads.metadata.counters;void counterBytes;
const free=decodeFreeEeg(bytes,16)[0];const last:Float64Array=free.samples.eeg16;void last;
// @ts-expect-error A 16-channel decoder does not manufacture a 17th electrode.
free.samples.eeg17;
const imu=decodeMpu6050(bytes)[0];const axis:Float64Array=imu.samples.gx;void axis;
const environment=decodeEnvironment(bytes)[0];const maybeTemperature:Float64Array|undefined=environment.samples.temperature;void maybeTemperature;
