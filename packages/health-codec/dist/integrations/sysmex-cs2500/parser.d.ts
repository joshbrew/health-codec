import { type AstmApplicationLimits, type AstmMessage } from "../astm/types.js";
import { type SysmexCs2500Profile, type SysmexCs2500DefaultProfile, type SysmexCs2500ProfileChoice } from "./profiles.js";
export type SysmexCs2500ParseOptions<Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile> = AstmApplicationLimits & SysmexCs2500ProfileChoice<Q>;
import type { SysmexCs2500Message } from "./models.js";
/** Internal projection of a checked, complete H...L application message. The caller selects
 * analyzer-to-host direction and configures ISO-8859-1 text and trailing record CRs. */
export declare function projectSysmexCs2500Message<Q extends SysmexCs2500Profile>(original: AstmMessage, profile: Q): SysmexCs2500Message<Q>;
/** Parse complete analyzer-to-host CS-2500 US3.01 E1394-97 H...L bytes, with a CR
 * after every record. US3.01 is the default;OUS3.02 requires its profile literal.
 * Not a raw frame/control log,CN/legacy95 profile or live port. No region autodetection.
 * Preserves original fields/bytes, unknown records, padding, masks, native civil times
 * and configured units. No ACKs, orders, downloads, number/date/unit conversion or
 * patient/account attribution. Use shared ASTM framing before this application parser. */
export declare function parseSysmexCs2500Message(input: Uint8Array, options?: SysmexCs2500ParseOptions<SysmexCs2500DefaultProfile>): SysmexCs2500Message;
export declare function parseSysmexCs2500Message<Q extends SysmexCs2500Profile>(input: Uint8Array, options: AstmApplicationLimits & {
    readonly profile: Q;
}): SysmexCs2500Message<Q>;
