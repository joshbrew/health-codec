import { type AstmApplicationLimits, type AstmMessage } from "../astm/types.js";
import type { SysmexCnMessage, SysmexCnModel } from "./models.js";
export type SysmexCnParseOptions<M extends SysmexCnModel = SysmexCnModel> = AstmApplicationLimits & {
    /** Required host-selected model;its header label must match. Does not detect9.03 firmware/region. */ readonly model: M;
};
/** Internal projection of one checked report. No transport or CS-model runtime. */
export declare function projectSysmexCnMessage<M extends SysmexCnModel>(original: AstmMessage, model: M): SysmexCnMessage<M>;
/** Decode exactly one analyzer-to-host CN9.03 E1394-97 application report,with CR
 * after every record. The host must select model and configure ISO-8859-1 source text.
 * Header labels guard direction/model only;not firmware/region detection. Raw masks,
 * padding,unknown records,units and unzoned source times remain unedited. No ports,
 * ACKs,host orders,file/curve acquisition,clinical interpretation or implicit imports. */
export declare function parseSysmexCnMessage<M extends SysmexCnModel>(input: Uint8Array, options: SysmexCnParseOptions<M>): SysmexCnMessage<M>;
