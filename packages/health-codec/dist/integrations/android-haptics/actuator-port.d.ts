import { type HapticsMessagePort, type HapticsMessagePortHost, type HapticsBootstrap, type HapticsBootstrapCallbacks, type HapticsBootstrapOptions } from "../../local/haptics-port.js";
export type AndroidActuatorProtocol = "vibrator" | "vibrator-manager";
/** Browser MessagePort or an injected compatible port. It remains caller-owned until host.close(). */
export interface AndroidActuatorPort extends HapticsMessagePort {
}
export interface AndroidActuatorPortHost<P extends AndroidActuatorPort = AndroidActuatorPort, T extends AndroidActuatorProtocol = AndroidActuatorProtocol> extends HapticsMessagePortHost<P> {
    /** Exact native session family;cannot be switched or rebound on a used port. */
    readonly protocol: T;
}
export interface AndroidActuatorBootstrap extends HapticsBootstrap {
}
export interface AndroidActuatorBootstrapCallbacks<T extends AndroidActuatorProtocol> extends Omit<HapticsBootstrapCallbacks, "onHost"> {
    readonly protocol: T;
    /** A new explicit native offer,never playback replay. Concrete host owns the transferred port lifetime. */
    readonly onHost: (host: AndroidActuatorPortHost<MessagePort, T>) => void | Promise<void>;
}
export interface AndroidActuatorBootstrapOptions<T extends AndroidActuatorProtocol> extends HapticsBootstrapOptions {
    readonly protocol: T;
}
/** Bind one explicitly transferred native port to its unguessable native token and session family.
 * Returns an inert request host suitable for createAndroidVibratorBridge or createAndroidVibratorManagerBridge.
 * Uses 15 ordinary request credits plus a reserved close credit;no automatic retries,login,SDK install or playback.
 * Frames are bounded to 1 Mi UTF-16 units,131072 values and depth64. Native SDK/target gates remain authoritative.
 * Reusing the same port/token/protocol returns the same host,including its closed tombstone;another binding throws busy.
 * Closing the transport aborts pending requests;it does not by itself acknowledge native motor cancellation.
 */
export declare function createAndroidActuatorPortHost<P extends AndroidActuatorPort, T extends AndroidActuatorProtocol>(port: P, token: string, options: {
    readonly protocol: T;
}): AndroidActuatorPortHost<P, T>;
/** Install in the trusted top frame before native AndroidActuatorWebView.offer().
 * Native arms a fresh token before transferring a protocol-bound port to its exact allowed origin.
 * onHost can connect the selected device asynchronously. A failing callback closes that host and invokes onError.
 * The listener survives native lifecycle loss for a fresh explicit offer;it never reconnects or replays playback.
 * Pagehide,abort or close removes listeners/arm slot and closes the current host. No timer runs while idle.
 */
export declare function installAndroidActuatorBootstrap<T extends AndroidActuatorProtocol>(window: Window, options: AndroidActuatorBootstrapCallbacks<T>): AndroidActuatorBootstrap;
/** One-shot bootstrap with a bounded wait (default10s),retaining the accepted host's page/abort lifetime.
 * Install before the native page-finished/offer hook. A timeout releases the top-frame arm slot.
 */
export declare function waitForAndroidActuatorHost<T extends AndroidActuatorProtocol>(window: Window, options: AndroidActuatorBootstrapOptions<T>): Promise<AndroidActuatorPortHost<MessagePort, T>>;
