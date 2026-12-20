import {
  createViatomEcgModel,
  viatomEcgModelDevice,
  type ViatomEcgModelOptions,
  decodeViatomEcgConfig,
} from "../dist/local/viatom/ecg-models.js";
import { createHealthApi } from "../dist/api/index.js";
declare const er1: ViatomEcgModelOptions<"ER1">;
declare const er2: ViatomEcgModelOptions<"ER2">;
declare const er3: ViatomEcgModelOptions<"M12">;
declare const lepod: ViatomEcgModelOptions<"Lepod Pro">;
const first = await createViatomEcgModel(er1).getConfig();
const vibration: boolean = first.data.vibration,
  threshold: number | null = first.data.threshold1,
  wire: Uint8Array = first.raw;
const second = await createViatomEcgModel(er2).getConfig();
const sound: boolean = second.data.soundOn,
  vector: number | null = second.data.vector;
const monitor = await createViatomEcgModel(er3).getConfig();
const logo: number = monitor.data.logo,
  euro: boolean = monitor.data.isEuroStandard;
const pod = createViatomEcgModel(lepod),
  mode = await pod.getMode();
const nativeFamily: "lepod" = mode.family,
  passband: readonly [number, number] | null = mode.documentedPassbandHz;
const board = createHealthApi({
  board: viatomEcgModelDevice({ ecg: true }, er2),
}).device("board");
const windows: number | null = (await board.api.connection().getConfig()).data
  .motionWindows;
const pure = decodeViatomEcgConfig("er1", Uint8Array.of(1));
const pureThreshold: number | null = pure.threshold2;
void [
  vibration,
  threshold,
  wire,
  sound,
  vector,
  logo,
  euro,
  nativeFamily,
  passband,
  windows,
  pureThreshold,
];
// @ts-expect-error ER1 vibration data does not pretend to have ER2 motion settings.
first.data.motionWindows;
// @ts-expect-error Monitor branding09 is distinct from mode00.
monitor.data.mode;
// @ts-expect-error ER1 has no modern monitor mode query.
createViatomEcgModel(er1).getMode();
// @ts-expect-error No unreviewed configuration write is exposed.
pod.setConfig({ logo: 1 });
