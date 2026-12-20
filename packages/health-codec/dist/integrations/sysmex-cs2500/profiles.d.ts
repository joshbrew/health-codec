/** Explicit host-selected source contract. The identical header cannot detect region or revision. */
export type SysmexCs2500Profile = "sysmex-cs2500-us-3.01-e1394-97" | "sysmex-cs2500-ous-3.02-e1394-97";
export declare const defaultCs2500Profile: "sysmex-cs2500-us-3.01-e1394-97";
export type SysmexCs2500DefaultProfile = typeof defaultCs2500Profile;
/** Non-default contracts must be selected explicitly;no profile alias or automatic fallback. */
export type SysmexCs2500ProfileChoice<Q extends SysmexCs2500Profile> = Q extends SysmexCs2500DefaultProfile ? {
    readonly profile?: Q;
} : {
    readonly profile: Q;
};
export declare function cs2500Profile(value: unknown): SysmexCs2500Profile;
