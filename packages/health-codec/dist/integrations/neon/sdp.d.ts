import { type NeonSensorName, type NeonStreamDescriptor } from './models.js';
export interface NeonSdpSelection {
    readonly descriptor: NeonStreamDescriptor;
    readonly control: string | undefined;
    readonly sessionControl: string | undefined;
    readonly media: string;
}
/** Bounded SDP selection: exactly one matching track, or an explicit payload type. Preserve full SDP and fmtp without inventing codec defaults. */
export declare function parseNeonSdp(text: string, sensor: NeonSensorName, payloadType?: number): NeonSdpSelection;
