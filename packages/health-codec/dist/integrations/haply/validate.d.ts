import type { HaplySchema } from './schema-types.js';
/** Structural alternatives intentionally do not infer hardware subtype from overlapping optional fields. */
export declare function validate(value: unknown, schema: HaplySchema, table: Readonly<Record<string, HaplySchema>>, maxSteps: number, strict?: boolean): void;
