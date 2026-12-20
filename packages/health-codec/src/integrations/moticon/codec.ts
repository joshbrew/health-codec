import {
  MoticonError,
  type MoticonHeader,
  type MoticonColumn,
  type MoticonBatch,
  type MoticonUdpLayout,
} from "./types.js";
export function moticonBound(n: number, min: number, max: number): number {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new MoticonError("input");
  return n;
}
const numberPattern =
  /^[+-]?(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|inf(?:inity)?|nan)$/i;
export function moticonNumber(s: string, line = 0): number {
  if (s === "") return NaN;
  if (!numberPattern.test(s)) throw new MoticonError("format", line);
  if (/^[+-]?nan$/i.test(s)) return NaN;
  if (/^[+-]?inf(?:inity)?$/i.test(s))
    return s[0] === "-" ? -Infinity : Infinity;
  const n = Number(s);
  if (!Number.isFinite(n)) throw new MoticonError("format", line);
  return n;
}
/** Native desktop labels, not raw BLE protobuf units. Unknown/external/computed columns remain numeric and available in activity. */
function column(label: string, index: number): MoticonColumn {
  if (!label.length || label.length > 1024 || /[\x00-\x1f]/.test(label))
    throw new MoticonError("format");
  const unit = /\[([^\]]*)\]$/.exec(label)?.[1] ?? "",
    side = /^(left|right) /.exec(label)?.[1] as "left" | "right" | undefined;
  let kind: MoticonColumn["kind"] = "other";
  if (index === 0) {
    if (label !== "time") throw new MoticonError("format");
    kind = "time";
  } else if (/^(left|right) pressure (?:[1-9]|1[0-6])\[N\/cm²\]$/.test(label))
    kind = "pressure";
  else if (/^(left|right) total force\[N\]$/.test(label)) kind = "force";
  else if (/^(left|right) acceleration [XYZ]\[g\]$/.test(label))
    kind = "accelerometer";
  else if (/^(left|right) angular [XYZ]\[dps\]$/.test(label))
    kind = "gyroscope";
  else if (
    /^(left|right) center of pressure [XY]\[-0\.5\.\.\.\+0\.5\]$/.test(label)
  )
    kind = "centerOfPressure";
  return Object.freeze({
    index,
    label,
    unit: index === 0 ? "s" : unit,
    kind,
    side,
  });
}
/** Original metadata is a list, avoiding duplicate loss or special-property interpretation. Start timestamp/local time remain strings. */
export function moticonTextHeader(
  lines: readonly string[],
  clockId: string,
  maxColumns = 512,
): MoticonHeader {
  const metadata: { key: string; value: string }[] = [],
    rawLines = [...lines];
  let labels: string[] | undefined;
  for (const line of lines) {
    if (!line.startsWith("#")) throw new MoticonError("format");
    const body = line.slice(1).replace(/^ /, "");
    if (body.startsWith("time\t") || body === "time") {
      if (labels) throw new MoticonError("format");
      labels = body.split("\t");
    } else {
      const at = body.indexOf(":");
      if (at >= 0)
        metadata.push(
          Object.freeze({
            key: body.slice(0, at),
            value: body.slice(at + 1).replace(/^ /, ""),
          }),
        );
    }
  }
  if (
    !labels ||
    labels.length < 2 ||
    !["Start time", "Duration", "Sensor insoles"].every((k) =>
      metadata.some((m) => m.key === k),
    )
  )
    throw new MoticonError("format");
  if (labels.length > moticonBound(maxColumns, 2, 4096))
    throw new MoticonError("capacity");
  if (new Set(labels).size !== labels.length) throw new MoticonError("format");
  const columns = labels.map(column),
    eventPairs: { labelColumn: number; valueColumn: number; group: string }[] =
      [];
  for (let i = 1; i < columns.length - 1; i++)
    if (
      labels[i].endsWith(" label[]") &&
      labels[i + 1] === labels[i].slice(0, -8) + "[]"
    ) {
      eventPairs.push(
        Object.freeze({
          labelColumn: i,
          valueColumn: i + 1,
          group: labels[i + 1].slice(0, -2),
        }),
      );
      columns[i] = Object.freeze({ ...columns[i], kind: "eventLabel" });
      columns[i + 1] = Object.freeze({ ...columns[i + 1], kind: "eventValue" });
      i++;
    }
  return Object.freeze({
    profile: "opengo-text-export",
    columns: Object.freeze(columns),
    metadata: Object.freeze(metadata),
    rawLines: Object.freeze(rawLines),
    eventPairs: Object.freeze(eventPairs),
    clock: Object.freeze({ kind: "device", unit: "s", clockId }),
  });
}
/** UDP contains only whitespace-delimited numbers. Schema identity is host-declared, not authenticated by the sender. */
export function moticonUdpHeader(layout: MoticonUdpLayout): MoticonHeader {
  if (
    layout?.profile !== "opengo-desktop-udp-text" ||
    !Array.isArray(layout.columns) ||
    layout.columns.length < 2 ||
    layout.columns.length > 512 ||
    !layout.clock ||
    typeof layout.clock.unit !== "string" ||
    !layout.clock.unit.length ||
    layout.clock.unit.length > 64 ||
    typeof layout.clock.clockId !== "string" ||
    !layout.clock.clockId.length ||
    layout.clock.clockId.length > 256
  )
    throw new MoticonError("input");
  const columns = layout.columns.map((c, index) => {
    if (
      !c ||
      typeof c.label !== "string" ||
      !c.label.length ||
      c.label.length > 1024 ||
      /[\x00-\x1f]/.test(c.label) ||
      typeof c.unit !== "string" ||
      c.unit.length > 64 ||
      ![
        "pressure",
        "force",
        "accelerometer",
        "gyroscope",
        "centerOfPressure",
        "other",
        "time",
      ].includes(c.kind) ||
      (c.side !== undefined && !["left", "right"].includes(c.side)) ||
      (index === 0 ? c.kind !== "time" : c.kind === "time")
    )
      throw new MoticonError("input");
    return Object.freeze({
      index,
      label: c.label,
      unit: c.unit,
      kind: c.kind,
      side: c.side,
    });
  });
  if (
    new Set(columns.map((c) => c.label)).size !== columns.length ||
    columns[0].unit !== layout.clock.unit
  )
    throw new MoticonError("input");
  return Object.freeze({
    profile: layout.profile,
    columns: Object.freeze(columns),
    rawLines: Object.freeze([]),
    metadata: Object.freeze([]),
    eventPairs: Object.freeze([]),
    clock: Object.freeze({
      kind: "device",
      unit: layout.clock.unit,
      clockId: layout.clock.clockId,
    }),
  });
}
export function moticonRows(
  header: MoticonHeader,
  rawRows: readonly string[],
  rowStart: number,
  done: boolean,
  udp = false,
): MoticonBatch {
  const rows = rawRows.length,
    channels = header.columns
      .filter((c) => c.kind !== "eventLabel")
      .map((c) => ({
        column: c,
        values: new Float64Array(rows),
        present: new Uint8Array(rows),
        finite: new Uint8Array(rows),
      })),
    events: MoticonBatch["events"][number][] = [];
  const byIndex = new Map(channels.map((c) => [c.column.index, c]));
  for (let r = 0; r < rows; r++) {
    const cells = udp
      ? rawRows[r].trim().split(/[\t\n\v\f\r ]+/)
      : rawRows[r].split("\t");
    if (cells.length !== header.columns.length)
      throw new MoticonError("format", rowStart + r + 1);
    for (const c of channels) {
      const s = cells[c.column.index],
        n = moticonNumber(s, rowStart + r + 1);
      c.values[r] = n;
      c.present[r] = s !== "" ? 1 : 0;
      c.finite[r] = Number.isFinite(n) ? 1 : 0;
    }
    if (!Number.isFinite(byIndex.get(0)!.values[r]))
      throw new MoticonError("format", rowStart + r + 1);
    for (const p of header.eventPairs)
      if (cells[p.labelColumn] !== "")
        events.push({
          rowIndex: rowStart + r,
          time: byIndex.get(0)!.values[r],
          group: p.group,
          label: cells[p.labelColumn],
          value: byIndex.get(p.valueColumn)!.values[r],
        });
  }
  return {
    header,
    rowStart,
    rows,
    times: byIndex.get(0)!.values,
    channels,
    events,
    rawRows: [...rawRows],
    done,
  };
}
export function decodeMoticonUdp(
  bytes: Uint8Array,
  layout: MoticonUdpLayout,
): MoticonBatch {
  const header = moticonUdpHeader(layout);
  return decodeMoticonUdpBatch(bytes, header);
}
/** Internal feed path reuses its immutable checked header rather than rebuilding it for every datagram. */
export function decodeMoticonUdpBatch(
  bytes: Uint8Array,
  header: MoticonHeader,
): MoticonBatch {
  if (
    !(bytes instanceof Uint8Array) ||
    (typeof SharedArrayBuffer !== "undefined" &&
      bytes.buffer instanceof SharedArrayBuffer)
  )
    throw new MoticonError("input");
  if (!bytes.length || bytes.length > 65507) throw new MoticonError("capacity");
  const raw = new Uint8Array(bytes);
  if (raw.some((c) => c > 127 || c === 0)) throw new MoticonError("format");
  const text = new TextDecoder().decode(raw),
    batch = moticonRows(header, [text], 0, false, true);
  return { ...batch, rawDatagram: raw };
}
