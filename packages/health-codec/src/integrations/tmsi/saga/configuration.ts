import type { TMSiDevSetConfig, TMSiDevSetChCfg } from "./abi-types.js";
import type { TmsiSagaDescriptor } from "./types.js";
import {
  validateTmsiSagaDescriptor,
  snapshotTmsiSagaStructure,
} from "./snapshot.js";
import { sdkObject } from "../sdk/snapshot.js";
import { TmsiSdkError } from "../sdk/types.js";
export interface TmsiSagaConfigurationWrite {
  /** Complete native write,including explicit persistent/reset/PIN/interface choices. */ readonly configuration: TMSiDevSetConfig;
  /** Complete native positions0..NrOfChannels-1;original fixed10-byte names. */ readonly channels: readonly TMSiDevSetChCfg[];
}
type Unread = "PinKey" | "StoreAsDefault" | "PerformFactoryReset" | "WebIfCtrl";
/** These four native write fields cannot be recovered from GetConfig;all must be explicit. Other fields may override observed values. */
export type TmsiSagaConfigurationChoices = Pick<TMSiDevSetConfig, Unread> &
  Partial<Omit<TMSiDevSetConfig, Unread | "DRSerialNumber" | "NrOfChannels">>;
/** Build a complete native request from an observed descriptor,without persistence,reset,PIN or web-control defaults. Pure helper;does not open/write a device or establish that a stale descriptor is current. */
export function createTmsiSagaConfiguration(
  descriptor: TmsiSagaDescriptor,
  choices: TmsiSagaConfigurationChoices,
): TmsiSagaConfigurationWrite {
  const d = validateTmsiSagaDescriptor(descriptor),
    v = sdkObject(choices, [
      "PinKey",
      "StoreAsDefault",
      "PerformFactoryReset",
      "WebIfCtrl",
      "SetBaseSampleRateHz",
      "SetConfiguredInterface",
      "SetTriggers",
      "SetRefMethod",
      "SetAutoRefMethod",
      "SetDRSyncOutDiv",
      "DRSyncOutDutyCycl",
      "SetRepairLogging",
    ]);
  for (const k of [
    "PinKey",
    "StoreAsDefault",
    "PerformFactoryReset",
    "WebIfCtrl",
  ])
    if (!Object.hasOwn(v, k)) throw new TmsiSdkError("input");
  const c = d.configuration;
  const configuration = snapshotTmsiSagaStructure(
    {
      DRSerialNumber: c.DRSerialNumber,
      NrOfChannels: c.NrOfChannels,
      SetBaseSampleRateHz: c.BaseSampleRateHz,
      SetConfiguredInterface: c.ConfiguredInterface,
      SetTriggers: c.TriggersEnabled,
      SetRefMethod: c.RefMethod,
      SetAutoRefMethod: c.AutoRefMethod,
      SetDRSyncOutDiv: c.DRSyncOutDiv,
      DRSyncOutDutyCycl: c.DRSyncOutDutyCycl,
      SetRepairLogging: c.RepairLogging,
      ...v,
    },
    "TMSiDevSetConfig",
  );
  const channels = d.channels.map((c, ChanNr) =>
    snapshotTmsiSagaStructure(
      { ChanNr, ChanDivider: c.ChanDivider, AltChanName: c.AltChanName },
      "TMSiDevSetChCfg",
    ),
  );
  return { configuration, channels };
}
