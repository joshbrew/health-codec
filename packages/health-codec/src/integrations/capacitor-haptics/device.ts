import { healthReady, healthReading, healthAction } from "../../api/index.js";
import type {
  HealthOperationContext,
  HealthSetupResult,
} from "../../api/types.js";
import {
  connectCapacitorHaptics,
  capacitorHapticsFields,
  capacitorHapticsOptions,
} from "./client.js";
import {
  CapacitorHapticsError as E,
  type CapacitorHapticsPlugin,
  type CapacitorHapticsOptions,
  type CapacitorHapticsConnection,
  type CapacitorHapticsSetup,
  type CapacitorHapticsPlayRequest,
  type CapacitorHapticsClose,
} from "./types.js";
/** Optional host-supplied/lazy Capacitor plugin. No SDK import or physical output on registration/setup. */
export function capacitorHapticsDevice<
  P extends CapacitorHapticsPlugin = CapacitorHapticsPlugin,
>(input: CapacitorHapticsOptions<P>) {
  const options = capacitorHapticsOptions(input);
  let active: CapacitorHapticsConnection<P> | undefined,
    lastClose: CapacitorHapticsClose | undefined,
    starting = false;
  const connection = () => {
    if (!active || active.closed) throw new E("closed");
    return active;
  };
  return Object.freeze({
    id: "capacitor-haptics",
    transport: "capacitor-haptics",
    api: Object.freeze({
      connection,
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(
      input: CapacitorHapticsSetup<P>,
      context: HealthOperationContext,
    ): Promise<HealthSetupResult<CapacitorHapticsConnection<P>>> {
      const setup = capacitorHapticsFields(input, ["plugin"]);
      if (starting || (active && !active.closed)) throw new E("busy");
      if (
        setup.plugin !== undefined &&
        (options.plugin !== undefined || options.loadPlugin !== undefined)
      )
        throw new E("input");
      if (!options.plugin && !options.loadPlugin && !setup.plugin)
        return healthAction({
          kind: "bridge",
          description:
            "Install and sync @capacitor/haptics in the host app,then provide its Haptics object or a lazy loadPlugin provider. The library does not install/import a backend. The plugin has no physical-stop API;selectionEnd only ends selection state.",
        });
      starting = true;
      try {
        active = await connectCapacitorHaptics(
          (setup.plugin === undefined
            ? options
            : {
                ...options,
                plugin: setup.plugin,
              }) as CapacitorHapticsOptions<P>,
          context.signal,
        );
        return healthReady(active);
      } catch (e) {
        if (e instanceof E && e.code === "unavailable")
          return healthAction({
            kind: "native-permission",
            description:
              "Provide the host Capacitor Haptics plugin and a visible active app. Forward app-state loss through the lifecycle abort signal. No vibration is used to probe readiness.",
          });
        throw e;
      } finally {
        starting = false;
      }
    },
    async disconnect(
      context: HealthOperationContext<CapacitorHapticsConnection<P>>,
    ) {
      lastClose = await context.session.close();
      if (active === context.session) active = undefined;
    },
    async getProfile(
      request: Record<string, never> | undefined,
      context: HealthOperationContext<CapacitorHapticsConnection<P>>,
    ) {
      capacitorHapticsFields(request ?? {}, []);
      if (context.signal.aborted) throw new E("aborted");
      return healthReading(
        context.session.profile(),
        context.session.api.plugin,
      );
    },
    commands: Object.freeze({
      play: <const R extends CapacitorHapticsPlayRequest>(
        request: R,
        context: HealthOperationContext<CapacitorHapticsConnection<P>>,
      ) => context.session.play(request, context.signal),
      selectionStart: (
        request: Record<string, never> | undefined,
        context: HealthOperationContext<CapacitorHapticsConnection<P>>,
      ) => {
        capacitorHapticsFields(request ?? {}, []);
        return context.session.selectionStart(context.signal);
      },
      selectionChanged: (
        request: Record<string, never> | undefined,
        context: HealthOperationContext<CapacitorHapticsConnection<P>>,
      ) => {
        capacitorHapticsFields(request ?? {}, []);
        return context.session.selectionChanged(context.signal);
      },
      selectionEnd: (
        request: Record<string, never> | undefined,
        context: HealthOperationContext<CapacitorHapticsConnection<P>>,
      ) => {
        capacitorHapticsFields(request ?? {}, []);
        return context.session.selectionEnd(context.signal);
      },
    }),
  });
}
