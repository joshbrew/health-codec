import { healthAction, healthReady, healthReading } from "../../api/index.js";
import type {
  HealthOperationContext,
  HealthSetupResult,
} from "../../api/types.js";
import {
  connectGamepadHaptics,
  discoverGamepads,
  gamepadFields,
  gamepadOptions,
} from "./client.js";
import {
  GamepadHapticsError as E,
  type GamepadHapticsOptions,
  type GamepadHapticsConnection,
  type GamepadPlayRequest,
  type GamepadHapticsClose,
} from "./types.js";
/** Inert explicit gamepad registration. start selects without output;play/stop use the canonical command authorization/lifecycle path. */
export function gamepadHapticsDevice(input: GamepadHapticsOptions) {
  const options = gamepadOptions(input);
  let active: GamepadHapticsConnection | undefined,
    lastClose: GamepadHapticsClose | undefined;
  const connection = () => {
    if (!active || active.closed) throw new E("closed");
    return active;
  };
  return Object.freeze({
    id: "gamepad-haptics",
    transport: "browser-gamepad",
    api: Object.freeze({
      connection,
      discover: () => discoverGamepads(options.environment),
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(
      input: Record<string, never>,
      context: HealthOperationContext,
    ): Promise<HealthSetupResult<GamepadHapticsConnection>> {
      gamepadFields(input, []);
      if (active && !active.closed) throw new E("busy");
      try {
        active = connectGamepadHaptics(options, context.signal);
        return healthReady(active);
      } catch (e) {
        if (e instanceof E && ["unavailable", "unsupported"].includes(e.code))
          return healthAction({
            kind: "native-permission",
            description:
              "Use a visible secure Window,allow the gamepad policy and interact with the selected controller. Inspect api.discover(),select its exact index/optional ID and verify reported actuator effects. Browser/controller support varies;no output is triggered by setup.",
          });
        throw e;
      }
    },
    async disconnect(
      context: HealthOperationContext<GamepadHapticsConnection>,
    ) {
      lastClose = await context.session.close();
      if (active === context.session) active = undefined;
    },
    async getProfile(
      _request: Record<string, never> | undefined,
      context: HealthOperationContext<GamepadHapticsConnection>,
    ) {
      if (context.signal.aborted) throw new E("aborted");
      gamepadFields(_request ?? {}, []);
      return healthReading(
        context.session.profile(),
        context.session.api.gamepad,
      );
    },
    commands: Object.freeze({
      play: (
        request: GamepadPlayRequest,
        context: HealthOperationContext<GamepadHapticsConnection>,
      ) => context.session.play(request, context.signal),
      stop: (
        _request: Record<string, never> | undefined,
        context: HealthOperationContext<GamepadHapticsConnection>,
      ) => {
        gamepadFields(_request ?? {}, []);
        return context.session.stop(context.signal);
      },
    }),
  });
}
