export type AirthingsCode = 'input' | 'format' | 'version' | 'identity' | 'ownership' | 'busy' | 'closed' | 'aborted' | 'deadline' | 'transport' | 'unsupported' | 'capacity';
/** One shared error identity for isolated Wave and Atom entries. No native payload/identifier is included. */
export declare class AirthingsError extends Error {
    readonly code: AirthingsCode;
    readonly closeResult?: {
        readonly forced: boolean;
    };
    constructor(code: AirthingsCode);
}
