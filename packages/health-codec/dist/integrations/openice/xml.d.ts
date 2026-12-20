import type { OpenIceSelection } from "./types.js";
export type IceShape = {
    kind: string;
    name?: string;
    item?: IceShape;
    max?: number;
};
export type IceDefinition = {
    kind: string;
    value?: IceShape;
    values?: readonly string[];
    extensibility?: string;
    fields?: readonly {
        name: string;
        key: boolean;
        type: IceShape;
    }[];
};
export declare const openIceSchema: {
    readonly definitions: Readonly<Record<string, IceDefinition>>;
    readonly topics: Readonly<Record<string, string>>;
};
/** Pure generation of bounded,read-only Connext XML. No file includes,macros,plugins,publishers or control readers. */
export declare function openIceConnectorXml(input: OpenIceSelection): string;
