import { type NovelInput, type NovelProfile, type NovelOptions, type NovelConnection } from "./types.js";
/** Independent bounded ASCII export reader. Never opens or modifies a physical device. */
export declare function openNovelAscii<const P extends NovelProfile>(profile: P, input: NovelInput, options: NovelOptions<P>): Promise<NovelConnection<P>>;
