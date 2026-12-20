import type { EmWaveSessionInput, EmWaveSessionReadOptions, EmWaveSessionFile, EmWaveSqlInteger } from "./types.js";
export declare function emWaveInteger(value: unknown): value is EmWaveSqlInteger;
export declare function emWaveSettings(input: EmWaveSessionReadOptions): Readonly<{
    signal?: AbortSignal;
    expected: Readonly<{
        testRecId: EmWaveSqlInteger;
        clientRecId: EmWaveSqlInteger;
        endian?: 0 | 1;
    }>;
    blockElements: number;
    maxSessionBytes: number;
    maxMemoryBytes: number;
    maxBlockBytes: number;
    maxMetadataBytes: number;
}>;
/** References to be claimed by the common owner before return from a trusted opener;memory-only rows may replay with fresh owners. */
export declare function emWaveResources(input: EmWaveSessionInput): readonly object[];
/** Version9 native-record boundary only. Validates every column/length/pin before reading;native SQLite/JSON/XML formats are not guessed. */
export declare function openEmWaveSession(input: EmWaveSessionInput, options: EmWaveSessionReadOptions): EmWaveSessionFile;
