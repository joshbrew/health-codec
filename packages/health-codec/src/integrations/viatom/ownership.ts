/** One native host byte-link owner across all Viatom payload families. Release only after native close acknowledgement and pending work drain. */
export const viatomLinkOwners = new WeakSet<object>();

/** One cipher provider owner across independently bundled native/automatic entries;failed cleanup stays quarantined. */
export const viatomCipherOwners = new WeakSet<object>();
