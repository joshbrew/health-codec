export type NirsitModel = "nirsit" | "nirsit-lite-adult" | "nirsit-lite-kids";
export type NirsitLiteModel = Exclude<NirsitModel, "nirsit">;
export type NirsitLiteChannelId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21;
export interface NirsitLiteChannelReference<Model extends NirsitLiteModel = NirsitLiteModel, Channel extends NirsitLiteChannelId = NirsitLiteChannelId> {
    /** Manufacturer's 2022 channel-table identifier;not an LSL ordinal or a SNIRF column. */
    readonly channel: Channel;
    readonly model: Model;
    readonly sourceIndex: number;
    readonly detectorIndex: number;
    /** Nominal reference spacing,not measured probe coordinates. null preserves conflicting/unspecified Kids auxiliary spacing. */
    readonly separationMm: 8 | 20 | 25 | 30 | 35 | null;
    readonly availability: "documented" | "not-supported-in-reference";
    readonly distanceEvidence: "standard-model-column" | "shared-short-channel" | "adult-auxiliary" | "kids-auxiliary-conflict";
    readonly reference: "obelab-lite-channel-information-2022-page20";
}
/** Return an immutable historical reference row. Does not detect a device,certify current firmware or establish a stream's column order.
 * 18/21 are marked not-supported in this reference. Kids17/18/20/21 distances stay null because table/diagram/manual values differ.
 */
export declare function nirsitLiteChannel<const M extends NirsitLiteModel, const C extends NirsitLiteChannelId>(model: M, channel: C): NirsitLiteChannelReference<M, C>;
