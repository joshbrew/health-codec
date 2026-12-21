# Apple controller-locality haptics

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

Import only `health-codec/local/apple-gamecontroller`. The JavaScript contract and optional iOS16+/macOS13+ Swift host are source implemented. Apple SDK compilation, pairing, real actuator output and latency have not been verified; these belong to priority 1, last. This route does not claim support for every controller model or firmware.

```js
import { createHealthApi } from 'health-codec/api';
import {
  createWebKitGameControllerHapticsBridge,
  discoverGameControllers,
  gameControllerHapticsDevice,
} from 'health-codec/local/apple-gamecontroller';

const bridge = createWebKitGameControllerHapticsBridge(window); // explicitly installed native host
const controllers = await discoverGameControllers(bridge);
// Present inventory to your user; persist neither the array index nor these connection IDs.
const selected = controllers.find((c) => c.id === selectedControllerId);
if (!selected?.supportedLocalities.some((l) => l.id === selectedLocalityId))
  throw new Error(
    'Choose a connected controller and one of its reported localities',
  );
const controller = createHealthApi({
  controller: gameControllerHapticsDevice({
    bridge,
    target: { controllerId: selected.id, localityId: selectedLocalityId },
    onEvent(event) {
      console.log(event.kind, event.controllerId, event.localityId);
    },
  }),
}).device('controller');
await controller.start({}); // ownership only; no output probe
const prepared = await controller.command('prepare', {
  ahap: {
    Version: 1,
    Pattern: [{ Event: { EventType: 'HapticTransient', Time: 0 } }],
  },
});
if (prepared.status === 'ok')
  await controller.command('play', prepared.data);
await controller.disconnect();
```

`connectGameControllerHaptics({bridge,target})` is the direct equivalent. Both paths use the canonical Core Haptics owner, AHAP validator and advanced player implementation. Registration and discovery never start output. The factory exposes prepare/play/stop/pause/resume/seek/configure/sendParameters/scheduleCurve/releasePlayer/snapshot; direct `.command()` retains resource operations and other Core requests. `.api.bridge` preserves the exact concrete injected bridge, including its own extensions; `.api.opened` is the unedited native session/profile. The player owner snapshots its private session and target, so editing raw metadata cannot redirect commands.

`discoverGameControllers(bridge)` returns the native connection UUID, optional vendor name, product category, signed player index (including `-1`), snapshot flag and exact `supportedLocalities` IDs. Optional `nativeName` describes known SDK constants; it is not the selection key. Do not invent raw values, replace an unsupported target with `.default`, infer actuators from a product name or treat default/all/handles as disjoint motors. Empty discovery may be transient. Native host pairing remains an app/OS workflow; there is no automatic scan, pairing or model guarantee.

Use `bridge.subscribeControllers(callback)` for passive connected/disconnected notifications; call the returned detach function when done. Query inventory first. Delivery is bounded at 32 pending events plus one in-flight WebKit delivery, with no polling/retry backlog; an overflow can omit inventory events, so rediscover before selecting. Engine events retain native session, generation and sequence. These events report SDK state, not measured force or clinical feedback. A reconnect gets a new connection identity and must be selected explicitly, even when its player index matches the old connection.

Controller capabilities have `scope:'controller-locality'`, `supportsHaptics:true`, `supportsAudio:'unknown'`, `physicalOutput:'unknown'` and `parameterAttributes:'unavailable-for-controller'`. The SDK's reported locality determines availability; engine creation can still fail. Host-device hardware capabilities and parameter ranges do not describe an external controller. `parameterAttributes` therefore rejects explicitly on this route. Audio/resource methods remain accessible to hosts that know their target permits them; they may fail natively. No silent down-conversion or guessed normalization is performed. Raw native errors preserve domain/code/description and optional reason/recovery notes.

Setup/commands/close share the bounded Core owner: one outstanding client command, configurable finite deadlines, abort/late-setup cleanup, generation fencing after reset, idempotent close receipt and no replay. The native hub accepts at most 16 in-flight requests and by default 16 sessions (configurable 1..64), with 64 discovery records and 64 completed close receipts. It holds at most 64 exact controller-object/locality leases across hub instances, including failed-stop quarantines. Distinct reported locality IDs may coexist; overlapping groups still obey the SDK's own mixing behavior. Stop failure retains a quarantined lease rather than claiming release. Disconnect and explicit close join one native shutdown; pending setup is fenced until its reply supplies the session. Native work uses each engine's serial queue; inventory, SDK target selection and WebKit use the main actor. No interval, sensor sampling loop or SDK download is introduced.

Full controller input/motion/battery/light tools remain available through native `withController`; this JavaScript haptics route invents no sensor getters. See [native host setup](../../../health-codec-apple-haptics/GAMECONTROLLER.md), [Core player/resource and lifecycle details](APPLE-HAPTICS.md), [owned metadata](../../src/integrations/apple-haptics/integration.json) and [source audit](../../src/integrations/apple-haptics/gamecontroller-source.json). Install only your selected Swift product; core has no native dependency.

Primary contracts: [reported localities](https://developer.apple.com/documentation/gamecontroller/gcdevicehaptics/supportedlocalities), [engine creation](https://developer.apple.com/documentation/gamecontroller/gcdevicehaptics/createengine(withlocality:)), [controller haptics guide](https://developer.apple.com/documentation/corehaptics/playing-haptics-on-game-controllers), [controller inventory](https://developer.apple.com/documentation/gamecontroller/gccontroller/controllers()).
