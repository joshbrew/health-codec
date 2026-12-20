/** Original synthetic data; no vendor recording, participant data or SDK assets. */
export const infoText =
  "Step Details\r\nDevice class: ENOBIO\r\nDevice ID: fixture\r\nSoftware's version: NIC fixture\r\nFirmware's version: fixture\r\nCommunication type: Bluetooth\r\nStartDate (firstEEGtimestamp): 1724760000000\r\nNumber of EEG channels: 2\r\nNumber of records of EEG: 3\r\nEEG sampling rate: 500 Samples/second\r\nEffective EEG sampling rate: 499.95 Samples/second\r\nEEG units: nV\r\nEEG montage:\r\n\tChannel 1: C3\r\n\tChannel 2: C4\r\nAccelerometer data: ON\r\nNumber of channels of Accelerometer: 3\r\nAccelerometer sampling rate: 100 Samples/second\r\nAccelerometer units: mm/s^2\r\nLine filter status: OFF\r\nCustom note: keep:colon\r\nTrigger information:\r\n\tCode\tDescription\r\n\t255\tdata loss\r\n";
export const easyText =
  "001.25\t-1\t1\t2\t3\t9.5\t0\t1724760000000\r\n-2500\t2e2\t1\t2\t3\t10\t255\t1724760000002\r\n7\t8\t4\t5\t6\t11\t255\t1724759999999";
export const layout = {
  eeg: [{ label: "C3" }, { label: "C4" }],
  accelerometer: { unit: "mm/s^2" },
  additional: { label: "AddSensor" },
};
