import type { AranetQuantity } from './types.js';
/** Internal canonical scalar projection;raw words and invalid/ambiguous encodings survive unchanged. */
export declare const aranetQuantity: <U extends string>(raw: number, unit: U, divisor?: number, invalid?: boolean) => AranetQuantity<U>;
export declare const aranetTemperature: (raw: number) => AranetQuantity<"degC">;
export declare const aranetPressure: (raw: number) => AranetQuantity<"hPa">;
export declare const aranetHumidity2: (raw: number) => AranetQuantity<"%">;
