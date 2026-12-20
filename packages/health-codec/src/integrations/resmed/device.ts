import {
  edfDevice,
  type EdfDeviceOptions,
  type EdfMapping,
  type EdfSelection,
} from "../../files/edf-device.js";
import { HealthImportError } from "../../files/binary.js";

/** Exact selected label facts;no prefix matching,localization guessing,unit conversion or mode inference.
 * Independent EDF profile,not an OSCAR loader dependency. Other labels stay available in the native record.
 */
const oximetry = {
  pulse: {
    metric: "heartRate",
    labels: ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"],
  },
  oxygenSaturation: { metric: "oxygenSaturation", labels: ["SpO2", "SpO2.1s"] },
} as const;
const definitions = {
  BRP: {
    flow: { metric: "respiration", labels: ["Flow", "Flow.40ms"] },
    maskPressure: { metric: "pressure", labels: ["Mask Pres", "Press.40ms"] },
    /** Native numeric respiratory-event/trigger-cycle codes;not classified clinical events or boolean flags. */
    respiratoryEventCodes: {
      metric: "respiration",
      labels: ["Resp Event", "TrigCycEvt.40ms"],
    },
  },
  /** Newer stock AS11 standalone trigger/cycle code export;not a clinical event classifier. */
  TCV: {
    respiratoryEventCodes: {
      metric: "respiration",
      labels: ["TrigCycEvt.40ms"],
    },
  },
  PLD: {
    maskPressure: { metric: "pressure", labels: ["Mask Pres", "MaskPress.2s"] },
    /** Press.2s can be mode-dependent;this role deliberately makes no IPAP/therapy-mode claim. */
    nativePressure: {
      metric: "pressure",
      labels: ["Therapy Pres", "Press.2s"],
    },
    leak: {
      metric: "respiration",
      labels: ["Leak", "Leck", "Fuites", "Fuite", "Fuga", "Lekk", "Leak.2s"],
    },
    respiratoryRate: {
      metric: "respiration",
      labels: ["RR", "AF", "FR", "RespRate.2s"],
    },
    minuteVentilation: {
      metric: "respiration",
      labels: ["MV", "VM", "MinVent.2s"],
    },
    tidalVolume: { metric: "respiration", labels: ["Vt", "VC", "TidVol.2s"] },
    inspiratoryExpiratoryRatio: {
      metric: "respiration",
      labels: ["I:E", "IERatio.2s"],
    },
    snore: { metric: "respiration", labels: ["Snore", "Snore.2s"] },
    flowLimitation: {
      metric: "respiration",
      labels: ["FFL Index", "FlowLim.2s"],
    },
    inspiratoryTime: {
      metric: "respiration",
      labels: ["Ti", "B5ITime.2s", "Ti.2s"],
    },
    expiratoryTime: { metric: "respiration", labels: ["Te", "B5ETime.2s"] },
    targetVentilation: {
      metric: "respiration",
      labels: ["TgMV", "TgtVent.2s"],
    },
    inspiratoryPressure: {
      metric: "pressure",
      labels: ["Insp Pres", "IPAP", "S.BL.IPAP", "S.S.IPAP"],
    },
    expiratoryPressure: {
      metric: "pressure",
      labels: [
        "Exp Pres",
        "EprPress.2s",
        "EPAP",
        "S.BL.EPAP",
        "EPRPress.2s",
        "S.S.EPAP",
      ],
    },
    alveolarMinuteVentilation: {
      metric: "respiration",
      labels: ["AlvMinVent.2s"],
    },
    spontaneousCycleRatio: { metric: "respiration", labels: ["CLRatio.2s"] },
    spontaneousTriggerRatio: { metric: "respiration", labels: ["TRRatio.2s"] },
  },
  // The pinned loader routes SA2 through the same SAD oximetry owner;these are filename profiles,not model aliases.
  SAD: oximetry,
  SA2: oximetry,
  EVE: {},
  CSL: {},
} as const;
for (const table of Object.values(definitions)) {
  for (const spec of Object.values(table)) {
    Object.freeze(spec.labels);
    Object.freeze(spec);
  }
  Object.freeze(table);
}
/** Discover selected roles/labels before reading a header;each selected index must match its exact native label. */
export const resmedEdfProfiles = Object.freeze(definitions);
export type ResmedEdfKind = keyof typeof definitions;
type Table<K extends ResmedEdfKind> = (typeof definitions)[K];
export type ResmedEdfChannel<K extends ResmedEdfKind = ResmedEdfKind> =
  K extends ResmedEdfKind
    ? {
        [R in keyof Table<K>]: Table<K>[R] extends {
          labels: readonly (infer L)[];
        }
          ? {
              readonly role: R;
              readonly label: L;
              readonly signalIndex: number;
            }
          : never;
      }[keyof Table<K>]
    : never;
