import { clariusSidecarDevice } from "health-codec/files/clarius";
export function createDevices() {
  return {
    imu: {
      setup: {},
      device: clariusSidecarDevice("imu", {
        magnetometerUnit: "unresolved",
        open: () => ({
          input:
            "timestamp: 9007199254740993\naccelerometer x: 1\ngyroscope x: .nan\nmagnetometer x: 4\norientation: {q0: 2, q1: 0, q2: 0, q3: 0}\nstationary: false\n",
        }),
      }),
    },
  };
}
