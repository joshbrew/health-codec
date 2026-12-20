import { type TekscanMovieInput, type TekscanMovieOptions, type TekscanMovieConnection } from "./types.js";
/** Independent bounded native MOVIE/ASCII_DATA reader. Import/construction uses
 * no filesystem path, SDK, R or native backend. Setup parses only header metadata;
 * the shared byte reader may fetch one bounded chunk beyond that header.
 * read() retains one matrix plus one frame-header lookahead, not movie history.
 * Supported observed layouts are documented in docs/motion/TEKSCAN.md; .FSX and graph/table
 * exports are separate contracts. Exact host pins do not authenticate a subject. */
export declare function openTekscanMovie(input: TekscanMovieInput, options: TekscanMovieOptions): Promise<TekscanMovieConnection>;