type Metric<C> = C extends { role: infer R; label: infer L }
  ? {
      [K in ResmedEdfKind]: {
        [P in keyof Table<K>]: P extends R
          ? Table<K>[P] extends { metric: infer M; labels: readonly unknown[] }
            ? L extends Table<K>[P]["labels"][number]
              ? M
              : never
            : never
          : never;
      }[keyof Table<K>];
    }[ResmedEdfKind]
  : never;
type Mapping<C> = {
  [M in Metric<C> & keyof EdfMapping]: readonly EdfSelection[];
};
type Events<K> = K extends "EVE" | "CSL" ? true : false;
export type ResmedEdfOptions<Input> = Omit<
  EdfDeviceOptions<Input>,
  "events" | "format" | "id"
>;

/** One explicitly chosen ResMed EDF file,one canonical record cursor.
 * Common getters only exist for selected signal roles;native .api.connection().metadata()/read() retain every channel.
 * EVE/CSL use an empty selection and expose uninterpreted EDF annotation events,including raw durations/bytes.
 * Host owns model/file provenance;labels alone do not authenticate a ResMed device or identify treatment mode.
 * Does not assemble nights,calculate AHI/sleep,repair headers,decode CRC or interpret settings.
 */
export function resmedEdfDevice<
  Input,
  const K extends ResmedEdfKind,
  const C extends readonly ResmedEdfChannel<K>[],
>(kind: K, channels: C, options: ResmedEdfOptions<Input>) {
  if (
    !Object.hasOwn(definitions, kind) ||
    !Array.isArray(channels) ||
    channels.length > 4096
  )
    throw new HealthImportError("input");
  const table = definitions[kind] as Record<
    string,
    { metric: keyof EdfMapping; labels: readonly string[] }
  >;
  const events = kind === "EVE" || kind === "CSL";
  if (events && channels.length) throw new HealthImportError("input");
  const mapping: Partial<Record<keyof EdfMapping, EdfSelection[]>> = {},
    roles = new Set<string>(),
    indices = new Set<number>();
  for (const channel of channels) {
    if (
      !channel ||
      typeof channel.role !== "string" ||
      !Object.hasOwn(table, channel.role)
    )
      throw new HealthImportError("input");
    const spec = table[channel.role];
    if (
      !spec.labels.includes(channel.label as string) ||
      roles.has(channel.role) ||
      indices.has(channel.signalIndex)
    )
      throw new HealthImportError("input");
    roles.add(channel.role);
    indices.add(channel.signalIndex);
    (mapping[spec.metric] ??= []).push({
      signalIndex: channel.signalIndex,
      label: channel.label as string,
    });
  }
  return edfDevice<Input, Mapping<C[number]>, Events<K>>(
    mapping as Mapping<C[number]>,
    {
      ...options,
      format: "edf",
      events: events as Events<K>,
      id: `resmed:${kind.toLowerCase()}:selected-edf`,
    },
  );
}
