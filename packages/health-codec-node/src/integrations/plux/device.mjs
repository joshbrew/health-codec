import { pullDevice } from "health-codec/api/local";
import { createSource } from "health-codec";
import {
  connectPlux,
  pluxAcquisition,
  replaySelection,
  PluxError,
} from "./client.mjs";
import { nativeCommand } from "../../native/device.mjs";
import { pluxControlCommands } from "./controls.mjs";
const supported = [
  "ecg",
  "eeg",
  "emg",
  "eog",
  "ppg",
  "nirs",
  "eda",
  "temperature",
  "accelerometer",
  "pressure",
  "respiration",
  "oxygenSaturation",
];
/** Only native clock-bearing events become canonical rows;clockless state/disconnect/calibration objects stay raw. */
export function pluxEvents(batch, source) {
  const events = [];
  for (const event of batch.events) {
    const clocks = event.timestamp
      ? [event.timestamp]
      : (event.timestamps ?? []);
    for (const clock of clocks) {
      const v = clock?.value;
      if (!clock || !["number", "bigint", "string"].includes(typeof v))
        continue;
      events.push({
        clock: {
          kind: "device",
          value: v,
          unit: "plux-clock-source-" + String(clock.source),
          clockId:
            source.connectionId +
            ":plux:" +
            String(clock.source) +
            (batch.replay
              ? ":stored:" + JSON.stringify(batch.replay.startTime)
              : ":live"),
        },
        code: { system: "plux:sdk-event", value: event.nativeType },
        ...(event.channel !== undefined ? { channel: event.channel } : {}),
      });
    }
  }
  return {
    data: { events },
    raw: batch.events,
    done: batch.replay?.ended ?? false,
  };
}
/** Few-line selected device setup→native start→same typed getters/streams. Metric labels are host-declared;never inferred from ADC values or sensor color. */
export function pluxDevice(metrics, input) {
  if (
    !metrics ||
    typeof metrics !== "object" ||
    Array.isArray(metrics) ||
    !Object.keys(metrics).length ||
    Object.keys(metrics).length > 16
  )
    throw new PluxError("input");
  if (
    !input ||
    !!input.replay === !!input.acquisition ||
    (input.replay &&
      input.deviceClass !== undefined &&
      input.deviceClass !== "MemoryDev")
  )
    throw new PluxError("input");
  const selectedReplay = input.replay
    ? replaySelection(input.replay.session)
    : undefined;
  const source = createSource(input.source),
    acquisition =
      selectedReplay?.acquisition ?? pluxAcquisition(input.acquisition),
    o = {
      ...input,
      ...(input.replay
        ? {
            deviceClass: "MemoryDev",
            replay: {
              session: selectedReplay.header,
              initialFrame: input.replay.initialFrame ?? 0n,
            },
          }
        : {}),
      source,
      expected: input.expected ? { ...input.expected } : undefined,
    },
    routes = {},
    selection = {};
  for (const [metric, channels] of Object.entries(metrics)) {
    if (metric === "events") {
      if (channels !== true) throw new PluxError("input");
      selection.events = true;
      continue;
    }
    if (
      !supported.includes(metric) ||
      !Array.isArray(channels) ||
      !channels.length ||
      channels.length > 64
    )
      throw new PluxError("input");
    const selected = channels.map((c) => {
      const column = acquisition.columns.find(
        (x) => x.port === c?.port && x.channel === c?.channel,
      );
      if (!column) throw new PluxError("input");
      return column;
    });
    if (new Set(selected.map((c) => c.index)).size !== selected.length)
      throw new PluxError("input");
    selection[metric] = selected;
  }
  for (const [metric, columns] of Object.entries(selection))
    routes[metric] = {
      read: (c) => c.read(),
      select: (batch) => {
        if (metric === "events") {
          const e = pluxEvents(batch, source).data.events;
          return e.length || batch.replay?.ended ? e : undefined;
        }
        if (!batch.frameCount && !batch.replay?.ended) return undefined;
        return {
          channels: columns.map((c) => {
            const values = new Uint16Array(batch.frameCount),
              updated = new Uint8Array(batch.frameCount);
            for (let frame = 0; frame < values.length; frame++) {
              values[frame] =
                batch.samples[frame * acquisition.columns.length + c.index];
              updated[frame] =
                batch.sequences[frame] % BigInt(c.freqDivisor) === 0n ? 1 : 0;
            }
            return { ...c, values, updated, sequences: batch.sequences };
          }),
          baseFreq: acquisition.baseFreq,
          clock: batch.clock,
        };
      },
    };
  const definition = pullDevice({
    id: "plux:sdk",
    transport: "plux-native",
    routes,
    async connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new PluxError("ownership");
      const c = await connectPlux({ ...o, signal });
      try {
        if (o.replay)
          await c.startReplay(o.replay.session, {
            initialFrame: o.replay.initialFrame,
          });
        else await c.start(acquisition);
        return c;
      } catch (e) {
        await c.close();
        throw e;
      }
    },
  });
  return Object.freeze({
    ...definition,
    terminalCommands: Object.freeze(["reset"]),
    streams: Object.freeze(
      Object.fromEntries(
        Object.entries(definition.streams).map(([metric, stream]) => [
          metric,
          async function* (request, context) {
            for await (const payload of stream(request, context)) {
              if (
                payload.raw.replay?.ended &&
                !payload.raw.frameCount &&
                !payload.raw.events.length &&
                !payload.raw.liveEvents?.length
              )
                return;
              yield payload;
              if (payload.raw.replay?.ended) return;
            }
          },
        ]),
      ),
    ),
    commands: Object.freeze({
      ...pluxControlCommands(nativeCommand, PluxError, (c) =>
        o.replay
          ? c.startReplay(o.replay.session, {
              initialFrame: o.replay.initialFrame,
            })
          : c.start(acquisition),
      ),
      describe: (_input, context) =>
        nativeCommand(context, async (c) => {
          const replay = c.diagnostics().replay;
          return {
            backend: c.backend,
            properties: replay ? c.properties : await c.getProperties(),
            sensors: replay
              ? new Map(replay.session.sources.map((s) => [s.port, s.sensor]))
              : await c.getSensors(),
            sensorOrigin: replay ? "stored-session" : "live-sdk",
            replay,
          };
        }),
      getBattery: (_input, context) =>
        nativeCommand(context, (c) => c.getBattery()),
    }),
  });
}
