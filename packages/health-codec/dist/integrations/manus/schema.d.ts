/** MANUS SDK3.2.1 functional field/enum contracts;independent JS representation.
 * Vendor headers,comments,implementation and binaries are not redistributed. See source.json. */
export interface ManusField {
    readonly name: string;
    readonly type: string;
    readonly capacity?: number;
    readonly count?: string;
}
export declare const manusStructSchema: Readonly<Record<string, readonly ManusField[]>>;
