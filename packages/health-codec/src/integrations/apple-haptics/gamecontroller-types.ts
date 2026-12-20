import type {
  CoreHapticsBridge,
  CoreHapticsCapabilitiesBase,
  CoreHapticsEvent,
  CoreHapticsRequests,
  CoreHapticsResponses,
  CoreHapticsOpened,
  AppleHapticsOptions,
  AppleHapticsConnection,
} from "./native-types.js";
/** Raw SDK locality ID is the only selection key. nativeName is optional descriptive metadata. */
export interface GameControllerLocality {
  readonly id: string;
  readonly nativeName?:
    | "default"
    | "all"
    | "handles"
    | "leftHandle"
    | "rightHandle"
    | "triggers"
    | "leftTrigger"
    | "rightTrigger";
}
export interface GameControllerInfo {
  /** Ephemeral native connection ID,not an index,vendor serial or persistent account identity. */ readonly id: string;
  readonly vendorName?: string;
  readonly productCategory: string;
  readonly playerIndex: number;
  readonly isSnapshot: boolean;
  readonly supportedLocalities: readonly GameControllerLocality[];
}
export interface GameControllerTarget {
  readonly controllerId: string;
  readonly localityId: string;
}
export interface GameControllerCapabilities extends CoreHapticsCapabilitiesBase {
  readonly scope: "controller-locality";
  readonly supportsHaptics: true;
  readonly supportsAudio: "unknown";
  readonly physicalOutput: "unknown";
  readonly controllerId: string;
  readonly localityId: string;
  readonly controller: GameControllerInfo;
  readonly parameterAttributes: "unavailable-for-controller";
}
export interface GameControllerHapticsEvent extends CoreHapticsEvent {
  readonly controllerId: string;
  readonly localityId: string;
}
export interface GameControllerInventoryEvent {
  readonly kind: "controller-connected" | "controller-disconnected";
  readonly controller: GameControllerInfo;
}
export type GameControllerHapticsRequests = Omit<
  CoreHapticsRequests,
  "open" | "capabilities"
> & {
  readonly discover: Record<string, never>;
  readonly capabilities: { readonly target: GameControllerTarget };
  readonly open: CoreHapticsRequests["open"] & {
    readonly target: GameControllerTarget;
  };
};
export type GameControllerHapticsResponses =
  CoreHapticsResponses<GameControllerCapabilities> & {
    readonly discover: readonly GameControllerInfo[];
  };
export interface GameControllerHapticsBridge {
  request<M extends keyof GameControllerHapticsRequests>(
    method: M,
    request: GameControllerHapticsRequests[M],
  ): Promise<GameControllerHapticsResponses[M]>;
  subscribe(callback: (event: GameControllerHapticsEvent) => void): () => void;
  /** Passive OS inventory events. Query discover first;empty discovery need not mean unsupported hardware. */
  subscribeControllers(
    callback: (event: GameControllerInventoryEvent) => void,
  ): () => void;
}
export type GameControllerEngineBridge =
  CoreHapticsBridge<GameControllerCapabilities>;
export interface GameControllerHapticsOptions<
  B extends GameControllerHapticsBridge = GameControllerHapticsBridge,
> extends Omit<
  AppleHapticsOptions<GameControllerEngineBridge>,
  "bridge" | "onEvent"
> {
  readonly bridge: B;
  readonly target: GameControllerTarget;
  /** Source-ordered invocation;not awaited. Async rejection uses the shared onCallbackError hook. */
  readonly onEvent?: (event: GameControllerHapticsEvent) => void;
}
export interface GameControllerHapticsConnection<
  B extends GameControllerHapticsBridge = GameControllerHapticsBridge,
> extends Omit<AppleHapticsConnection<GameControllerEngineBridge>, "api"> {
  readonly api: {
    readonly bridge: B;
    readonly opened: CoreHapticsOpened<GameControllerCapabilities>;
  };
}
