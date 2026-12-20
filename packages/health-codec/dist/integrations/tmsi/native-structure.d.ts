type Scalar = "u16" | "u32" | "i16" | "i32" | "i8" | "u8" | "f32" | "f64" | "char";
type Fields = readonly (readonly [
    string,
    string | readonly [Scalar, number]
])[];
type Structures = Readonly<Record<string, {
    readonly fields: Fields;
}>>;
export declare function nativeArray(value: unknown, prototype: object, length: number, maximum: number): ArrayBufferView<ArrayBufferLike>;
/** Reviewed declaration tables own field widths;models retain their separate packed layouts. */
export declare function nativeStructure(value: unknown, fields: Fields, structures?: Structures, depth?: number): Record<string, unknown>;
export declare function nativeText(bytes: Uint8Array): string | null;
export {};
