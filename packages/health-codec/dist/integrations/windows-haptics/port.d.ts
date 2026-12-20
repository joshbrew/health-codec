import { type HapticsMessagePort, type HapticsMessagePortHost } from "../../local/haptics-port.js";
export interface WindowsInputHapticsPort extends HapticsMessagePort {
}
export interface WindowsInputHapticsPortHost<P extends WindowsInputHapticsPort = WindowsInputHapticsPort> extends HapticsMessagePortHost<P> {
    readonly protocol: "windows-input-haptics";
}
/** Structural chrome.webview API. The caller's native extensions remain available on the accepted host. */
export interface WindowsInputWebView {
    postMessage(message: string): void;
    addEventListener(type: "message", listener: (event: MessageEvent) => void): void;
    removeEventListener(type: "message", listener: (event: MessageEvent) => void): void;
}
export interface WindowsInputWebViewHost<W extends WindowsInputWebView = WindowsInputWebView> extends WindowsInputHapticsPortHost {
    readonly webview: W;
}
export interface WindowsInputHapticsBootstrap {
    readonly closed: boolean;
    close(): void;
}
export interface WindowsInputHapticsBootstrapOptions<W extends WindowsInputWebView = WindowsInputWebView> {
    /** Omit to use this top frame's chrome.webview. Does not import a WebView SDK. */
    readonly webview?: W;
    readonly signal?: AbortSignal;
    /** Native arm-to-offer budget;default10s. No timer runs while idle. */
    readonly transferTimeoutMs?: number;
    readonly onHost: (host: WindowsInputWebViewHost<W>) => void | Promise<void>;
    readonly onError?: (error: unknown) => void;
}
/** Bind one explicitly supplied port/token. Shared protocol engine has15 ordinary credits and a reserved close.
 * Same port/token returns its same host,including a closed tombstone. Rebinding a used port throws busy.
 * Disconnect the device for native stop/release acknowledgement before closing this transport.
 */
export declare function createWindowsInputHapticsPortHost<P extends WindowsInputHapticsPort>(port: P, token: string): WindowsInputHapticsPortHost<P>;
/** Install before native OfferAsync. Native arms only the trusted top frame,then offers its channel.
 * Callback failure closes the host;native lifecycle loss requires a fresh explicit offer. No playback replay.
 */
export declare function installWindowsInputHapticsBootstrap<W extends WindowsInputWebView = WindowsInputWebView>(window: Window, options: WindowsInputHapticsBootstrapOptions<W>): WindowsInputHapticsBootstrap;
/** One-shot native handoff;default10s. Retains accepted host's page/abort lifetime and concrete WebView type. */
export declare function waitForWindowsInputHapticsHost<W extends WindowsInputWebView = WindowsInputWebView>(window: Window, options?: {
    readonly webview?: W;
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
}): Promise<WindowsInputWebViewHost<W>>;
