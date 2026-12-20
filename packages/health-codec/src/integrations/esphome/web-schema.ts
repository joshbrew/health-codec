/** ESPHome2026.10.1 web_server/light serializers. Optional fields reflect firmware features/detail=all,not invented defaults. */
export const esphomeWebSchemas = {
  sensor: { state: "string", value: "number|null", uom: "string?" },
  binary_sensor: { state: "string", value: "boolean" },
  text_sensor: { state: "string", value: "string" },
  switch: { state: "string", value: "boolean" },
  button: {},
  fan: {
    state: "string",
    value: "boolean",
    speed_level: "number?",
    speed_count: "number?",
    oscillation: "boolean?",
  },
  light: {
    value: "string",
    state: "string?",
    color: "color",
    brightness: "number?",
    color_mode: "string?",
    color_temp: "number?",
    white_value: "number?",
    effect: "string?",
    effect_index: "number?",
    effect_count: "number?",
    effects: "string[]?",
  },
  cover: {
    state: "string",
    value: "number",
    current_operation: "string",
    position: "number?",
    tilt: "number?",
    assumed_state: "boolean?",
  },
  number: {
    state: "string",
    value: "string",
    min_value: "string?",
    max_value: "string?",
    step: "string?",
    mode: "number?",
    uom: "string?",
  },
  date: { state: "string", value: "string" },
  time: { state: "string", value: "string" },
  datetime: { state: "string", value: "string" },
  text: {
    state: "string",
    value: "string",
    min_length: "number",
    max_length: "number",
    pattern: "string",
    mode: "number?",
  },
  select: { state: "string", value: "string", option: "string[]?" },
  climate: {
    state: "string",
    mode: "string",
    action: "string?",
    fan_mode: "string?",
    custom_fan_mode: "string?",
    preset: "string?",
    custom_preset: "string?",
    swing_mode: "string?",
    current_temperature: "string?",
    current_humidity: "string?",
    target_temperature: "string?",
    target_temperature_low: "string?",
    target_temperature_high: "string?",
    max_temp: "string?",
    min_temp: "string?",
    step: "number?",
    temperature_unit: "number?",
    modes: "string[]?",
    fan_modes: "string[]?",
    custom_fan_modes: "string[]?",
    swing_modes: "string[]?",
    presets: "string[]?",
    custom_presets: "string[]?",
  },
  lock: { state: "string", value: "number" },
  valve: {
    state: "string",
    value: "number",
    current_operation: "string",
    position: "number?",
  },
  alarm_control_panel: { state: "string", value: "number" },
  water_heater: {
    state: "string",
    value: "number",
    modes: "string[]?",
    min_temp: "number?",
    max_temp: "number?",
    step: "number?",
    temperature_unit: "number?",
    current_temperature: "number?",
    target_temperature_low: "number?",
    target_temperature_high: "number?",
    target_temperature: "number?",
    away: "boolean?",
    is_on: "boolean?",
  },
  infrared: {
    state: "string",
    value: "number",
    supports_transmitter: "boolean",
    supports_receiver: "boolean",
  },
  radio_frequency: {
    state: "string",
    value: "number",
    supports_transmitter: "boolean",
    supports_receiver: "boolean",
    frequency_min: "number?",
    frequency_max: "number?",
  },
  event: {
    event_type: "string?",
    event_types: "string[]?",
    device_class: "string?",
  },
  update: {
    state: "string",
    value: "string",
    current_version: "string?",
    title: "string?",
    summary: "string?",
    release_url: "string?",
  },
} as const;
for (const schema of Object.values(esphomeWebSchemas)) Object.freeze(schema);
Object.freeze(esphomeWebSchemas);
export type EsphomeWebDomain = keyof typeof esphomeWebSchemas;
export interface EsphomeWebColor {
  readonly r?: number;
  readonly g?: number;
  readonly b?: number;
  readonly c?: number;
  readonly w?: number;
}
type Value<S> = S extends `${infer T}?`
  ? Value<T>
  : S extends "number"
    ? number
    : S extends "number|null"
      ? number | null
      : S extends "boolean"
        ? boolean
        : S extends "string"
          ? string
          : S extends "string[]"
            ? readonly string[]
            : S extends "color"
              ? EsphomeWebColor
              : never;
type Shape<S> = {
  readonly [K in keyof S as S[K] extends `${string}?` ? never : K]: Value<S[K]>;
} & {
  readonly [K in keyof S as S[K] extends `${string}?` ? K : never]?: Value<
    S[K]
  >;
};
/** Native common metadata is emitted only by detail=all. Device is a configured sub-device name,not a physical serial. */
export interface EsphomeWebMetadata {
  readonly id: string;
  readonly name?: string;
  readonly device?: string;
  readonly icon?: string;
  readonly entity_category?: number;
  readonly is_disabled_by_default?: boolean;
  readonly sorting_weight?: number;
  readonly sorting_group?: string;
}
/** A specific domain yields its specific native fields. Strings stay strings (notably number/climate/date/time);sensor NaN may serialize null. */
export type EsphomeWebState<D extends EsphomeWebDomain> =
  D extends EsphomeWebDomain
    ? EsphomeWebMetadata & { readonly domain?: D } & Shape<
          (typeof esphomeWebSchemas)[D]
        >
    : never;
