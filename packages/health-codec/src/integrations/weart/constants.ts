/** Published SDK material IDs; these are material selectors, not measured texture classifications. */
export const weartTextures = Object.freeze({
  ClickNormal: 0,
  ClickSoft: 1,
  DoubleClick: 2,
  AluminiumFineMeshSlow: 3,
  AluminiumFineMeshFast: 4,
  PlasticMeshSlow: 5,
  ProfiledAluminiumMeshMedium: 6,
  ProfiledAluminiumMeshFast: 7,
  RhombAluminiumMeshMedium: 8,
  TextileMeshMedium: 9,
  CrushedRock: 10,
  VenetianGranite: 11,
  SilverOak: 12,
  LaminatedWood: 13,
  ProfiledRubberSlow: 14,
  VelcroHooks: 15,
  VelcroLoops: 16,
  PlasticFoil2: 17,
  Leather: 18,
  Cotton1: 19,
  Aluminium: 20,
  DoubleSidedTape: 21,
} as const);
export const weartHands = Object.freeze(["LEFT", "RIGHT"] as const);
export const weartPoints = Object.freeze([
  "THUMB",
  "INDEX",
  "MIDDLE",
  "ANNULAR",
  "PINKY",
  "PALM",
] as const);
export const weartJsonQueries = Object.freeze([
  "RAW_DATA_ON",
  "RAW_DATA_OFF",
  "MW_GET_STATUS",
  "WA_GET_STATUS",
  "DEVICES_GET_STATUS",
] as const);
export const weartJsonMessages = Object.freeze([
  "RAW_DATA",
  "RAW_DATA_TD_PRO",
  "RAW_SENSOR_ON_MASK",
  "TRACKING_BENDING_G2",
  "MW_STATUS",
  "WA_STATUS",
  "DEVICES_STATUS",
  "WEART_TD_PRO_STATUS",
] as const);
export const weartCsvControls = Object.freeze([
  "StopFromClient",
  "StartCalibration",
  "StopCalibration",
  "exit",
  "disconnect",
] as const);
