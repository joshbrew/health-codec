import { SnirfError } from "./reader.js";
import type {
  SnirfRecording,
  SnirfSubject,
  SnirfDatasetInfo,
} from "./types.js";
export interface SnirfSelection {
  /** Exact subject group path. Required for a multi-subject file;no ID/name/first-subject fallback. */
  readonly subject?: string;
  readonly expected: {
    /** Exact native SubjectID,not an authorization token or inferred participant mapping. */
    readonly subjectId: string;
    /** Optional exact native string tags. No guessed manufacturer/model keys,normalization or numeric coercion. SubjectID has its one canonical subjectId pin. */
    readonly metaDataTags?: Readonly<Record<string, string>>;
  };
}
function object(v: unknown, keys?: readonly string[]): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new SnirfError("input");
  const out = Object.create(null) as Record<string, unknown>;
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (
      typeof k !== "string" ||
      (keys && !keys.includes(k)) ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined
    )
      throw new SnirfError("input");
    out[k] = d.value;
  }
  return out;
}
/** Bounded immutable host selection;at most32string tags/8192combined UTF16 code units. No recording I/O. */
export function validateSnirfSelection(
  input: SnirfSelection,
): Readonly<SnirfSelection> {
  const o = object(input, ["subject", "expected"]),
    e = object(o.expected, ["subjectId", "metaDataTags"]);
  if (
    typeof e.subjectId !== "string" ||
    !e.subjectId.length ||
    e.subjectId.length > 1024
  )
    throw new SnirfError("input");
  if (
    o.subject !== undefined &&
    (typeof o.subject !== "string" ||
      !/^\/nirs(?:[1-9][0-9]*)?$/.test(o.subject) ||
      o.subject.length > 128)
  )
    throw new SnirfError("input");
  const tags =
      e.metaDataTags === undefined ? undefined : object(e.metaDataTags),
    out = Object.create(null) as Record<string, string>;
  let size = e.subjectId.length;
  if (tags) {
    if (Object.keys(tags).length > 32) throw new SnirfError("bounds");
    for (const [k, v] of Object.entries(tags)) {
      if (
        !k.length ||
        k.length > 128 ||
        /[\/\x00-\x1f\x7f]/.test(k) ||
        k === "SubjectID" ||
        typeof v !== "string" ||
        v.length > 1024
      )
        throw new SnirfError("input");
      size += k.length + v.length;
      if (size > 8192) throw new SnirfError("bounds");
      out[k] = v;
    }
  }
  return Object.freeze({
    ...(o.subject === undefined ? {} : { subject: o.subject as string }),
    expected: Object.freeze({
      subjectId: e.subjectId,
      ...(tags ? { metaDataTags: Object.freeze(out) } : {}),
    }),
  });
}
/** Take ownership of one recording and expose only the selected subject's native surface.
 * Checks exact native identity/tags before any waveform read;failure closes the owned recording.
 * Manifest/dataset paths and readData/readAux/readStim are scoped to that subject. Root formatVersion stays readable.
 * Raw samples,time/probe/measurement/aux/event/extension values retain the canonical SNIRF shapes;no waveform copy or reinterpretation.
 */
export async function scopeSnirfRecording(
  recording: SnirfRecording,
  input: SnirfSelection,
): Promise<SnirfRecording> {
  try {
    const o = validateSnirfSelection(input),
      subjects = recording.manifest.subjects,
      original = o.subject
        ? subjects.find((s) => s.path === o.subject)
        : subjects.length === 1
          ? subjects[0]
          : undefined;
    if (!original) throw new SnirfError("input");
    const tags = original.metaDataTags;
    if (
      !Object.hasOwn(tags, "SubjectID") ||
      tags.SubjectID !== o.expected.subjectId ||
      Object.entries(o.expected.metaDataTags ?? {}).some(
        ([k, v]) => !Object.hasOwn(tags, k) || tags[k] !== v,
      )
    )
      throw new SnirfError("ownership");
    const path = original.path;
    if (
      typeof path !== "string" ||
      !/^\/nirs(?:[1-9][0-9]*)?$/.test(path) ||
      (["data", "aux", "stim"] as const).some(
        (kind) =>
          !Array.isArray(original[kind]) ||
          original[kind].some(
            (p) =>
              typeof p !== "string" ||
              !p.startsWith(path + "/") ||
              !new RegExp("^" + kind + "(?:[1-9][0-9]*)?$").test(
                p.slice(path.length + 1),
              ),
          ),
      )
    )
      throw new SnirfError("ownership");
    const subject: SnirfSubject = Object.freeze({
        path: original.path,
        metaDataTags: Object.freeze({ ...tags }),
        data: Object.freeze([...original.data]),
        aux: Object.freeze([...original.aux]),
        stim: Object.freeze([...original.stim]),
      }),
      datasets: Record<string, SnirfDatasetInfo> = Object.create(null),
      allowed = new Set<string>();
    for (const [key, info] of Object.entries(recording.manifest.datasets))
      if (key === "/formatVersion" || key.startsWith(path + "/")) {
        allowed.add(key);
        datasets[key] = Object.freeze({
          ...info,
          shape: info.shape === null ? null : Object.freeze([...info.shape]),
        });
      }
    const manifest = Object.freeze({
      formatVersion: recording.manifest.formatVersion,
      subjects: Object.freeze([subject]),
      datasets: Object.freeze(datasets),
    });
    const own = (id: string, series: string, kind: "data" | "aux" | "stim") => {
      if (id !== path || !subject[kind].includes(series))
        throw new SnirfError("ownership");
    };
    return Object.freeze({
      manifest,
      get closed() {
        return recording.closed;
      },
      async readData(id, series, request) {
        own(id, series, "data");
        const r = await recording.readData(id, series, request);
        return { ...r, subject };
      },
      async readAux(id, series, request) {
        own(id, series, "aux");
        const r = await recording.readAux(id, series, request);
        return { ...r, subject };
      },
      async readStim(id, series, request) {
        own(id, series, "stim");
        const r = await recording.readStim(id, series, request);
        return { ...r, subject };
      },
      async readDataset(key, request) {
        if (!allowed.has(key)) throw new SnirfError("ownership");
        return recording.readDataset(key, request);
      },
      close: () => recording.close(),
    } satisfies SnirfRecording);
  } catch (error) {
    try {
      await recording.close();
    } catch {
      throw new SnirfError("backend");
    }
    throw error;
  }
}
