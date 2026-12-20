/** ESPHome2026.10.1 web_server/light serializers. Optional fields reflect firmware features/detail=all,not invented defaults. */
export declare const esphomeWebSchemas: {
    readonly sensor: {
        readonly state: "string";
        readonly value: "number|null";
        readonly uom: "string?";
    };
    readonly binary_sensor: {
        readonly state: "string";
        readonly value: "boolean";
    };
    readonly text_sensor: {
        readonly state: "string";
        readonly value: "string";
    };
    readonly switch: {
        readonly state: "string";
        readonly value: "boolean";
    };
    readonly button: {};
    readonly fan: {
        readonly state: "string";
        readonly value: "boolean";
        readonly speed_level: "number?";
        readonly speed_count: "number?";
        readonly oscillation: "boolean?";
    };
    readonly light: {
        readonly value: "string";
        readonly state: "string?";
        readonly color: "color";
        readonly brightness: "number?";
        readonly color_mode: "string?";
        readonly color_temp: "number?";
        readonly white_value: "number?";
        readonly effect: "string?";
        readonly effect_index: "number?";
        readonly effect_count: "number?";
        readonly effects: "string[]?";
    };
    readonly cover: {
        readonly state: "string";
        readonly value: "number";
        readonly current_operation: "string";
        readonly position: "number?";
        readonly tilt: "number?";
        readonly assumed_state: "boolean?";
    };
    readonly number: {
        readonly state: "string";
        readonly value: "string";
        readonly min_value: "string?";
        readonly max_value: "string?";
        readonly step: "string?";
        readonly mode: "number?";
        readonly uom: "string?";
    };
    readonly date: {
        readonly state: "string";
        readonly value: "string";
    };
    readonly time: {
        readonly state: "string";
        readonly value: "string";
    };
    readonly datetime: {
        readonly state: "string";
        readonly value: "string";
    };
    readonly text: {
        readonly state: "string";
        readonly value: "string";
        readonly min_length: "number";
        readonly max_length: "number";
        readonly pattern: "string";
        readonly mode: "number?";
    };
    readonly select: {
        readonly state: "string";
        readonly value: "string";
        readonly option: "string[]?";
    };
    readonly climate: {
        readonly state: "string";
        readonly mode: "string";
        readonly action: "string?";
        readonly fan_mode: "string?";
        readonly custom_fan_mode: "string?";
        readonly preset: "string?";
        readonly custom_preset: "string?";
        readonly swing_mode: "string?";
        readonly current_temperature: "string?";
        readonly current_humidity: "string?";
        readonly target_temperature: "string?";
        readonly target_temperature_low: "string?";
        readonly target_temperature_high: "string?";
        readonly max_temp: "string?";
        readonly min_temp: "string?";
        readonly step: "number?";
        readonly temperature_unit: "number?";
        readonly modes: "string[]?";
        readonly fan_modes: "string[]?";
        readonly custom_fan_modes: "string[]?";
        readonly swing_modes: "string[]?";
        readonly presets: "string[]?";
        readonly custom_presets: "string[]?";
    };
    readonly lock: {
        readonly state: "string";
        readonly value: "number";
    };
    readonly valve: {
        readonly state: "string";
        readonly value: "number";
        readonly current_operation: "string";
        readonly position: "number?";
    };
    readonly alarm_control_panel: {
        readonly state: "string";
        readonly value: "number";
    };
    readonly water_heater: {
        readonly state: "string";
        readonly value: "number";
        readonly modes: "string[]?";
        readonly min_temp: "number?";
        readonly max_temp: "number?";
        readonly step: "number?";
        readonly temperature_unit: "number?";
        readonly current_temperature: "number?";
        readonly target_temperature_low: "number?";
        readonly target_temperature_high: "number?";
        readonly target_temperature: "number?";
        readonly away: "boolean?";
        readonly is_on: "boolean?";
    };
    readonly infrared: {
        readonly state: "string";
        readonly value: "number";
        readonly supports_transmitter: "boolean";
        readonly supports_receiver: "boolean";
    };
    readonly radio_frequency: {
        readonly state: "string";
        readonly value: "number";
        readonly supports_transmitter: "boolean";
        readonly supports_receiver: "boolean";
        readonly frequency_min: "number?";
        readonly frequency_max: "number?";
    };
    readonly event: {
        readonly event_type: "string?";
        readonly event_types: "string[]?";
        readonly device_class: "string?";
    };
    readonly update: {
        readonly state: "string";
        readonly value: "string";
        readonly current_version: "string?";
        readonly title: "string?";
        readonly summary: "string?";
        readonly release_url: "string?";
    };
};
export type EsphomeWebDomain = keyof typeof esphomeWebSchemas;
export interface EsphomeWebColor {
    readonly r?: number;
    readonly g?: number;
    readonly b?: number;
    readonly c?: number;
    readonly w?: number;
}
type Value<S> = S extends `${infer T}?` ? Value<T> : S extends "number" ? number : S extends "number|null" ? number | null : S extends "boolean" ? boolean : S extends "string" ? string : S extends "string[]" ? readonly string[] : S extends "color" ? EsphomeWebColor : never;
type Shape<S> = {
    readonly [K in keyof S as S[K] extends `${string}?` ? never : K]: Value<S[K]>;
} & {
    readonly [K in keyof S as S[K] extends `${string}?` ? K : never]?: Value<S[K]>;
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
export type EsphomeWebState<D extends EsphomeWebDomain> = D extends EsphomeWebDomain ? EsphomeWebMetadata & {
    readonly domain?: D;
} & Shape<(typeof esphomeWebSchemas)[D]> : never;
export {};
