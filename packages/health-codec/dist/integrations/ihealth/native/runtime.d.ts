import type { IHealthSdkModel, IHealthSdkPlatform, IHealthSdkEmitter, IHealthSdkLoader } from './types.js';
/** Current selected native module/event contracts,pinned to vendor commit2bd39df. No automatic aliases for other models or historical JS wrapper APIs. */
export declare const iHealthSdkModels: Readonly<{
    BP3L: Readonly<{
        module: "BP3LModule";
        profile: "BPProfileModule";
        androidEvent: "event_notify_bp3l";
        iosEvent: "BP3L.MODULE.NOTIFY";
    }>;
    BP5S: Readonly<{
        module: "BP5SModule";
        profile: "BPProfileModule";
        androidEvent: "event_notify_bp5s";
        iosEvent: "BP5S.MODULE.NOTIFY";
    }>;
    HS2: Readonly<{
        module: "HS2Module";
        profile: "HSProfileModule";
        androidEvent: "event_notify_hs2";
        iosEvent: "HS2.MODULE.NOTIFY";
    }>;
    PO3: Readonly<{
        module: "PO3Module";
        profile: "POProfileModule";
        androidEvent: "event_notify_po3";
        iosEvent: "event_notify_po3";
    }>;
}>;
export declare function iHealthSdkModel(model: IHealthSdkModel): Readonly<{
    module: "BP3LModule";
    profile: "BPProfileModule";
    androidEvent: "event_notify_bp3l";
    iosEvent: "BP3L.MODULE.NOTIFY";
}> | Readonly<{
    module: "BP5SModule";
    profile: "BPProfileModule";
    androidEvent: "event_notify_bp5s";
    iosEvent: "BP5S.MODULE.NOTIFY";
}> | Readonly<{
    module: "HS2Module";
    profile: "HSProfileModule";
    androidEvent: "event_notify_hs2";
    iosEvent: "HS2.MODULE.NOTIFY";
}> | Readonly<{
    module: "PO3Module";
    profile: "POProfileModule";
    androidEvent: "event_notify_po3";
    iosEvent: "event_notify_po3";
}>;
/** Inert,optional React Native binding. getModule resolves actual NativeModules/TurboModules only when a device starts.
 * createEmitter should construct new NativeEventEmitter(nativeModule) then;the emitter owns add/remove listener accounting.
 * Do not pass vendor JS forwarding wrappers:some pre-register listeners,provide aliases or silently no-op if native linkage is missing.
 */
export declare function createIHealthSdkRuntime(options: {
    readonly platform: IHealthSdkPlatform;
    readonly getModule: (name: string) => unknown;
    readonly createEmitter: (nativeModule: object) => IHealthSdkEmitter;
}): IHealthSdkLoader;
