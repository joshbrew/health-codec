# Glasses3 native API signatures

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

Independent wire-signature inventory from the pinned2.2.4 API snapshot. All calls are explicit; no vendor prose, SDK implementation, observed device IDs or recording lists are redistributed. Object/array contents remain JSON where the source supplies no deeper schema; known gaze/IMU/event records have separate precise types. See [the workflow guide](TOBII-GLASSES3.md).

Use `client.get(property)`, `client.set(writableProperty,value)`, `client.call(action,args)` and `client.subscribe(signal,callback)`. Each RPC result includes `data`, original parsed `raw`, and exact `text`. Action arguments are a positional array; property writes are a scalar body; subscription/unsubscription use null/numeric ID. `<UUID>` and `<SerialNumber>` are validated dynamic path segments.

## Properties

| Native path | Expected wire shape |
| --- | --- |
| `/.name` | read string |
| `/calibrate.name` | read string |
| `/neighborhood.name` | read string |
| `/neighborhood/ethernet.name` | read string |
| `/neighborhood/ethernet/<SerialNumber>.name` | read string |
| `/neighborhood/ethernet/<SerialNumber>.domain` | read string |
| `/neighborhood/ethernet/<SerialNumber>.ipv4` | read string |
| `/neighborhood/ethernet/<SerialNumber>.ipv6` | read string |
| `/neighborhood/ethernet/<SerialNumber>.port` | read int |
| `/neighborhood/ethernet/<SerialNumber>.hostname` | read string |
| `/neighborhood/wifi.name` | read string |
| `/neighborhood/wifi/<SerialNumber>.name` | read string |
| `/neighborhood/wifi/<SerialNumber>.domain` | read string |
| `/neighborhood/wifi/<SerialNumber>.ipv4` | read string |
| `/neighborhood/wifi/<SerialNumber>.ipv6` | read string |
| `/neighborhood/wifi/<SerialNumber>.port` | read int |
| `/neighborhood/wifi/<SerialNumber>.hostname` | read string |
| `/network.name` | read string |
| `/network.wifi-enable` | read/write boolean |
| `/network.wifi-hw-enabled` | read boolean |
| `/network/ethernet.name` | read string |
| `/network/ethernet.state` | read enum |
| `/network/ethernet.state-reason` | read enum |
| `/network/ethernet.type` | read enum |
| `/network/ethernet.mac-address` | read string |
| `/network/ethernet.speed` | read int |
| `/network/ethernet.auto-connect` | read/write boolean |
| `/network/ethernet.active-configuration` | read string or null |
| `/network/ethernet.connected-network` | read string |
| `/network/ethernet.ipv4-address` | read string |
| `/network/ethernet.ipv4-gateway` | read string |
| `/network/ethernet.ipv4-name-servers` | read array |
| `/network/ethernet.ipv6-address` | read string |
| `/network/ethernet.ipv6-gateway` | read string |
| `/network/ethernet.ipv6-name-servers` | read array |
| `/network/ethernet/configurations.name` | read string |
| `/network/ethernet/configurations/<UUID>.name` | read string |
| `/network/ethernet/configurations/<UUID>.default` | read boolean |
| `/network/ethernet/configurations/<UUID>.id` | read/write string |
| `/network/ethernet/configurations/<UUID>.autoconnect` | read/write boolean |
| `/network/ethernet/configurations/<UUID>.ipv4-method` | read/write enum |
| `/network/ethernet/configurations/<UUID>.ipv4-address` | read/write string |
| `/network/ethernet/configurations/<UUID>.ipv4-gateway` | read/write string |
| `/network/ethernet/configurations/<UUID>.ipv4-name-servers` | read/write string |
| `/network/ethernet/configurations/<UUID>.ipv6-method` | read/write enum |
| `/network/ethernet/configurations/<UUID>.ipv6-address` | read/write string |
| `/network/ethernet/configurations/<UUID>.ipv6-gateway` | read/write string |
| `/network/ethernet/configurations/<UUID>.ipv6-name-servers` | read/write string |
| `/network/ethernet/configurations/<UUID>.dhcp-server-enable` | read/write boolean |
| `/network/ethernet/configurations/<UUID>.dhcp-server-range-low` | read/write string or null |
| `/network/ethernet/configurations/<UUID>.dhcp-server-range-high` | read/write string or null |
| `/network/ethernet/configurations/<UUID>.dhcp-server-lease-time` | read/write int |
| `/network/wifi.name` | read string |
| `/network/wifi.state` | read enum |
| `/network/wifi.state-reason` | read enum |
| `/network/wifi.type` | read enum |
| `/network/wifi.mac-address` | read string |
| `/network/wifi.speed` | read int |
| `/network/wifi.auto-connect` | read/write boolean |
| `/network/wifi.active-configuration` | read string or null |
| `/network/wifi.connected-network` | read string |
| `/network/wifi.ipv4-address` | read string |
| `/network/wifi.ipv4-gateway` | read string |
| `/network/wifi.ipv4-name-servers` | read array |
| `/network/wifi.ipv6-address` | read string |
| `/network/wifi.ipv6-gateway` | read string |
| `/network/wifi.ipv6-name-servers` | read array |
| `/network/wifi/configurations.name` | read string |
| `/network/wifi/configurations/<UUID>.name` | read string |
| `/network/wifi/configurations/<UUID>.default` | read boolean |
| `/network/wifi/configurations/<UUID>.id` | read/write string |
| `/network/wifi/configurations/<UUID>.autoconnect` | read/write boolean |
| `/network/wifi/configurations/<UUID>.ipv4-method` | read/write enum |
| `/network/wifi/configurations/<UUID>.ipv4-address` | read/write string |
| `/network/wifi/configurations/<UUID>.ipv4-gateway` | read/write string |
| `/network/wifi/configurations/<UUID>.ipv4-name-servers` | read/write string |
| `/network/wifi/configurations/<UUID>.ipv6-method` | read/write enum |
| `/network/wifi/configurations/<UUID>.ipv6-address` | read/write string |
| `/network/wifi/configurations/<UUID>.ipv6-gateway` | read/write string |
| `/network/wifi/configurations/<UUID>.ipv6-name-servers` | read/write string |
| `/network/wifi/configurations/<UUID>.dhcp-server-enable` | read/write boolean |
| `/network/wifi/configurations/<UUID>.dhcp-server-range-low` | read/write string or null |
| `/network/wifi/configurations/<UUID>.dhcp-server-range-high` | read/write string or null |
| `/network/wifi/configurations/<UUID>.dhcp-server-lease-time` | read/write int |
| `/network/wifi/configurations/<UUID>.access-point` | read/write boolean |
| `/network/wifi/configurations/<UUID>.ssid` | read/write bytes |
| `/network/wifi/configurations/<UUID>.ssid-name` | read/write string |
| `/network/wifi/configurations/<UUID>.security` | read/write enum |
| `/network/wifi/configurations/<UUID>.psk` | read/write string |
| `/network/wifi/configurations/<UUID>.channel` | read/write int |
| `/network/wifi/networks.name` | read string |
| `/network/wifi/networks/<UUID>.name` | read string |
| `/network/wifi/networks/<UUID>.ssid` | read bytes |
| `/network/wifi/networks/<UUID>.ssid-name` | read string |
| `/network/wifi/networks/<UUID>.wifi-mode` | read enum |
| `/network/wifi/networks/<UUID>.max-bitrate` | read int |
| `/network/wifi/networks/<UUID>.strength` | read int |
| `/network/wifi/networks/<UUID>.security` | read enum |
| `/recorder.current-gaze-frequency` | read int |
| `/recorder.name` | read string |
| `/recorder.visible-name` | read/write string |
| `/recorder.duration` | read real |
| `/recorder.created` | read string |
| `/recorder.timezone` | read string |
| `/recorder.folder` | read/write string |
| `/recorder.gaze-samples` | read int |
| `/recorder.valid-gaze-samples` | read int |
| `/recorder.gaze-overlay` | read boolean |
| `/recorder.uuid` | read string or null |
| `/recorder.remaining-time` | read int |
| `/recordings.name` | read string |
| `/recordings/<UUID>.name` | read string |
| `/recordings/<UUID>.visible-name` | read/write string |
| `/recordings/<UUID>.duration` | read real |
| `/recordings/<UUID>.created` | read string |
| `/recordings/<UUID>.timezone` | read string |
| `/recordings/<UUID>.gaze-samples` | read int |
| `/recordings/<UUID>.valid-gaze-samples` | read int |
| `/recordings/<UUID>.gaze-overlay` | read boolean |
| `/recordings/<UUID>.folder` | read string |
| `/recordings/<UUID>.http-path` | read string |
| `/recordings/<UUID>.rtsp-path` | read string |
| `/rudimentary.name` | read string |
| `/rudimentary.scene-scale` | read/write int |
| `/rudimentary.scene-quality` | read/write int |
| `/rudimentary.gaze-sample` | read object |
| `/rudimentary.sync-port-sample` | read object |
| `/rudimentary.imu-sample` | read object |
| `/rudimentary.event-sample` | read object |
| `/settings.name` | read string |
| `/settings.gaze-frequency` | read/write int |
| `/settings.gaze-overlay` | read/write boolean |
| `/settings.mute-audio` | read/write boolean |
| `/system.name` | read string |
| `/system.version` | read string |
| `/system.recording-unit-serial` | read string or null |
| `/system.head-unit-serial` | read string |
| `/system.time` | read string |
| `/system.timezone` | read string |
| `/system.ntp-is-enabled` | read boolean |
| `/system.ntp-is-synchronized` | read boolean |
| `/system/battery.name` | read string |
| `/system/battery.level` | read real |
| `/system/battery.remaining-time` | read int |
| `/system/battery.charging` | read boolean |
| `/system/battery.state` | read enum |
| `/system/headunit.name` | read string |
| `/system/headunit.connection-state` | read enum |
| `/system/hwtests.name` | read string |
| `/system/hwtests.running` | read boolean |
| `/system/hwtests.result` | read object |
| `/system/scenecamera.name` | read string |
| `/system/scenecamera.autoexposure-change-speed` | read/write real |
| `/system/scenecamera.autoexposure-gaze-spot-size` | read/write real |
| `/system/scenecamera.autoexposure-gaze-spot-weight` | read/write real |
| `/system/scenecamera.zoomed` | read boolean |
| `/system/scenecamera.zoom-x` | read real |
| `/system/scenecamera.zoom-y` | read real |
| `/system/storage.name` | read string |
| `/system/storage.free` | read int |
| `/system/storage.size` | read int |
| `/system/storage.remaining-time` | read int |
| `/system/storage.space-state` | read enum |
| `/system/storage.card-state` | read enum |
| `/system/storage.busy` | read boolean |
| `/upgrade.name` | read string |
| `/upgrade.in-progress` | read boolean |
| `/webrtc.name` | read string |
| `/webrtc/<UUID>.current-gaze-frequency` | read int |
| `/webrtc/<UUID>.name` | read string |
| `/webrtc/<UUID>.turn-server` | read/write string |
| `/webrtc/<UUID>.stun-server` | read/write string |
| `/webrtc/<UUID>.iframe-stream` | read/write boolean |

