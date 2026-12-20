import {
  parseOpenLifuExport,
  openLifuExportDevice,
  iterateOpenLifuLog,
  type OpenLifuSession,
  type OpenLifuInteger,
} from "../src/files/openlifu.js";
import { createHealthApi } from "../src/api/index.js";
const r = parseOpenLifuExport("run", "{}");
const success: boolean | null | undefined = r.native.success_flag;
const session = parseOpenLifuExport("session", "{}");
const approved: boolean | undefined =
  session.native.transducer_tracking_results?.[0]
    .photoscan_to_volume_tracking_approved;
const transform: number | undefined =
  session.native.virtual_fit_results?.target?.[0][1].matrix?.[0][3];
const protocol = parseOpenLifuExport("protocol", "{}");
const count: OpenLifuInteger | undefined =
  protocol.native.sequence?.pulse_count;
const option: number | undefined =
  protocol.native.virtual_fit_options?.pitch_step;
const custom = protocol.native.focal_pattern?.unknown;
const solution = parseOpenLifuExport("solution", "{}");
const sim: string | undefined = solution.native.simulation_result;
const transducer = parseOpenLifuExport("transducer", "{}");
const pin: OpenLifuInteger | undefined = transducer.native.elements?.[0].pin;
const ref: string | undefined = solution.references[0]?.nativePath;
async function use() {
  const definition = openLifuExportDevice("run"),
    d = createHealthApi({ run: definition }).device("run");
  await d.start({ text: "{}" });
  const events = await d.getEvents();
  if (events.status === "ok") {
    const note: string | null | undefined = events.data.events.note;
    const raw: string = events.raw.raw;
    void [note, raw];
  }
  const original: string = d.api.connection().document.raw;
  const sessionDefinition = openLifuExportDevice("session");
  // @ts-expect-error Session metadata does not advertise native run events.
  sessionDefinition.getEvents();
  // @ts-expect-error No PPG or waveform is invented from a metadata export.
  definition.getPpg();
  // @ts-expect-error Setup consumes caller text,not arbitrary filesystem/network paths.
  d.start({ path: "database/run.json" });
  // @ts-expect-error Read-only native source fields cannot be modified.
  session.native.date_created = "now";
  void original;
}
for (const line of iterateOpenLifuLog("a\n")) {
  const end: "" | "\n" | "\r\n" | "\r" = line.eol;
  void end;
}
const native: OpenLifuSession = session.native;
void [
  success,
  approved,
  transform,
  count,
  option,
  custom,
  sim,
  pin,
  ref,
  native,
  use,
];
