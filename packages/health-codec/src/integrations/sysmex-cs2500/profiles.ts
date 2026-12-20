import { AstmError } from "../astm/types.js";
/** Explicit host-selected source contract. The identical header cannot detect region or revision. */
export type SysmexCs2500Profile =
  "sysmex-cs2500-us-3.01-e1394-97" | "sysmex-cs2500-ous-3.02-e1394-97";
export const defaultCs2500Profile = "sysmex-cs2500-us-3.01-e1394-97" as const;
export type SysmexCs2500DefaultProfile = typeof defaultCs2500Profile;
/** Non-default contracts must be selected explicitly;no profile alias or automatic fallback. */
export type SysmexCs2500ProfileChoice<Q extends SysmexCs2500Profile> =
  Q extends SysmexCs2500DefaultProfile
    ? { readonly profile?: Q }
    : { readonly profile: Q };
export function cs2500Profile(value: unknown): SysmexCs2500Profile {
  if (value === undefined) return defaultCs2500Profile;
  if (
    value !== defaultCs2500Profile &&
    value !== "sysmex-cs2500-ous-3.02-e1394-97"
  )
    throw new AstmError("input");
  return value;
}
