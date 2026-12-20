/** Internal bounded structural rules,not a general-purpose JSON Schema engine. */
export interface HaplySchema {
    readonly ref?: string;
    readonly type?: string;
    readonly format?: string;
    readonly properties?: Readonly<Record<string, HaplySchema>>;
    readonly required?: readonly string[];
    readonly items?: HaplySchema;
    readonly additionalProperties?: boolean | HaplySchema;
    readonly minimum?: number;
    readonly maximum?: number;
    readonly exclusiveMinimum?: boolean | number;
    readonly exclusiveMaximum?: boolean | number;
    readonly minItems?: number;
    readonly maxItems?: number;
    readonly enum?: readonly unknown[];
    readonly oneOf?: readonly HaplySchema[];
    readonly anyOf?: readonly HaplySchema[];
    readonly allOf?: readonly HaplySchema[];
}
export interface HaplyHttpOperationSpec {
    readonly method: string;
    readonly path: string;
    readonly input: HaplySchema;
    readonly responses: Readonly<Record<string, HaplySchema>>;
    readonly mutates: boolean;
    readonly deprecated: boolean;
}
