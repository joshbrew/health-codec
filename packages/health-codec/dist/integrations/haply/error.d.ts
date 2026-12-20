export type HaplyErrorCode = 'input' | 'format' | 'capacity' | 'unsupported' | 'aborted' | 'deadline' | 'busy' | 'closed' | 'source' | 'identity' | 'callback';
/** Sanitized diagnostics contain no source messages,endpoint names or participant data. */
export declare class HaplyError extends Error {
    readonly code: HaplyErrorCode;
    constructor(code: HaplyErrorCode);
}
