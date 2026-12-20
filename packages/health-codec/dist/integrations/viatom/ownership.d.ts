/** One native host byte-link owner across all Viatom payload families. Release only after native close acknowledgement and pending work drain. */
export declare const viatomLinkOwners: WeakSet<object>;
/** One cipher provider owner across independently bundled native/automatic entries;failed cleanup stays quarantined. */
export declare const viatomCipherOwners: WeakSet<object>;
