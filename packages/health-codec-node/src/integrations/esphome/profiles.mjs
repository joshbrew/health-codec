/** Current native discovery/state message relationships;wire fields remain authoritative in the shared pinned codec. No web-name conversion or SDK dependency. */
export const esphomeEntityProfiles = {
  binary_sensor: {
    info: "ListEntitiesBinarySensorResponse",
    state: "BinarySensorStateResponse",
    kind: "state",
  },
  cover: {
    info: "ListEntitiesCoverResponse",
    state: "CoverStateResponse",
    kind: "state",
  },
  fan: {
    info: "ListEntitiesFanResponse",
    state: "FanStateResponse",
    kind: "state",
  },
  light: {
    info: "ListEntitiesLightResponse",
    state: "LightStateResponse",
    kind: "state",
  },
  sensor: {
    info: "ListEntitiesSensorResponse",
    state: "SensorStateResponse",
    kind: "state",
  },
  switch: {
    info: "ListEntitiesSwitchResponse",
    state: "SwitchStateResponse",
    kind: "state",
  },
  text_sensor: {
    info: "ListEntitiesTextSensorResponse",
    state: "TextSensorStateResponse",
    kind: "state",
  },
  service: {
    info: "ListEntitiesServicesResponse",
    state: null,
    kind: "metadata",
  },
  camera: {
    info: "ListEntitiesCameraResponse",
    state: "CameraImageResponse",
    kind: "camera-chunk",
  },
  climate: {
    info: "ListEntitiesClimateResponse",
    state: "ClimateStateResponse",
    kind: "state",
  },
  water_heater: {
    info: "ListEntitiesWaterHeaterResponse",
    state: "WaterHeaterStateResponse",
    kind: "state",
  },
  number: {
    info: "ListEntitiesNumberResponse",
    state: "NumberStateResponse",
    kind: "state",
  },
  select: {
    info: "ListEntitiesSelectResponse",
    state: "SelectStateResponse",
    kind: "state",
  },
  siren: {
    info: "ListEntitiesSirenResponse",
    state: "SirenStateResponse",
    kind: "state",
  },
  lock: {
    info: "ListEntitiesLockResponse",
    state: "LockStateResponse",
    kind: "state",
  },
  button: { info: "ListEntitiesButtonResponse", state: null, kind: "metadata" },
  media_player: {
    info: "ListEntitiesMediaPlayerResponse",
    state: "MediaPlayerStateResponse",
    kind: "state",
  },
  alarm_control_panel: {
    info: "ListEntitiesAlarmControlPanelResponse",
    state: "AlarmControlPanelStateResponse",
    kind: "state",
  },
  text: {
    info: "ListEntitiesTextResponse",
    state: "TextStateResponse",
    kind: "state",
  },
  date: {
    info: "ListEntitiesDateResponse",
    state: "DateStateResponse",
    kind: "state",
  },
  time: {
    info: "ListEntitiesTimeResponse",
    state: "TimeStateResponse",
    kind: "state",
  },
  event: {
    info: "ListEntitiesEventResponse",
    state: "EventResponse",
    kind: "event",
  },
  valve: {
    info: "ListEntitiesValveResponse",
    state: "ValveStateResponse",
    kind: "state",
  },
  datetime: {
    info: "ListEntitiesDateTimeResponse",
    state: "DateTimeStateResponse",
    kind: "state",
  },
  update: {
    info: "ListEntitiesUpdateResponse",
    state: "UpdateStateResponse",
    kind: "state",
  },
  infrared: {
    info: "ListEntitiesInfraredResponse",
    state: "InfraredRFReceiveEvent",
    kind: "signal-event",
  },
  radio_frequency: {
    info: "ListEntitiesRadioFrequencyResponse",
    state: "InfraredRFReceiveEvent",
    kind: "signal-event",
  },
};
for (const p of Object.values(esphomeEntityProfiles)) Object.freeze(p);
Object.freeze(esphomeEntityProfiles);