## Actions

| Native path | Expected wire shape |
| --- | --- |
| `/!remote-host` | [] → string |
| `/calibrate!run` | [] → boolean |
| `/calibrate!calibrate` | [boolean] → string |
| `/calibrate!emit-markers` | [] → boolean |
| `/network!reset` | [] → null |
| `/network/ethernet!create-config` | [string] → string |
| `/network/ethernet!connect` | [string] → boolean |
| `/network/ethernet!disconnect` | [] → null |
| `/network/ethernet/configurations!find-by-id` | [string] → array |
| `/network/ethernet/configurations/<UUID>!save` | [] → boolean |
| `/network/ethernet/configurations/<UUID>!restore` | [] → null |
| `/network/ethernet/configurations/<UUID>!delete` | [] → boolean |
| `/network/wifi!connect-network` | [string, string] → boolean |
| `/network/wifi!scan` | [] → boolean |
| `/network/wifi!create-config` | [string] → string |
| `/network/wifi!connect` | [string] → boolean |
| `/network/wifi!disconnect` | [] → null |
| `/network/wifi/configurations!find-by-id` | [string] → array |
| `/network/wifi/configurations/<UUID>!save` | [] → boolean |
| `/network/wifi/configurations/<UUID>!restore` | [] → null |
| `/network/wifi/configurations/<UUID>!delete` | [] → boolean |
| `/network/wifi/networks!find-by-ssid` | [bytes] → array |
| `/recorder!start` | [] → boolean |
| `/recorder!stop` | [] → boolean |
| `/recorder!cancel` | [] → null |
| `/recorder!snapshot` | [] → boolean |
| `/recorder!send-event` | [string, object] → boolean |
| `/recorder!meta-insert` | [string, bytes] → boolean |
| `/recorder!meta-lookup` | [string] → bytes or null |
| `/recorder!meta-keys` | [] → array |
| `/recordings!delete` | [string] → boolean |
| `/recordings/<UUID>!move` | [string] → boolean |
| `/recordings/<UUID>!meta-insert` | [string, bytes] → boolean |
| `/recordings/<UUID>!meta-lookup` | [string] → bytes or null |
| `/recordings/<UUID>!meta-keys` | [] → array |
| `/rudimentary!keepalive` | [] → boolean |
| `/rudimentary!send-event` | [string, object] → boolean |
| `/rudimentary!calibrate` | [] → boolean |
| `/system!set-time` | [string] → boolean |
| `/system!set-timezone` | [string] → boolean |
| `/system!use-ntp` | [boolean] → boolean |
| `/system!available-gaze-frequencies` | [] → array |
| `/system/hwtests!run` | [] → boolean |
| `/system/scenecamera!zoom-on` | [real, real] → string |
| `/system/scenecamera!zoom-off` | [] → string |
| `/webrtc!delete` | [string] → boolean |
| `/webrtc!create` | [] → string |
| `/webrtc!play` | [string] → string |
| `/webrtc/<UUID>!send-event` | [string, object] → boolean |
| `/webrtc/<UUID>!start` | [string] → boolean |
| `/webrtc/<UUID>!keepalive` | [] → null |
| `/webrtc/<UUID>!setup` | [] → string |
| `/webrtc/<UUID>!add-ice-candidate` | [int, string] → null |
| `/webrtc/<UUID>!get-ice-candidates` | [] → array |

