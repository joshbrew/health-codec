export declare class SensoError extends Error {
    readonly code: 'input' | 'format' | 'capacity' | 'truncated' | 'closed';
    constructor(code: 'input' | 'format' | 'capacity' | 'truncated' | 'closed');
}
