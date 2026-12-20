export { openPhilipsPrs1 } from "../integrations/philips-pap/reader.js";
export {
  philipsEventProfiles,
  connectPhilipsEvents,
  philipsEvents,
  philipsEventsDevice,
} from "../integrations/philips-pap/events.js";
export type {
  PhilipsEventProfile,
  PhilipsF0EventProfile,
  PhilipsAsvEventProfile,
  PhilipsF0EventValue,
  PhilipsEventPins,
  PhilipsEventDeviceOptions,
  PhilipsEventValue,
  PhilipsEventRecord,
  PhilipsTimestampedEventRecord,
  PhilipsTimestampedEventProfile,
  PhilipsEventBatch,
  PhilipsEventReading,
  PhilipsEventConnection,
} from "../integrations/philips-pap/event-types.js";
export {
  philipsReportProfiles,
  connectPhilipsReports,
  philipsReportsDevice,
} from "../integrations/philips-pap/reports.js";
export { philipsReportSettingCodes } from "../integrations/philips-pap/report-settings.js";
export type {
  PhilipsReportKind,
  PhilipsReportProfile,
  PhilipsReportProfileFor,
  PhilipsReportPins,
  PhilipsReportLimits,
  PhilipsReportDeviceOptions,
  PhilipsTherapyMode,
  PhilipsReportPressure,
  PhilipsHumidifierV3,
  PhilipsSettingValue,
  PhilipsSettingEntry,
  PhilipsReportSettings,
  PhilipsTaggedReportSettings,
  PhilipsReportHumidifier,
  PhilipsReportRecord,
  PhilipsReportBatch,
  PhilipsReportReading,
  PhilipsReportConnection,
} from "../integrations/philips-pap/report-types.js";
export type {
  PhilipsFixedReportSettings,
  PhilipsFixedFlex,
  PhilipsFixedPressure,
  PhilipsHumidifier50,
  PhilipsHumidifier60,
} from "../integrations/philips-pap/fixed-report-types.js";
export {
  philipsSignalProfiles,
  connectPhilipsSignals,
  philipsSignalsDevice,
} from "../integrations/philips-pap/signals.js";
export type {
  PhilipsSignalKind,
  PhilipsSignalProfile,
  PhilipsSignalPins,
  PhilipsSignalLimits,
  PhilipsSignalDeviceOptions,
  PhilipsSignalCoverage,
  PhilipsSignalSeries,
  PhilipsFlowSeries,
  PhilipsPressureSeries,
  PhilipsPulseSeries,
  PhilipsOxygenSeries,
  PhilipsSignalBatch,
  PhilipsSignalReading,
  PhilipsSignalConnection,
} from "../integrations/philips-pap/signal-types.js";
export {
  readPhilipsProperties,
  loadPhilipsProperties,
  philipsPropertiesDevice,
} from "../integrations/philips-pap/properties.js";
export type {
  PhilipsPropertiesOptions,
  PhilipsPropertiesLine,
  PhilipsPropertiesEntry,
  PhilipsReportedProperty,
  PhilipsReportedByte,
  PhilipsProperties,
  PhilipsPropertiesReadOptions,
  PhilipsPropertiesDeviceOptions,
  PhilipsPropertiesReading,
  PhilipsPropertiesConnection,
} from "../integrations/philips-pap/properties.js";
export { createPhilipsCard } from "../integrations/philips-pap/card.js";
export type {
  PhilipsCardFile,
  PhilipsCardOptions,
  PhilipsCardKind,
  PhilipsCardItem,
  PhilipsCardMachine,
  PhilipsCardInspectOptions,
  PhilipsCardInspection,
} from "../integrations/philips-pap/card.js";
export {
  connectPhilipsPrs1,
  philipsPrs1Device,
} from "../integrations/philips-pap/device.js";
export type {
  PhilipsPrs1Selector,
  PhilipsPrs1Options,
  PhilipsPrs1HeaderPair,
  PhilipsPrs1IntervalSignal,
  PhilipsPrs1Interval,
  PhilipsPrs1HeaderBase,
  PhilipsPrs1Header,
  PhilipsPrs1HeaderFor,
  PhilipsPrs1Chunk,
  PhilipsPrs1ChecksumAlgorithm,
  PhilipsPrs1Metadata,
  PhilipsPrs1File,
  PhilipsPrs1Input,
  PhilipsPrs1DeviceOptions,
  PhilipsPrs1Reading,
  PhilipsPrs1Connection,
} from "../integrations/philips-pap/types.js";

export { philipsAsvSettingCodes } from "../integrations/philips-pap/asv-settings.js";
export type {
  PhilipsAsvReportProfile,
  PhilipsAsvPressure,
  PhilipsAsvPressureSettings,
  PhilipsAsvBackup,
  PhilipsAsvAlarmValue,
  PhilipsAsvFixedSettings,
  PhilipsAsvSettingValue,
  PhilipsAsvSettingEntry,
  PhilipsAsvTaggedSettings,
  PhilipsAsvTaggedAlarms,
  PhilipsAsvReportSettings,
  PhilipsAsvReportRecord,
} from "../integrations/philips-pap/asv-report-types.js";

export type {
  PhilipsAsvStatistic,
  PhilipsAsvStatistics,
  PhilipsAsvEventValue,
} from "../integrations/philips-pap/asv-event-types.js";

export { philipsVentilatorSettingCodes } from "../integrations/philips-pap/ventilator-settings.js";
export type {
  PhilipsVentilatorReportProfile,
  PhilipsVentilatorPressure,
  PhilipsVentilatorBaseMode,
  PhilipsVentilatorModeEvidence,
  PhilipsVentilatorHumidifier3,
  PhilipsVentilatorFixedAlarms,
  PhilipsVentilatorFixedSettings,
  PhilipsVentilatorSettingValue,
  PhilipsVentilatorSettingEntry,
  PhilipsVentilatorTaggedSettings,
  PhilipsVentilatorTaggedAlarms,
  PhilipsVentilatorReportSettings,
  PhilipsVentilatorReportedTimeline,
  PhilipsVentilatorReportRecord,
} from "../integrations/philips-pap/ventilator-report-types.js";

export type {
  PhilipsVentilatorIntervalProfile,
  PhilipsVentilatorEventProfile,
  PhilipsVentilatorIntervalStatistics,
  PhilipsVentilatorIntervalRecord,
  PhilipsVentilatorIntervalTimeline,
  PhilipsVentilatorTimedStatistics,
  PhilipsVentilatorTimedEventValue,
} from "../integrations/philips-pap/ventilator-event-types.js";

export { philipsSessionsDevice } from "../integrations/philips-pap/sessions.js";
export type {
  PhilipsSessionOptions,
  PhilipsSessionAnchorIssue,
  PhilipsSessionMaskWindow,
  PhilipsSessionAnchor,
  PhilipsSessionFile,
  PhilipsSessionAssociation,
  PhilipsSessionReport,
  PhilipsSessionsConnection,
  PhilipsSessionsDeviceOptions,
} from "../integrations/philips-pap/session-types.js";