## Signals

| Native path | Expected wire shape |
| --- | --- |
| `/:child-added` | [string] |
| `/:child-removed` | [string] |
| `/calibrate:marker` | [real, array, array] |
| `/neighborhood:child-added` | [string] |
| `/neighborhood:child-removed` | [string] |
| `/neighborhood/ethernet:child-added` | [string] |
| `/neighborhood/ethernet:child-removed` | [string] |
| `/neighborhood/wifi:child-added` | [string] |
| `/neighborhood/wifi:child-removed` | [string] |
| `/network:child-added` | [string] |
| `/network:child-removed` | [string] |
| `/network/ethernet:connected` | [] |
| `/network/ethernet:state-change` | [enum, enum] |
| `/network/ethernet:child-added` | [string] |
| `/network/ethernet:child-removed` | [string] |
| `/network/ethernet/configurations:child-added` | [string] |
| `/network/ethernet/configurations:child-removed` | [string] |
| `/network/wifi:connected` | [] |
| `/network/wifi:state-change` | [enum, enum] |
| `/network/wifi:child-added` | [string] |
| `/network/wifi:child-removed` | [string] |
| `/network/wifi/configurations:child-added` | [string] |
| `/network/wifi/configurations:child-removed` | [string] |
| `/network/wifi/networks:child-added` | [string] |
| `/network/wifi/networks:child-removed` | [string] |
| `/recorder:started` | [string] |
| `/recorder:stopped` | [string] |
| `/recordings:scan-done` | [] |
| `/recordings:scan-start` | [] |
| `/recordings:deleted` | [string] |
| `/recordings:child-added` | [string] |
| `/recordings:child-removed` | [string] |
| `/rudimentary:event` | [real, object] |
| `/rudimentary:scene` | [real, bytes] |
| `/rudimentary:gaze` | [real, object] |
| `/rudimentary:sync-port` | [real, object] |
| `/rudimentary:imu` | [real, object] |
| `/settings:changed` | [string] |
| `/system:child-added` | [string] |
| `/system:child-removed` | [string] |
| `/system/battery:state-changed` | [enum, boolean] |
| `/system/headunit:connection-state-changed` | [enum] |
| `/system/hwtests:done` | [int] |
| `/system/scenecamera:changed` | [string] |
| `/system/storage:state-changed` | [enum, enum] |
| `/system/storage:busy-changed` | [boolean] |
| `/upgrade:progress` | [real, real] |
| `/upgrade:completed` | [boolean] |
| `/webrtc:child-added` | [string] |
| `/webrtc:child-removed` | [string] |
| `/webrtc/<UUID>:event` | [real, object] |
| `/webrtc/<UUID>:gaze` | [real, object] |
| `/webrtc/<UUID>:sync-port` | [real, object] |
| `/webrtc/<UUID>:imu` | [real, object] |
| `/webrtc/<UUID>:timed-out` | [] |
| `/webrtc/<UUID>:new-ice-candidate` | [int, string] |
