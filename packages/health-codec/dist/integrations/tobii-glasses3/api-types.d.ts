/** Generated factual API signatures with original JSDoc;full source audit in docs/motion/TOBII-GLASSES3.md. */
import type { Glasses3Json, Glasses3JsonObject, Glasses3GazeData, Glasses3ImuData, Glasses3EventData, Glasses3SyncData, Glasses3Sample } from "./types.js";
export type Glasses3OpenEnum<T extends string> = T | (string & {});
export interface Glasses3Properties {
    /** Native property /.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/.name": string;
    /** Native property /calibrate.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/calibrate.name": string;
    /** Native property /neighborhood.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/neighborhood.name": string;
    /** Native property /neighborhood/ethernet.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/neighborhood/ethernet.name": string;
    /** Native property /neighborhood/ethernet/<SerialNumber>.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/ethernet/${string}.name`]: string;
    /** Native property /neighborhood/ethernet/<SerialNumber>.domain. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/ethernet/${string}.domain`]: string;
    /** Native property /neighborhood/ethernet/<SerialNumber>.ipv4. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/ethernet/${string}.ipv4`]: string;
    /** Native property /neighborhood/ethernet/<SerialNumber>.ipv6. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/ethernet/${string}.ipv6`]: string;
    /** Native property /neighborhood/ethernet/<SerialNumber>.port. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/ethernet/${string}.port`]: number;
    /** Native property /neighborhood/ethernet/<SerialNumber>.hostname. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/ethernet/${string}.hostname`]: string;
    /** Native property /neighborhood/wifi.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/neighborhood/wifi.name": string;
    /** Native property /neighborhood/wifi/<SerialNumber>.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/wifi/${string}.name`]: string;
    /** Native property /neighborhood/wifi/<SerialNumber>.domain. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/wifi/${string}.domain`]: string;
    /** Native property /neighborhood/wifi/<SerialNumber>.ipv4. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/wifi/${string}.ipv4`]: string;
    /** Native property /neighborhood/wifi/<SerialNumber>.ipv6. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/wifi/${string}.ipv6`]: string;
    /** Native property /neighborhood/wifi/<SerialNumber>.port. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/wifi/${string}.port`]: number;
    /** Native property /neighborhood/wifi/<SerialNumber>.hostname. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/neighborhood/wifi/${string}.hostname`]: string;
    /** Native property /network.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network.name": string;
    /** Native property /network.wifi-enable. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network.wifi-enable": boolean;
    /** Native property /network.wifi-hw-enabled. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network.wifi-hw-enabled": boolean;
    /** Native property /network/ethernet.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.name": string;
    /** Native property /network/ethernet.state. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.state": Glasses3OpenEnum<"unknown" | "disconnected" | "config" | "auth" | "ip-config" | "connected" | "disconnecting" | "failed">;
    /** Native property /network/ethernet.state-reason. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.state-reason": Glasses3OpenEnum<"unknown" | "none" | "config-fail" | "auth-fail" | "dhcp-fail" | "config-ip-fail" | "connection-removed" | "user-request" | "carrier" | "access-point-fail">;
    /** Native property /network/ethernet.type. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.type": Glasses3OpenEnum<"unknown" | "ethernet" | "wifi">;
    /** Native property /network/ethernet.mac-address. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.mac-address": string;
    /** Native property /network/ethernet.speed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.speed": number;
    /** Native property /network/ethernet.auto-connect. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.auto-connect": boolean;
    /** Native property /network/ethernet.active-configuration. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.active-configuration": string | null;
    /** Native property /network/ethernet.connected-network. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.connected-network": string;
    /** Native property /network/ethernet.ipv4-address. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.ipv4-address": string;
    /** Native property /network/ethernet.ipv4-gateway. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.ipv4-gateway": string;
    /** Native property /network/ethernet.ipv4-name-servers. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.ipv4-name-servers": readonly Glasses3Json[];
    /** Native property /network/ethernet.ipv6-address. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.ipv6-address": string;
    /** Native property /network/ethernet.ipv6-gateway. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.ipv6-gateway": string;
    /** Native property /network/ethernet.ipv6-name-servers. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet.ipv6-name-servers": readonly Glasses3Json[];
    /** Native property /network/ethernet/configurations.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet/configurations.name": string;
    /** Native property /network/ethernet/configurations/<UUID>.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.name`]: string;
    /** Native property /network/ethernet/configurations/<UUID>.default. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.default`]: boolean;
    /** Native property /network/ethernet/configurations/<UUID>.id. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.id`]: string;
    /** Native property /network/ethernet/configurations/<UUID>.autoconnect. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.autoconnect`]: boolean;
    /** Native property /network/ethernet/configurations/<UUID>.ipv4-method. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv4-method`]: Glasses3OpenEnum<"manual" | "dhcp" | "link-local" | "disable">;
    /** Native property /network/ethernet/configurations/<UUID>.ipv4-address. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv4-address`]: string;
    /** Native property /network/ethernet/configurations/<UUID>.ipv4-gateway. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv4-gateway`]: string;
    /** Native property /network/ethernet/configurations/<UUID>.ipv4-name-servers. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv4-name-servers`]: string;
    /** Native property /network/ethernet/configurations/<UUID>.ipv6-method. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv6-method`]: Glasses3OpenEnum<"manual" | "automatic" | "dhcp" | "link-local" | "ignore">;
    /** Native property /network/ethernet/configurations/<UUID>.ipv6-address. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv6-address`]: string;
    /** Native property /network/ethernet/configurations/<UUID>.ipv6-gateway. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv6-gateway`]: string;
    /** Native property /network/ethernet/configurations/<UUID>.ipv6-name-servers. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv6-name-servers`]: string;
    /** Native property /network/ethernet/configurations/<UUID>.dhcp-server-enable. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.dhcp-server-enable`]: boolean;
    /** Native property /network/ethernet/configurations/<UUID>.dhcp-server-range-low. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.dhcp-server-range-low`]: string | null;
    /** Native property /network/ethernet/configurations/<UUID>.dhcp-server-range-high. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.dhcp-server-range-high`]: string | null;
    /** Native property /network/ethernet/configurations/<UUID>.dhcp-server-lease-time. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}.dhcp-server-lease-time`]: number;
    /** Native property /network/wifi.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.name": string;
    /** Native property /network/wifi.state. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.state": Glasses3OpenEnum<"unknown" | "disconnected" | "config" | "auth" | "ip-config" | "connected" | "disconnecting" | "failed">;
    /** Native property /network/wifi.state-reason. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.state-reason": Glasses3OpenEnum<"unknown" | "none" | "config-fail" | "auth-fail" | "dhcp-fail" | "config-ip-fail" | "connection-removed" | "user-request" | "carrier" | "access-point-fail">;
    /** Native property /network/wifi.type. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.type": Glasses3OpenEnum<"unknown" | "ethernet" | "wifi">;
    /** Native property /network/wifi.mac-address. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.mac-address": string;
    /** Native property /network/wifi.speed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.speed": number;
    /** Native property /network/wifi.auto-connect. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.auto-connect": boolean;
    /** Native property /network/wifi.active-configuration. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.active-configuration": string | null;
    /** Native property /network/wifi.connected-network. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.connected-network": string;
    /** Native property /network/wifi.ipv4-address. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.ipv4-address": string;
    /** Native property /network/wifi.ipv4-gateway. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.ipv4-gateway": string;
    /** Native property /network/wifi.ipv4-name-servers. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.ipv4-name-servers": readonly Glasses3Json[];
    /** Native property /network/wifi.ipv6-address. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.ipv6-address": string;
    /** Native property /network/wifi.ipv6-gateway. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.ipv6-gateway": string;
    /** Native property /network/wifi.ipv6-name-servers. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi.ipv6-name-servers": readonly Glasses3Json[];
    /** Native property /network/wifi/configurations.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi/configurations.name": string;
    /** Native property /network/wifi/configurations/<UUID>.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.name`]: string;
    /** Native property /network/wifi/configurations/<UUID>.default. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.default`]: boolean;
    /** Native property /network/wifi/configurations/<UUID>.id. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.id`]: string;
    /** Native property /network/wifi/configurations/<UUID>.autoconnect. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.autoconnect`]: boolean;
    /** Native property /network/wifi/configurations/<UUID>.ipv4-method. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.ipv4-method`]: Glasses3OpenEnum<"manual" | "dhcp" | "link-local" | "disable">;
    /** Native property /network/wifi/configurations/<UUID>.ipv4-address. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.ipv4-address`]: string;
    /** Native property /network/wifi/configurations/<UUID>.ipv4-gateway. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.ipv4-gateway`]: string;
    /** Native property /network/wifi/configurations/<UUID>.ipv4-name-servers. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.ipv4-name-servers`]: string;
    /** Native property /network/wifi/configurations/<UUID>.ipv6-method. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.ipv6-method`]: Glasses3OpenEnum<"manual" | "automatic" | "dhcp" | "link-local" | "ignore">;
    /** Native property /network/wifi/configurations/<UUID>.ipv6-address. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.ipv6-address`]: string;
    /** Native property /network/wifi/configurations/<UUID>.ipv6-gateway. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.ipv6-gateway`]: string;
    /** Native property /network/wifi/configurations/<UUID>.ipv6-name-servers. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.ipv6-name-servers`]: string;
    /** Native property /network/wifi/configurations/<UUID>.dhcp-server-enable. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.dhcp-server-enable`]: boolean;
    /** Native property /network/wifi/configurations/<UUID>.dhcp-server-range-low. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.dhcp-server-range-low`]: string | null;
    /** Native property /network/wifi/configurations/<UUID>.dhcp-server-range-high. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.dhcp-server-range-high`]: string | null;
    /** Native property /network/wifi/configurations/<UUID>.dhcp-server-lease-time. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.dhcp-server-lease-time`]: number;
    /** Native property /network/wifi/configurations/<UUID>.access-point. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.access-point`]: boolean;
    /** Native property /network/wifi/configurations/<UUID>.ssid. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.ssid`]: string;
    /** Native property /network/wifi/configurations/<UUID>.ssid-name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.ssid-name`]: string;
    /** Native property /network/wifi/configurations/<UUID>.security. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.security`]: Glasses3OpenEnum<"open" | "wpa-psk" | "unknown">;
    /** Native property /network/wifi/configurations/<UUID>.psk. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.psk`]: string;
    /** Native property /network/wifi/configurations/<UUID>.channel. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}.channel`]: number;
    /** Native property /network/wifi/networks.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi/networks.name": string;
    /** Native property /network/wifi/networks/<UUID>.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/networks/${string}.name`]: string;
    /** Native property /network/wifi/networks/<UUID>.ssid. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/networks/${string}.ssid`]: string;
    /** Native property /network/wifi/networks/<UUID>.ssid-name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/networks/${string}.ssid-name`]: string;
    /** Native property /network/wifi/networks/<UUID>.wifi-mode. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/networks/${string}.wifi-mode`]: Glasses3OpenEnum<"infrastructure" | "access-point" | "unknown">;
    /** Native property /network/wifi/networks/<UUID>.max-bitrate. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/networks/${string}.max-bitrate`]: number;
    /** Native property /network/wifi/networks/<UUID>.strength. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/networks/${string}.strength`]: number;
    /** Native property /network/wifi/networks/<UUID>.security. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/networks/${string}.security`]: Glasses3OpenEnum<"open" | "wpa-psk" | "unknown">;
    /** Native property /recorder.current-gaze-frequency. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.current-gaze-frequency": number;
    /** Native property /recorder.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.name": string;
    /** Native property /recorder.visible-name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.visible-name": string;
    /** Native property /recorder.duration. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.duration": number;
    /** Native property /recorder.created. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.created": string;
    /** Native property /recorder.timezone. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.timezone": string;
    /** Native property /recorder.folder. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.folder": string;
    /** Native property /recorder.gaze-samples. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.gaze-samples": number;
    /** Native property /recorder.valid-gaze-samples. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.valid-gaze-samples": number;
    /** Native property /recorder.gaze-overlay. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.gaze-overlay": boolean;
    /** Native property /recorder.uuid. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.uuid": string | null;
    /** Native property /recorder.remaining-time. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder.remaining-time": number;
    /** Native property /recordings.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recordings.name": string;
    /** Native property /recordings/<UUID>.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}.name`]: string;
    /** Native property /recordings/<UUID>.visible-name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}.visible-name`]: string;
    /** Native property /recordings/<UUID>.duration. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}.duration`]: number;
    /** Native property /recordings/<UUID>.created. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}.created`]: string;
    /** Native property /recordings/<UUID>.timezone. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}.timezone`]: string;
    /** Original count;-1 means unavailable. Unsafe64-bit JSON integers fail visibly instead of rounding. */
    readonly [path: `/recordings/${string}.gaze-samples`]: number;
    /** Original count;-1 means unavailable. No sentinel normalization. */
    readonly [path: `/recordings/${string}.valid-gaze-samples`]: number;
    /** Native property /recordings/<UUID>.gaze-overlay. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}.gaze-overlay`]: boolean;
    /** Native property /recordings/<UUID>.folder. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}.folder`]: string;
    /** Native property /recordings/<UUID>.http-path. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}.http-path`]: string;
    /** Native property /recordings/<UUID>.rtsp-path. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}.rtsp-path`]: string;
    /** Native property /rudimentary.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/rudimentary.name": string;
    /** Native property /rudimentary.scene-scale. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/rudimentary.scene-scale": number;
    /** Native property /rudimentary.scene-quality. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/rudimentary.scene-quality": number;
    /** Native property /rudimentary.gaze-sample. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/rudimentary.gaze-sample": Glasses3Sample<"gaze", Glasses3GazeData>;
    /** Native property /rudimentary.sync-port-sample. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/rudimentary.sync-port-sample": Glasses3Sample<"syncport", Glasses3SyncData>;
    /** Native property /rudimentary.imu-sample. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/rudimentary.imu-sample": Glasses3Sample<"imu", Glasses3ImuData>;
    /** Native property /rudimentary.event-sample. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/rudimentary.event-sample": Glasses3Sample<"event", Glasses3EventData>;
    /** Native property /settings.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/settings.name": string;
    /** Configured gaze frequency;not proof of rudimentary signal emission rate. */
    readonly "/settings.gaze-frequency": number;
    /** Native property /settings.gaze-overlay. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/settings.gaze-overlay": boolean;
    /** Native property /settings.mute-audio. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/settings.mute-audio": boolean;
    /** Native property /system.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system.name": string;
    /** Reported recording-unit firmware version. No implicit firmware migration. */
    readonly "/system.version": string;
    /** Exact reported serial;null means not detected. This is not authenticated hardware identity. */
    readonly "/system.recording-unit-serial": string | null;
    /** Native property /system.head-unit-serial. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system.head-unit-serial": string;
    /** Native property /system.time. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system.time": string;
    /** Native property /system.timezone. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system.timezone": string;
    /** Native property /system.ntp-is-enabled. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system.ntp-is-enabled": boolean;
    /** Native property /system.ntp-is-synchronized. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system.ntp-is-synchronized": boolean;
    /** Native property /system/battery.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/battery.name": string;
    /** Native property /system/battery.level. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/battery.level": number;
    /** Native property /system/battery.remaining-time. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/battery.remaining-time": number;
    /** Native property /system/battery.charging. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/battery.charging": boolean;
    /** Native property /system/battery.state. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/battery.state": Glasses3OpenEnum<"full" | "good" | "low" | "verylow" | "unknown">;
    /** Native property /system/headunit.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/headunit.name": string;
    /** Native property /system/headunit.connection-state. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/headunit.connection-state": Glasses3OpenEnum<"connected" | "disconnected" | "unknown">;
    /** Native property /system/hwtests.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/hwtests.name": string;
    /** Native property /system/hwtests.running. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/hwtests.running": boolean;
    /** Native property /system/hwtests.result. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/hwtests.result": Glasses3JsonObject;
    /** Native property /system/scenecamera.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/scenecamera.name": string;
    /** Native property /system/scenecamera.autoexposure-change-speed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/scenecamera.autoexposure-change-speed": number;
    /** Native property /system/scenecamera.autoexposure-gaze-spot-size. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/scenecamera.autoexposure-gaze-spot-size": number;
    /** Native property /system/scenecamera.autoexposure-gaze-spot-weight. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/scenecamera.autoexposure-gaze-spot-weight": number;
    /** Native property /system/scenecamera.zoomed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/scenecamera.zoomed": boolean;
    /** Native property /system/scenecamera.zoom-x. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/scenecamera.zoom-x": number;
    /** Native property /system/scenecamera.zoom-y. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/scenecamera.zoom-y": number;
    /** Native property /system/storage.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/storage.name": string;
    /** Native property /system/storage.free. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/storage.free": number;
    /** Native property /system/storage.size. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/storage.size": number;
    /** Native property /system/storage.remaining-time. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/storage.remaining-time": number;
    /** Native property /system/storage.space-state. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/storage.space-state": Glasses3OpenEnum<"good" | "low" | "verylow" | "unknown">;
    /** Native property /system/storage.card-state. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/storage.card-state": Glasses3OpenEnum<"not-inserted" | "not-available" | "read-only" | "available" | "failure">;
    /** Native property /system/storage.busy. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/storage.busy": boolean;
    /** Native property /upgrade.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/upgrade.name": string;
    /** Native property /upgrade.in-progress. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/upgrade.in-progress": boolean;
    /** Native property /webrtc.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/webrtc.name": string;
    /** Native property /webrtc/<UUID>.current-gaze-frequency. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}.current-gaze-frequency`]: number;
    /** Native property /webrtc/<UUID>.name. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}.name`]: string;
    /** Native property /webrtc/<UUID>.turn-server. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}.turn-server`]: string;
    /** Native property /webrtc/<UUID>.stun-server. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}.stun-server`]: string;
    /** Native property /webrtc/<UUID>.iframe-stream. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}.iframe-stream`]: boolean;
}
export interface Glasses3Actions {
    /** Native action /!remote-host. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/!remote-host": {
        readonly args: readonly [];
        readonly result: string;
    };
    /** Native action /calibrate!run. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/calibrate!run": {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /calibrate!calibrate. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/calibrate!calibrate": {
        readonly args: readonly [arg0: boolean];
        readonly result: string;
    };
    /** Native action /calibrate!emit-markers. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/calibrate!emit-markers": {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /network!reset. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network!reset": {
        readonly args: readonly [];
        readonly result: null;
    };
    /** Native action /network/ethernet!create-config. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet!create-config": {
        readonly args: readonly [arg0: string];
        readonly result: string;
    };
    /** Native action /network/ethernet!connect. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet!connect": {
        readonly args: readonly [arg0: string];
        readonly result: boolean;
    };
    /** Native action /network/ethernet!disconnect. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet!disconnect": {
        readonly args: readonly [];
        readonly result: null;
    };
    /** Native action /network/ethernet/configurations!find-by-id. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet/configurations!find-by-id": {
        readonly args: readonly [arg0: string];
        readonly result: readonly Glasses3Json[];
    };
    /** Native action /network/ethernet/configurations/<UUID>!save. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}!save`]: {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /network/ethernet/configurations/<UUID>!restore. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}!restore`]: {
        readonly args: readonly [];
        readonly result: null;
    };
    /** Native action /network/ethernet/configurations/<UUID>!delete. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/ethernet/configurations/${string}!delete`]: {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /network/wifi!connect-network. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi!connect-network": {
        readonly args: readonly [arg0: string, arg1: string];
        readonly result: boolean;
    };
    /** Native action /network/wifi!scan. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi!scan": {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /network/wifi!create-config. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi!create-config": {
        readonly args: readonly [arg0: string];
        readonly result: string;
    };
    /** Native action /network/wifi!connect. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi!connect": {
        readonly args: readonly [arg0: string];
        readonly result: boolean;
    };
    /** Native action /network/wifi!disconnect. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi!disconnect": {
        readonly args: readonly [];
        readonly result: null;
    };
    /** Native action /network/wifi/configurations!find-by-id. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi/configurations!find-by-id": {
        readonly args: readonly [arg0: string];
        readonly result: readonly Glasses3Json[];
    };
    /** Native action /network/wifi/configurations/<UUID>!save. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}!save`]: {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /network/wifi/configurations/<UUID>!restore. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}!restore`]: {
        readonly args: readonly [];
        readonly result: null;
    };
    /** Native action /network/wifi/configurations/<UUID>!delete. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/network/wifi/configurations/${string}!delete`]: {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /network/wifi/networks!find-by-ssid. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi/networks!find-by-ssid": {
        readonly args: readonly [arg0: string];
        readonly result: readonly Glasses3Json[];
    };
    /** Native action /recorder!start. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder!start": {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /recorder!stop. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder!stop": {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /recorder!cancel. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder!cancel": {
        readonly args: readonly [];
        readonly result: null;
    };
    /** Native action /recorder!snapshot. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder!snapshot": {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /recorder!send-event. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder!send-event": {
        readonly args: readonly [arg0: string, arg1: Glasses3JsonObject];
        readonly result: boolean;
    };
    /** Native action /recorder!meta-insert. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder!meta-insert": {
        readonly args: readonly [arg0: string, arg1: string | null];
        readonly result: boolean;
    };
    /** Native action /recorder!meta-lookup. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder!meta-lookup": {
        readonly args: readonly [arg0: string];
        readonly result: string | null;
    };
    /** Native action /recorder!meta-keys. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder!meta-keys": {
        readonly args: readonly [];
        readonly result: readonly string[];
    };
    /** Native action /recordings!delete. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recordings!delete": {
        readonly args: readonly [arg0: string];
        readonly result: boolean;
    };
    /** Native action /recordings/<UUID>!move. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}!move`]: {
        readonly args: readonly [arg0: string];
        readonly result: boolean;
    };
    /** Native Base64 metadata string;null removes the key. No automatic deletion. */
    readonly [path: `/recordings/${string}!meta-insert`]: {
        readonly args: readonly [arg0: string, arg1: string | null];
        readonly result: boolean;
    };
    /** Native action /recordings/<UUID>!meta-lookup. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}!meta-lookup`]: {
        readonly args: readonly [arg0: string];
        readonly result: string | null;
    };
    /** Native action /recordings/<UUID>!meta-keys. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/recordings/${string}!meta-keys`]: {
        readonly args: readonly [];
        readonly result: readonly string[];
    };
    /** Explicitly enables rudimentary emission for6seconds;common readers renew at5seconds while active. */
    readonly "/rudimentary!keepalive": {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /rudimentary!send-event. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/rudimentary!send-event": {
        readonly args: readonly [arg0: string, arg1: Glasses3JsonObject];
        readonly result: boolean;
    };
    /** Native action /rudimentary!calibrate. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/rudimentary!calibrate": {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /system!set-time. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system!set-time": {
        readonly args: readonly [arg0: string];
        readonly result: boolean;
    };
    /** Native action /system!set-timezone. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system!set-timezone": {
        readonly args: readonly [arg0: string];
        readonly result: boolean;
    };
    /** Native action /system!use-ntp. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system!use-ntp": {
        readonly args: readonly [arg0: boolean];
        readonly result: boolean;
    };
    /** Native action /system!available-gaze-frequencies. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system!available-gaze-frequencies": {
        readonly args: readonly [];
        readonly result: readonly number[];
    };
    /** Native action /system/hwtests!run. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/hwtests!run": {
        readonly args: readonly [];
        readonly result: boolean;
    };
    /** Native action /system/scenecamera!zoom-on. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/scenecamera!zoom-on": {
        readonly args: readonly [arg0: number, arg1: number];
        readonly result: string;
    };
    /** Native action /system/scenecamera!zoom-off. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/scenecamera!zoom-off": {
        readonly args: readonly [];
        readonly result: string;
    };
    /** Native action /webrtc!delete. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/webrtc!delete": {
        readonly args: readonly [arg0: string];
        readonly result: boolean;
    };
    /** Native action /webrtc!create. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/webrtc!create": {
        readonly args: readonly [];
        readonly result: string;
    };
    /** Native action /webrtc!play. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/webrtc!play": {
        readonly args: readonly [arg0: string];
        readonly result: string;
    };
    /** Native action /webrtc/<UUID>!send-event. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}!send-event`]: {
        readonly args: readonly [arg0: string, arg1: Glasses3JsonObject];
        readonly result: boolean;
    };
    /** Native action /webrtc/<UUID>!start. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}!start`]: {
        readonly args: readonly [arg0: string];
        readonly result: boolean;
    };
    /** Native action /webrtc/<UUID>!keepalive. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}!keepalive`]: {
        readonly args: readonly [];
        readonly result: null;
    };
    /** Native action /webrtc/<UUID>!setup. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}!setup`]: {
        readonly args: readonly [];
        readonly result: string;
    };
    /** Native action /webrtc/<UUID>!add-ice-candidate. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}!add-ice-candidate`]: {
        readonly args: readonly [arg0: number, arg1: string];
        readonly result: null;
    };
    /** Native action /webrtc/<UUID>!get-ice-candidates. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}!get-ice-candidates`]: {
        readonly args: readonly [];
        readonly result: readonly Glasses3Json[];
    };
}
export interface Glasses3Signals {
    /** Native signal /:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/:child-added": readonly [arg0: string];
    /** Native signal /:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/:child-removed": readonly [arg0: string];
    /** Native signal /calibrate:marker. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/calibrate:marker": readonly [
        arg0: number,
        arg1: readonly Glasses3Json[],
        arg2: readonly Glasses3Json[]
    ];
    /** Native signal /neighborhood:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/neighborhood:child-added": readonly [arg0: string];
    /** Native signal /neighborhood:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/neighborhood:child-removed": readonly [arg0: string];
    /** Native signal /neighborhood/ethernet:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/neighborhood/ethernet:child-added": readonly [arg0: string];
    /** Native signal /neighborhood/ethernet:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/neighborhood/ethernet:child-removed": readonly [arg0: string];
    /** Native signal /neighborhood/wifi:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/neighborhood/wifi:child-added": readonly [arg0: string];
    /** Native signal /neighborhood/wifi:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/neighborhood/wifi:child-removed": readonly [arg0: string];
    /** Native signal /network:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network:child-added": readonly [arg0: string];
    /** Native signal /network:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network:child-removed": readonly [arg0: string];
    /** Native signal /network/ethernet:connected. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet:connected": readonly [];
    /** Native signal /network/ethernet:state-change. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet:state-change": readonly [
        arg0: string,
        arg1: string
    ];
    /** Native signal /network/ethernet:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet:child-added": readonly [arg0: string];
    /** Native signal /network/ethernet:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet:child-removed": readonly [arg0: string];
    /** Native signal /network/ethernet/configurations:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet/configurations:child-added": readonly [
        arg0: string
    ];
    /** Native signal /network/ethernet/configurations:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/ethernet/configurations:child-removed": readonly [
        arg0: string
    ];
    /** Native signal /network/wifi:connected. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi:connected": readonly [];
    /** Native signal /network/wifi:state-change. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi:state-change": readonly [arg0: string, arg1: string];
    /** Native signal /network/wifi:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi:child-added": readonly [arg0: string];
    /** Native signal /network/wifi:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi:child-removed": readonly [arg0: string];
    /** Native signal /network/wifi/configurations:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi/configurations:child-added": readonly [arg0: string];
    /** Native signal /network/wifi/configurations:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi/configurations:child-removed": readonly [
        arg0: string
    ];
    /** Native signal /network/wifi/networks:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi/networks:child-added": readonly [arg0: string];
    /** Native signal /network/wifi/networks:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/network/wifi/networks:child-removed": readonly [arg0: string];
    /** Native signal /recorder:started. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder:started": readonly [arg0: string];
    /** Native signal /recorder:stopped. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recorder:stopped": readonly [arg0: string];
    /** Native signal /recordings:scan-done. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recordings:scan-done": readonly [];
    /** Native signal /recordings:scan-start. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recordings:scan-start": readonly [];
    /** Native signal /recordings:deleted. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recordings:deleted": readonly [arg0: string];
    /** Native signal /recordings:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recordings:child-added": readonly [arg0: string];
    /** Native signal /recordings:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/recordings:child-removed": readonly [arg0: string];
    /** Native signal /rudimentary:event. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/rudimentary:event": readonly [
        timestamp: number,
        data: Glasses3EventData
    ];
    /** Explicit downscaled Base64 JPEG stream. Never subscribed by common sensor getters. */
    readonly "/rudimentary:scene": readonly [
        timestamp: number,
        jpegBase64: string
    ];
    /** Native gaze object and device seconds;missing/null fields retain tracking-invalid meaning. No UTC conversion. */
    readonly "/rudimentary:gaze": readonly [
        timestamp: number,
        data: Glasses3GazeData
    ];
    /** Native signal /rudimentary:sync-port. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/rudimentary:sync-port": readonly [
        timestamp: number,
        data: Glasses3SyncData
    ];
    /** Native axes and device seconds;no coordinate rotation or unit conversion. */
    readonly "/rudimentary:imu": readonly [
        timestamp: number,
        data: Glasses3ImuData
    ];
    /** Native signal /settings:changed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/settings:changed": readonly [arg0: string];
    /** Native signal /system:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system:child-added": readonly [arg0: string];
    /** Native signal /system:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system:child-removed": readonly [arg0: string];
    /** Native signal /system/battery:state-changed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/battery:state-changed": readonly [
        arg0: string,
        arg1: boolean
    ];
    /** Native signal /system/headunit:connection-state-changed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/headunit:connection-state-changed": readonly [arg0: string];
    /** Native signal /system/hwtests:done. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/hwtests:done": readonly [arg0: number];
    /** Native signal /system/scenecamera:changed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/scenecamera:changed": readonly [arg0: string];
    /** Native signal /system/storage:state-changed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/storage:state-changed": readonly [
        arg0: string,
        arg1: string
    ];
    /** Native signal /system/storage:busy-changed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/system/storage:busy-changed": readonly [arg0: boolean];
    /** Native signal /upgrade:progress. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/upgrade:progress": readonly [arg0: number, arg1: number];
    /** Native signal /upgrade:completed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/upgrade:completed": readonly [arg0: boolean];
    /** Native signal /webrtc:child-added. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/webrtc:child-added": readonly [arg0: string];
    /** Native signal /webrtc:child-removed. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly "/webrtc:child-removed": readonly [arg0: string];
    /** Native signal /webrtc/<UUID>:event. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}:event`]: readonly [
        arg0: number,
        arg1: Glasses3JsonObject
    ];
    /** Native signal /webrtc/<UUID>:gaze. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}:gaze`]: readonly [
        arg0: number,
        arg1: Glasses3JsonObject
    ];
    /** Native signal /webrtc/<UUID>:sync-port. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}:sync-port`]: readonly [
        arg0: number,
        arg1: Glasses3JsonObject
    ];
    /** Native signal /webrtc/<UUID>:imu. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}:imu`]: readonly [
        arg0: number,
        arg1: Glasses3JsonObject
    ];
    /** Native signal /webrtc/<UUID>:timed-out. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}:timed-out`]: readonly [];
    /** Native signal /webrtc/<UUID>:new-ice-candidate. Source-specific values remain unchanged;unsupported firmware fails explicitly. */
    readonly [path: `/webrtc/${string}:new-ice-candidate`]: readonly [
        arg0: number,
        arg1: string
    ];
}
export interface Glasses3WritableProperties {
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/network.wifi-enable": boolean;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/network/ethernet.auto-connect": boolean;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.id`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.autoconnect`]: boolean;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv4-method`]: Glasses3OpenEnum<"manual" | "dhcp" | "link-local" | "disable">;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv4-address`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv4-gateway`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv4-name-servers`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv6-method`]: Glasses3OpenEnum<"manual" | "automatic" | "dhcp" | "link-local" | "ignore">;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv6-address`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv6-gateway`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.ipv6-name-servers`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.dhcp-server-enable`]: boolean;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.dhcp-server-range-low`]: string | null;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.dhcp-server-range-high`]: string | null;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/ethernet/configurations/${string}.dhcp-server-lease-time`]: number;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/network/wifi.auto-connect": boolean;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.id`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.autoconnect`]: boolean;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.ipv4-method`]: Glasses3OpenEnum<"manual" | "dhcp" | "link-local" | "disable">;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.ipv4-address`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.ipv4-gateway`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.ipv4-name-servers`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.ipv6-method`]: Glasses3OpenEnum<"manual" | "automatic" | "dhcp" | "link-local" | "ignore">;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.ipv6-address`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.ipv6-gateway`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.ipv6-name-servers`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.dhcp-server-enable`]: boolean;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.dhcp-server-range-low`]: string | null;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.dhcp-server-range-high`]: string | null;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.dhcp-server-lease-time`]: number;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.access-point`]: boolean;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.ssid`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.ssid-name`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.security`]: Glasses3OpenEnum<"open" | "wpa-psk" | "unknown">;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.psk`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/network/wifi/configurations/${string}.channel`]: number;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/recorder.visible-name": string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/recorder.folder": string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/recordings/${string}.visible-name`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/rudimentary.scene-scale": number;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/rudimentary.scene-quality": number;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/settings.gaze-frequency": number;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/settings.gaze-overlay": boolean;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/settings.mute-audio": boolean;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/system/scenecamera.autoexposure-change-speed": number;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/system/scenecamera.autoexposure-gaze-spot-size": number;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly "/system/scenecamera.autoexposure-gaze-spot-weight": number;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/webrtc/${string}.turn-server`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/webrtc/${string}.stun-server`]: string;
    /** Explicit native write;no automatic retry,readback or hidden setting change. */
    readonly [path: `/webrtc/${string}.iframe-stream`]: boolean;
}
export type Glasses3ObjectPath = `/` | `/calibrate` | `/neighborhood` | `/neighborhood/ethernet` | `/neighborhood/ethernet/${string}` | `/neighborhood/wifi` | `/neighborhood/wifi/${string}` | `/network` | `/network/ethernet` | `/network/ethernet/configurations` | `/network/ethernet/configurations/${string}` | `/network/wifi` | `/network/wifi/configurations` | `/network/wifi/configurations/${string}` | `/network/wifi/networks` | `/network/wifi/networks/${string}` | `/recorder` | `/recordings` | `/recordings/${string}` | `/rudimentary` | `/settings` | `/system` | `/system/battery` | `/system/headunit` | `/system/hwtests` | `/system/scenecamera` | `/system/storage` | `/upgrade` | `/webrtc` | `/webrtc/${string}`;
