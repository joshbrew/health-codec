import type { TMSiDevSetConfig, TMSiDevSetChCfg } from "./abi-types.js";
import type { TmsiSagaDescriptor } from "./types.js";
export interface TmsiSagaConfigurationWrite {
    /** Complete native write,including explicit persistent/reset/PIN/interface choices. */ readonly configuration: TMSiDevSetConfig;
    /** Complete native positions0..NrOfChannels-1;original fixed10-byte names. */ readonly channels: readonly TMSiDevSetChCfg[];
}
type Unread = "PinKey" | "StoreAsDefault" | "PerformFactoryReset" | "WebIfCtrl";
/** These four native write fields cannot be recovered from GetConfig;all must be explicit. Other fields may override observed values. */
export type TmsiSagaConfigurationChoices = Pick<TMSiDevSetConfig, Unread> & Partial<Omit<TMSiDevSetConfig, Unread | "DRSerialNumber" | "NrOfChannels">>;
/** Build a complete native request from an observed descriptor,without persistence,reset,PIN or web-control defaults. Pure helper;does not open/write a device or establish that a stale descriptor is current. */
export declare function createTmsiSagaConfiguration(descriptor: TmsiSagaDescriptor, choices: TmsiSagaConfigurationChoices): TmsiSagaConfigurationWrite;
export {};
