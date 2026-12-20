import { UltrasoundError } from "./types.js";
type R = Record<string, unknown>;
const fail = (): never => {
  throw new UltrasoundError("format");
};
const rec = (v: unknown): R =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as R) : fail();
const string = (v: unknown): void => {
  if (typeof v !== "string") fail();
};
const bool = (v: unknown): void => {
  if (typeof v !== "boolean") fail();
};
const tagged = (v: unknown): R => {
  const r = rec(v);
  string(r.$type);
  return r;
};
const num = (v: unknown): void => {
  if (typeof v === "number" && Number.isFinite(v)) return;
  const r = rec(v);
  if (
    Object.keys(r).length !== 1 ||
    !(
      ["nan", "inf", "-inf"].includes(r.$float as string) ||
      (typeof r.$float64 === "string" &&
        /^-?0x[01]\.[0-9a-f]{1,16}p[+-]\d{1,4}$/.test(r.$float64)) ||
      (typeof r.$integer === "string" &&
        /^-?(0|[1-9]\d{0,255})$/.test(r.$integer))
    )
  )
    fail();
};
const maybe = (v: unknown, f: (v: unknown) => void) => {
  if (v !== null) f(v);
};
const array = (v: unknown, f: (v: unknown) => void): void => {
  if (!Array.isArray(v)) fail();
  for (const item of v as unknown[]) f(item);
};
const nums = (v: unknown) => array(v, num);
const aperture = (v: unknown) => {
  if (Array.isArray(v))
    array(v, (x) => {
      if (typeof x !== "boolean" && x !== 0 && x !== 1) fail();
    });
  else {
    const r = tagged(v);
    for (const k of ["center", "center_element", "size"]) maybe(r[k], num);
  }
};
const excitation = (v: unknown) => {
  const r = tagged(v);
  if ("segments" in r) {
    array(r.segments, (s) => {
      const q = tagged(s);
      nums(q.duration);
      nums(q.state);
    });
    nums(r.n_repeats);
  } else {
    for (const k of ["center_frequency", "n_periods", "amplitude_level"])
      num(r[k]);
    bool(r.inverse);
  }
};
const tx = (v: unknown) => {
  const r = tagged(v);
  aperture(r.aperture);
  excitation(r.excitation);
  maybe(r.delays, nums);
  for (const k of ["focus", "angle", "speed_of_sound"]) maybe(r[k], num);
  string(r.placement);
};
const rx = (v: unknown) => {
  const r = tagged(v);
  aperture(r.aperture);
  for (const k of ["sample_range", "depth_range", "time_range"])
    maybe(r[k], nums);
  num(r.downsampling_factor);
  nums(r.padding);
  string(r.init_delay);
  string(r.placement);
};
const sequence = (v: unknown) => {
  const r = tagged(v);
  array(r.ops, (op) => {
    const q = tagged(op);
    if (q.tx && typeof q.tx === "object" && "$set" in q.tx)
      array((q.tx as R).$set, tx);
    else tx(q.tx);
    rx(q.rx);
    num(q.pri);
  });
  nums(r.tgc_curve);
  maybe(r.sri, num);
  num(r.n_repeats);
  maybe(r.name, string);
};
const probe = (v: unknown) => {
  const r = tagged(v),
    m = tagged(r.model),
    id = tagged(m.model_id);
  string(id.manufacturer);
  string(id.name);
  if (!Object.hasOwn(r, "device_id")) fail();
  for (const k of ["n_elements", "pitch", "curvature_radius"]) num(m[k]);
  for (const k of ["tx_frequency_range", "voltage_range"]) maybe(m[k], nums);
  for (const k of ["element_pos_x", "element_pos_z", "element_angle"])
    if (m[k] !== undefined) nums(m[k]);
  maybe(m.lens, (v) => {
    const q = tagged(v);
    num(q.thickness);
    num(q.speed_of_sound);
    maybe(q.focus, num);
  });
  maybe(m.matching_layer, (v) => {
    const q = tagged(v);
    num(q.thickness);
    num(q.speed_of_sound);
  });
};
/** Validate projected hint shapes, retaining unrecognized native fields. Does not enforce vendor semantics, clinical meaning or source authenticity. */
export function checkArrusMetadata(v: unknown): void {
  const m = rec(v),
    c = tagged(m.context),
    d = tagged(c.device),
    desc = tagged(m.data_description);
  if (Array.isArray(d.probe)) array(d.probe, probe);
  else probe(d.probe);
  num(d.sampling_frequency);
  if (d.data_sampling_frequency !== undefined) num(d.data_sampling_frequency);
  sequence(c.raw_sequence);
  for (const k of ["sequence", "medium", "custom_data"])
    if (!Object.hasOwn(c, k)) fail();
  array(c.constants, () => {});
  if (desc.sampling_frequency !== undefined) num(desc.sampling_frequency);
  if (desc.spacing !== undefined)
    maybe(desc.spacing, (s) => array(tagged(s).coordinates, nums));
  if (!Object.hasOwn(m, "version")) fail();
  maybe(m.name, string);
}
