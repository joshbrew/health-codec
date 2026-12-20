// Shared by the watch selector and the portable archive validator.
export const defaultMetrics = ['heartRate', 'steps', 'sleep'];
export const passiveFields = {
  calories: ['current', 'target'],
  distance: ['current'],
  standing: ['current', 'target'],
  fatBurning: ['current', 'target'],
  pai: ['total', 'today'],
  bloodOxygen: ['value', 'time', 'retCode'],
  stress: ['value', 'time'],
  skinTemperature: ['current', 'time'],
  wearStatus: ['status'],
  battery: ['current'],
};
export const foregroundFields = {
  accelerometer: { permission: 'device:os.accelerometer', unit: 'cm/s²', limit: 2048, width: 4 },
  gyroscope: { permission: 'device:os.gyroscope', unit: 'deg/s', limit: 2048, width: 4 },
  location: { permission: 'device:os.geolocation', unit: 'WGS84 degrees', limit: 256, width: 3 },
  barometer: { permission: 'device:os.barometer', unit: 'hPa, m', limit: 256, width: 3 },
  compass: { permission: 'device:os.compass', unit: 'degrees', limit: 256, width: 2 },
};
export const foregroundMetrics = Object.keys(foregroundFields);
export const isPassiveMetric = metric => !foregroundMetrics.includes(metric);
export const metricChoices = [
  ['heartRate', 'Heart rate'], ['steps', 'Steps'], ['sleep', 'Sleep'],
  ['calories', 'Calories'], ['distance', 'Distance'], ['standing', 'Standing'],
  ['fatBurning', 'Fat-burning time'], ['pai', 'PAI'], ['bloodOxygen', 'Blood oxygen'],
  ['stress', 'Stress'], ['skinTemperature', 'Skin temperature'], ['wearStatus', 'Wear status'],
  ['battery', 'Battery'], ['accelerometer', 'Accel · live'],
  ['gyroscope', 'Gyroscope · live'], ['location', 'GPS · live'],
  ['barometer', 'Barometer · live'], ['compass', 'Compass · live'],
];
export const liveSampleLimit = 512;
export const updateMetrics = ['steps', 'calories', 'distance', 'standing', 'fatBurning', 'bloodOxygen', 'stress', 'wearStatus', 'battery'];
export const updateSampleLimit = 256;
export const phoneSnapshotLimit = 32768;
export const deliverySeconds = [15, 30, 60, 120, 300, 600, 1800, 3600];
export const backgroundMinutes = [1, 2, 5, 10, 15, 30, 60];
