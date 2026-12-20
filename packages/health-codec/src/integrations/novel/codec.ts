import {
  NovelError,
  type NovelColumn,
  type NovelHeader,
  type NovelLoadsolColumn,
  type NovelProfile,
  type NovelBatch,
} from "./types.js";
export const novelBound = (n: number, min: number, max: number) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new NovelError("input");
  return n;
};
/** Checked decimal grammar. loadsol documents comma thousands,period decimal;no locale autodetection or comma-decimal conversion. */
export function novelNumber(s: string, thousands = false): number {
  if (/^[+-]?nan$/i.test(s)) return NaN;
  if (/^[+-]?inf(?:inity)?$/i.test(s))
    return s[0] === "-" ? -Infinity : Infinity;
  const plain = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
  if (thousands && s.includes(",")) {
    if (!/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d*)?(?:[eE][+-]?\d+)?$/.test(s))
      throw new NovelError("format");
    s = s.replaceAll(",", "");
  }
  if (!plain.test(s)) throw new NovelError("format");
  const n = Number(s);
  if (!Number.isFinite(n)) throw new NovelError("format");
  return n;
}
const tokens = (s: string) => s.trim().split(/[\t ]+/);
export function loadsolColumns(
  input: readonly NovelLoadsolColumn[],
): readonly NovelColumn[] {
  if (!Array.isArray(input) || input.length < 2 || input.length > 512)
    throw new NovelError("input");
  const columns = input.map((c, index) => {
    if (
      !c ||
      typeof c.label !== "string" ||
      !c.label.length ||
      c.label.length > 1024 ||
      /[\x00-\x1f]/.test(c.label) ||
      typeof c.unit !== "string" ||
      !c.unit.length ||
      c.unit.length > 64 ||
      /[\x00-\x1f]/.test(c.unit) ||
      !["time", "force", "accelerometer", "other"].includes(c.kind) ||
      (c.side !== undefined && !["left", "right"].includes(c.side)) ||
      (c.axis !== undefined &&
        (typeof c.axis !== "string" || c.axis.length > 64)) ||
      (c.kind === "time"
        ? c.unit !== "s" || c.clockColumn !== undefined
        : !Number.isSafeInteger(c.clockColumn))
    )
      throw new NovelError("input");
    if (c.kind === "force" && c.unit !== "N") throw new NovelError("input");
    return Object.freeze({
      index,
      label: c.label,
      unit: c.unit,
      kind: c.kind,
      clockColumn: c.clockColumn,
      side: c.side,
      axis: c.axis,
    });
  });
  if (
    columns[0].kind !== "time" ||
    !columns.some((c) => c.kind === "force") ||
    new Set(columns.map((c) => c.label)).size !== columns.length
  )
    throw new NovelError("input");
  for (const c of columns)
    if (
      c.kind !== "time" &&
      (c.clockColumn! < 0 ||
        c.clockColumn! >= columns.length ||
        columns[c.clockColumn!].kind !== "time")
    )
      throw new NovelError("input");
  return Object.freeze(columns);
}
export function parseNovelHeader(
  profile: NovelProfile,
  rawLines: readonly string[],
  declared?: readonly NovelColumn[],
): NovelHeader {
  const lines = Object.freeze([...rawLines]);
  if (profile === "loadsol-ios-ascii") {
    if (
      lines.length !== 4 ||
      !/^File:\s*loadsol\b/i.test(lines[0]) ||
      !/^Comment:/i.test(lines[1]) ||
      !lines[2].trim() ||
      !lines[3].includes("Time") ||
      !lines[3].includes("Force") ||
      !declared
    )
      throw new NovelError("format");
    return Object.freeze({
      profile,
      rawLines: lines,
      columns: declared,
      layoutProvenance: "host-declared",
      native: Object.freeze({
        fileLine: lines[0],
        commentLine: lines[1],
        sensorLine: lines[2],
        unitsLine: lines[3],
      }),
    });
  }
  if (
    profile !== "pedar-asc-99" ||
    lines.length < 5 ||
    lines.length > 256 ||
    !/^file name:\s*.+\sdate\/time\s+.+$/.test(lines[0]) ||
    !/^sensor type:\s*\S/.test(lines[1]) ||
    !/^total time \[secs\]:/.test(lines[2]) ||
    !lines[2].includes("time per frame [secs]:") ||
    !lines[2].includes("scanning rate [Hz]:") ||
    !/^pressure values in\s+kPa$/.test(lines[3].trim())
  )
    throw new NovelError("format");
  const ids = Array.from({ length: 99 }, (_, i) => i + 1),
    maskLines = lines.filter((s) => /^(left|right) insole:/.test(s));
  if (
    !lines.some((s) => s.trim() === "mask definition:") ||
    maskLines.length !== 2
  )
    throw new NovelError("format");
  for (const side of ["left", "right"]) {
    const m = maskLines.find((s) => s.startsWith(side + " insole:"));
    if (!m) throw new NovelError("format");
    const values = m
      .slice(m.indexOf(":") + 1)
      .trim()
      .replace(/,$/, "")
      .split(",");
    if (
      values.length !== 99 ||
      values.some((s, i) => s.trim() !== String(ids[i]))
    )
      throw new NovelError("format");
  }
  const names = tokens(lines[lines.length - 1]);
  if (
    names[0] !== "time[secs]" ||
    names.length !== 199 ||
    names.slice(1).some((s, i) => s !== String(ids[i % 99]))
  )
    throw new NovelError("format");
  const columns: NovelColumn[] = [
    Object.freeze({ index: 0, label: "time[secs]", unit: "s", kind: "time" }),
  ];
  for (const side of ["left", "right"] as const)
    for (const sensorId of ids)
      columns.push(
        Object.freeze({
          index: columns.length,
          label: `${side} pressure ${sensorId}`,
          unit: "kPa",
          kind: "pressure",
          clockColumn: 0,
          side,
          sensorId,
        }),
      );
  return Object.freeze({
    profile,
    rawLines: lines,
    columns: Object.freeze(columns),
    pressureUnit: "kPa",
    geometry: "not-present",
    native: Object.freeze({
      fileLine: lines[0],
      sensorLine: lines[1],
      timingLine: lines[2],
      masks: Object.freeze(maskLines),
    }),
  });
}
export function novelRows<P extends NovelProfile>(
  header: NovelHeader<P>,
  rawRows: readonly string[],
  rowStart: number,
  done: boolean,
): NovelBatch<P> {
  const columns = header.columns.map((column) => ({
    column,
    values: new Float64Array(rawRows.length),
    finite: new Uint8Array(rawRows.length),
  }));
  for (let r = 0; r < rawRows.length; r++) {
    const cells = tokens(rawRows[r]);
    if (cells.length !== columns.length)
      throw new NovelError("format", rowStart + r + 1);
    for (let c = 0; c < cells.length; c++) {
      let value: number;
      try {
        value = novelNumber(cells[c], header.profile === "loadsol-ios-ascii");
      } catch {
        throw new NovelError("format", rowStart + r + 1);
      }
      if (columns[c].column.kind === "time" && !Number.isFinite(value))
        throw new NovelError("format", rowStart + r + 1);
      columns[c].values[r] = value;
      columns[c].finite[r] = Number.isFinite(value) ? 1 : 0;
    }
  }
  return {
    header,
    rowStart,
    rows: rawRows.length,
    columns,
    rawRows: [...rawRows],
    done,
  };
}
