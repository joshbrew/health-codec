export declare const glasses3Objects: readonly ["/", "/calibrate", "/neighborhood", "/neighborhood/ethernet", "/neighborhood/ethernet/<SerialNumber>", "/neighborhood/wifi", "/neighborhood/wifi/<SerialNumber>", "/network", "/network/ethernet", "/network/ethernet/configurations", "/network/ethernet/configurations/<UUID>", "/network/wifi", "/network/wifi/configurations", "/network/wifi/configurations/<UUID>", "/network/wifi/networks", "/network/wifi/networks/<UUID>", "/recorder", "/recordings", "/recordings/<UUID>", "/rudimentary", "/settings", "/system", "/system/battery", "/system/headunit", "/system/hwtests", "/system/scenecamera", "/system/storage", "/upgrade", "/webrtc", "/webrtc/<UUID>"];
export declare const glasses3Protocol: readonly [{
    readonly path: "/.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/!remote-host";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "string";
}, {
    readonly path: "/:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/calibrate.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/calibrate!run";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/calibrate!calibrate";
    readonly kind: "action";
    readonly args: readonly ["boolean"];
    readonly result: "string";
}, {
    readonly path: "/calibrate!emit-markers";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/calibrate:marker";
    readonly kind: "signal";
    readonly args: readonly ["real", "array", "array"];
}, {
    readonly path: "/neighborhood.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/neighborhood:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/neighborhood/ethernet.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/ethernet:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/neighborhood/ethernet:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/neighborhood/ethernet/<SerialNumber>.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/ethernet/<SerialNumber>.domain";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/ethernet/<SerialNumber>.ipv4";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/ethernet/<SerialNumber>.ipv6";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/ethernet/<SerialNumber>.port";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/ethernet/<SerialNumber>.hostname";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/wifi.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/wifi:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/neighborhood/wifi:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/neighborhood/wifi/<SerialNumber>.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/wifi/<SerialNumber>.domain";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/wifi/<SerialNumber>.ipv4";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/wifi/<SerialNumber>.ipv6";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/wifi/<SerialNumber>.port";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/neighborhood/wifi/<SerialNumber>.hostname";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network.wifi-enable";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network.wifi-hw-enabled";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network!reset";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: null;
}, {
    readonly path: "/network:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network/ethernet.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.state";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["unknown", "disconnected", "config", "auth", "ip-config", "connected", "disconnecting", "failed"];
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.state-reason";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["unknown", "none", "config-fail", "auth-fail", "dhcp-fail", "config-ip-fail", "connection-removed", "user-request", "carrier", "access-point-fail"];
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.type";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["unknown", "ethernet", "wifi"];
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.mac-address";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.speed";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.auto-connect";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.active-configuration";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: true;
}, {
    readonly path: "/network/ethernet.connected-network";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.ipv4-address";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.ipv4-gateway";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.ipv4-name-servers";
    readonly kind: "property";
    readonly type: "array";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.ipv6-address";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.ipv6-gateway";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet.ipv6-name-servers";
    readonly kind: "property";
    readonly type: "array";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet!create-config";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "string";
}, {
    readonly path: "/network/ethernet!connect";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "boolean";
}, {
    readonly path: "/network/ethernet!disconnect";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: null;
}, {
    readonly path: "/network/ethernet:connected";
    readonly kind: "signal";
    readonly args: readonly [];
}, {
    readonly path: "/network/ethernet:state-change";
    readonly kind: "signal";
    readonly args: readonly ["enum", "enum"];
}, {
    readonly path: "/network/ethernet:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network/ethernet:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network/ethernet/configurations.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations!find-by-id";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "array";
}, {
    readonly path: "/network/ethernet/configurations:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network/ethernet/configurations:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.default";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.id";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.autoconnect";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.ipv4-method";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: true;
    readonly values: readonly ["manual", "dhcp", "link-local", "disable"];
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.ipv4-address";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.ipv4-gateway";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.ipv4-name-servers";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.ipv6-method";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: true;
    readonly values: readonly ["manual", "automatic", "dhcp", "link-local", "ignore"];
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.ipv6-address";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.ipv6-gateway";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.ipv6-name-servers";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.dhcp-server-enable";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.dhcp-server-range-low";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: true;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.dhcp-server-range-high";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: true;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>.dhcp-server-lease-time";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>!save";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/network/ethernet/configurations/<UUID>!restore";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: null;
}, {
    readonly path: "/network/ethernet/configurations/<UUID>!delete";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/network/wifi.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.state";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["unknown", "disconnected", "config", "auth", "ip-config", "connected", "disconnecting", "failed"];
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.state-reason";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["unknown", "none", "config-fail", "auth-fail", "dhcp-fail", "config-ip-fail", "connection-removed", "user-request", "carrier", "access-point-fail"];
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.type";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["unknown", "ethernet", "wifi"];
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.mac-address";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.speed";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.auto-connect";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.active-configuration";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: true;
}, {
    readonly path: "/network/wifi.connected-network";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.ipv4-address";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.ipv4-gateway";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.ipv4-name-servers";
    readonly kind: "property";
    readonly type: "array";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.ipv6-address";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.ipv6-gateway";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi.ipv6-name-servers";
    readonly kind: "property";
    readonly type: "array";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi!connect-network";
    readonly kind: "action";
    readonly args: readonly ["string", "string"];
    readonly result: "boolean";
}, {
    readonly path: "/network/wifi!scan";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/network/wifi!create-config";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "string";
}, {
    readonly path: "/network/wifi!connect";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "boolean";
}, {
    readonly path: "/network/wifi!disconnect";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: null;
}, {
    readonly path: "/network/wifi:connected";
    readonly kind: "signal";
    readonly args: readonly [];
}, {
    readonly path: "/network/wifi:state-change";
    readonly kind: "signal";
    readonly args: readonly ["enum", "enum"];
}, {
    readonly path: "/network/wifi:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network/wifi:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network/wifi/configurations.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations!find-by-id";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "array";
}, {
    readonly path: "/network/wifi/configurations:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network/wifi/configurations:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network/wifi/configurations/<UUID>.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.default";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.id";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.autoconnect";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.ipv4-method";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: true;
    readonly values: readonly ["manual", "dhcp", "link-local", "disable"];
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.ipv4-address";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.ipv4-gateway";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.ipv4-name-servers";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.ipv6-method";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: true;
    readonly values: readonly ["manual", "automatic", "dhcp", "link-local", "ignore"];
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.ipv6-address";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.ipv6-gateway";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.ipv6-name-servers";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.dhcp-server-enable";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.dhcp-server-range-low";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: true;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.dhcp-server-range-high";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: true;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.dhcp-server-lease-time";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.access-point";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.ssid";
    readonly kind: "property";
    readonly type: "bytes";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.ssid-name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.security";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: true;
    readonly values: readonly ["open", "wpa-psk", "unknown"];
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.psk";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>.channel";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/configurations/<UUID>!save";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/network/wifi/configurations/<UUID>!restore";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: null;
}, {
    readonly path: "/network/wifi/configurations/<UUID>!delete";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/network/wifi/networks.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/networks!find-by-ssid";
    readonly kind: "action";
    readonly args: readonly ["bytes"];
    readonly result: "array";
}, {
    readonly path: "/network/wifi/networks:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network/wifi/networks:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/network/wifi/networks/<UUID>.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/networks/<UUID>.ssid";
    readonly kind: "property";
    readonly type: "bytes";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/networks/<UUID>.ssid-name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/networks/<UUID>.wifi-mode";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["infrastructure", "access-point", "unknown"];
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/networks/<UUID>.max-bitrate";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/networks/<UUID>.strength";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/network/wifi/networks/<UUID>.security";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["open", "wpa-psk", "unknown"];
    readonly nullable: false;
}, {
    readonly path: "/recorder.current-gaze-frequency";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recorder.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recorder.visible-name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/recorder.duration";
    readonly kind: "property";
    readonly type: "real";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recorder.created";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recorder.timezone";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recorder.folder";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/recorder.gaze-samples";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recorder.valid-gaze-samples";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recorder.gaze-overlay";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recorder.uuid";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: true;
}, {
    readonly path: "/recorder.remaining-time";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recorder!start";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/recorder!stop";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/recorder!cancel";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: null;
}, {
    readonly path: "/recorder!snapshot";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/recorder!send-event";
    readonly kind: "action";
    readonly args: readonly ["string", "object"];
    readonly result: "boolean";
}, {
    readonly path: "/recorder!meta-insert";
    readonly kind: "action";
    readonly args: readonly ["string", "bytes"];
    readonly result: "boolean";
}, {
    readonly path: "/recorder!meta-lookup";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "bytes";
}, {
    readonly path: "/recorder!meta-keys";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "array";
}, {
    readonly path: "/recorder:started";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/recorder:stopped";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/recordings.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recordings!delete";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "boolean";
}, {
    readonly path: "/recordings:scan-done";
    readonly kind: "signal";
    readonly args: readonly [];
}, {
    readonly path: "/recordings:scan-start";
    readonly kind: "signal";
    readonly args: readonly [];
}, {
    readonly path: "/recordings:deleted";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/recordings:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/recordings:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/recordings/<UUID>.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recordings/<UUID>.visible-name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/recordings/<UUID>.duration";
    readonly kind: "property";
    readonly type: "real";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recordings/<UUID>.created";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recordings/<UUID>.timezone";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recordings/<UUID>.gaze-samples";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recordings/<UUID>.valid-gaze-samples";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recordings/<UUID>.gaze-overlay";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recordings/<UUID>.folder";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recordings/<UUID>.http-path";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recordings/<UUID>.rtsp-path";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/recordings/<UUID>!move";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "boolean";
}, {
    readonly path: "/recordings/<UUID>!meta-insert";
    readonly kind: "action";
    readonly args: readonly ["string", "bytes"];
    readonly result: "boolean";
}, {
    readonly path: "/recordings/<UUID>!meta-lookup";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "bytes";
}, {
    readonly path: "/recordings/<UUID>!meta-keys";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "array";
}, {
    readonly path: "/rudimentary.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/rudimentary.scene-scale";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/rudimentary.scene-quality";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/rudimentary.gaze-sample";
    readonly kind: "property";
    readonly type: "object";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/rudimentary.sync-port-sample";
    readonly kind: "property";
    readonly type: "object";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/rudimentary.imu-sample";
    readonly kind: "property";
    readonly type: "object";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/rudimentary.event-sample";
    readonly kind: "property";
    readonly type: "object";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/rudimentary!keepalive";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/rudimentary!send-event";
    readonly kind: "action";
    readonly args: readonly ["string", "object"];
    readonly result: "boolean";
}, {
    readonly path: "/rudimentary!calibrate";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/rudimentary:event";
    readonly kind: "signal";
    readonly args: readonly ["real", "object"];
}, {
    readonly path: "/rudimentary:scene";
    readonly kind: "signal";
    readonly args: readonly ["real", "bytes"];
}, {
    readonly path: "/rudimentary:gaze";
    readonly kind: "signal";
    readonly args: readonly ["real", "object"];
}, {
    readonly path: "/rudimentary:sync-port";
    readonly kind: "signal";
    readonly args: readonly ["real", "object"];
}, {
    readonly path: "/rudimentary:imu";
    readonly kind: "signal";
    readonly args: readonly ["real", "object"];
}, {
    readonly path: "/settings.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/settings.gaze-frequency";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/settings.gaze-overlay";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/settings.mute-audio";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/settings:changed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/system.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system.version";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system.recording-unit-serial";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: true;
}, {
    readonly path: "/system.head-unit-serial";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system.time";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system.timezone";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system.ntp-is-enabled";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system.ntp-is-synchronized";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system!set-time";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "boolean";
}, {
    readonly path: "/system!set-timezone";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "boolean";
}, {
    readonly path: "/system!use-ntp";
    readonly kind: "action";
    readonly args: readonly ["boolean"];
    readonly result: "boolean";
}, {
    readonly path: "/system!available-gaze-frequencies";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "array";
}, {
    readonly path: "/system:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/system:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/system/battery.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/battery.level";
    readonly kind: "property";
    readonly type: "real";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/battery.remaining-time";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/battery.charging";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/battery.state";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["full", "good", "low", "verylow", "unknown"];
    readonly nullable: false;
}, {
    readonly path: "/system/battery:state-changed";
    readonly kind: "signal";
    readonly args: readonly ["enum", "boolean"];
}, {
    readonly path: "/system/headunit.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/headunit.connection-state";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["connected", "disconnected", "unknown"];
    readonly nullable: false;
}, {
    readonly path: "/system/headunit:connection-state-changed";
    readonly kind: "signal";
    readonly args: readonly ["enum"];
}, {
    readonly path: "/system/hwtests.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/hwtests.running";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/hwtests.result";
    readonly kind: "property";
    readonly type: "object";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/hwtests!run";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "boolean";
}, {
    readonly path: "/system/hwtests:done";
    readonly kind: "signal";
    readonly args: readonly ["int"];
}, {
    readonly path: "/system/scenecamera.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/scenecamera.autoexposure-change-speed";
    readonly kind: "property";
    readonly type: "real";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/system/scenecamera.autoexposure-gaze-spot-size";
    readonly kind: "property";
    readonly type: "real";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/system/scenecamera.autoexposure-gaze-spot-weight";
    readonly kind: "property";
    readonly type: "real";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/system/scenecamera.zoomed";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/scenecamera.zoom-x";
    readonly kind: "property";
    readonly type: "real";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/scenecamera.zoom-y";
    readonly kind: "property";
    readonly type: "real";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/scenecamera!zoom-on";
    readonly kind: "action";
    readonly args: readonly ["real", "real"];
    readonly result: "string";
}, {
    readonly path: "/system/scenecamera!zoom-off";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "string";
}, {
    readonly path: "/system/scenecamera:changed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/system/storage.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/storage.free";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/storage.size";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/storage.remaining-time";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/storage.space-state";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["good", "low", "verylow", "unknown"];
    readonly nullable: false;
}, {
    readonly path: "/system/storage.card-state";
    readonly kind: "property";
    readonly type: "enum";
    readonly writable: false;
    readonly values: readonly ["not-inserted", "not-available", "read-only", "available", "failure"];
    readonly nullable: false;
}, {
    readonly path: "/system/storage.busy";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/system/storage:state-changed";
    readonly kind: "signal";
    readonly args: readonly ["enum", "enum"];
}, {
    readonly path: "/system/storage:busy-changed";
    readonly kind: "signal";
    readonly args: readonly ["boolean"];
}, {
    readonly path: "/upgrade.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/upgrade.in-progress";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/upgrade:progress";
    readonly kind: "signal";
    readonly args: readonly ["real", "real"];
}, {
    readonly path: "/upgrade:completed";
    readonly kind: "signal";
    readonly args: readonly ["boolean"];
}, {
    readonly path: "/webrtc.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/webrtc!delete";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "boolean";
}, {
    readonly path: "/webrtc!create";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "string";
}, {
    readonly path: "/webrtc!play";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "string";
}, {
    readonly path: "/webrtc:child-added";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/webrtc:child-removed";
    readonly kind: "signal";
    readonly args: readonly ["string"];
}, {
    readonly path: "/webrtc/<UUID>.current-gaze-frequency";
    readonly kind: "property";
    readonly type: "int";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/webrtc/<UUID>.name";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: false;
    readonly nullable: false;
}, {
    readonly path: "/webrtc/<UUID>.turn-server";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/webrtc/<UUID>.stun-server";
    readonly kind: "property";
    readonly type: "string";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/webrtc/<UUID>.iframe-stream";
    readonly kind: "property";
    readonly type: "boolean";
    readonly writable: true;
    readonly nullable: false;
}, {
    readonly path: "/webrtc/<UUID>!send-event";
    readonly kind: "action";
    readonly args: readonly ["string", "object"];
    readonly result: "boolean";
}, {
    readonly path: "/webrtc/<UUID>!start";
    readonly kind: "action";
    readonly args: readonly ["string"];
    readonly result: "boolean";
}, {
    readonly path: "/webrtc/<UUID>!keepalive";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: null;
}, {
    readonly path: "/webrtc/<UUID>!setup";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "string";
}, {
    readonly path: "/webrtc/<UUID>!add-ice-candidate";
    readonly kind: "action";
    readonly args: readonly ["int", "string"];
    readonly result: null;
}, {
    readonly path: "/webrtc/<UUID>!get-ice-candidates";
    readonly kind: "action";
    readonly args: readonly [];
    readonly result: "array";
}, {
    readonly path: "/webrtc/<UUID>:event";
    readonly kind: "signal";
    readonly args: readonly ["real", "object"];
}, {
    readonly path: "/webrtc/<UUID>:gaze";
    readonly kind: "signal";
    readonly args: readonly ["real", "object"];
}, {
    readonly path: "/webrtc/<UUID>:sync-port";
    readonly kind: "signal";
    readonly args: readonly ["real", "object"];
}, {
    readonly path: "/webrtc/<UUID>:imu";
    readonly kind: "signal";
    readonly args: readonly ["real", "object"];
}, {
    readonly path: "/webrtc/<UUID>:timed-out";
    readonly kind: "signal";
    readonly args: readonly [];
}, {
    readonly path: "/webrtc/<UUID>:new-ice-candidate";
    readonly kind: "signal";
    readonly args: readonly ["int", "string"];
}];
