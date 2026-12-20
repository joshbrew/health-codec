import { type WebGazerCalibrationTarget, type WebGazerNativeFrame, type WebGazerProfile } from "./types.js";
/** Audited WebGazer3.5.3 public/runtime surface,not an arbitrary RPC dispatcher. */
export interface WebGazerSdk {
    params: Record<string, unknown>;
    begin(onFail?: () => void): Promise<unknown>;
    resume(): Promise<unknown>;
    pause(): unknown;
    end(): unknown;
    setGazeListener(listener: (data: unknown, elapsedTime: number) => void): unknown;
    clearGazeListener(): unknown;
    removeMouseEventListeners(): unknown;
    setRegression(name: string): unknown;
    saveDataAcrossSessions(enabled: boolean): unknown;
    applyKalmanFilter(enabled: boolean): unknown;
    recordScreenPosition(x: number, y: number, type: string): unknown;
    getTracker(): {
        getPositions(): unknown;
    };
    getRegression(): {
        getData(): unknown[];
        init(): unknown;
    }[];
}
/** Owned realm resources. Tests can model the SDK lifetime without substituting a device implementation. */
export interface WebGazerEnvironment {
    cancelAnimationFrames(): void;
    stopTracks(): boolean;
    cameraPixels(): number;
}
export declare function webGazerEngine(sdk: WebGazerSdk, profile: WebGazerProfile, env: WebGazerEnvironment): {
    start: () => Promise<void>;
    read: (target?: Required<WebGazerCalibrationTarget>) => Promise<WebGazerNativeFrame>;
    calibration: () => Promise<readonly import("./types.js").WebGazerCalibrationSample[]>;
    reset: () => Promise<void>;
    close(): Promise<{
        cameraTracksStopped: boolean;
        runtimeEndCalled: boolean;
    }>;
};
