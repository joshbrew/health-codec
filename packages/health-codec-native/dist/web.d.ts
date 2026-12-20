import type { NativeHealthBridge, NativeRequest, HealthAvailability } from 'health-codec/local/health';
export declare class HealthCodecHealthWeb implements NativeHealthBridge {
    availability(request: NativeRequest): Promise<HealthAvailability>;
    private unavailable;
    readAccess(): Promise<never>;
    requestReadAccess(): Promise<never>;
    readHistory(): Promise<never>;
    beginChanges(): Promise<never>;
    readChanges(): Promise<never>;
    cancel(): Promise<void>;
}
