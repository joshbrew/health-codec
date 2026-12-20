import { clariusCastDevice } from "health-codec/local/clarius";
export function createDevices() {
  return {
    probe: {
      setup: {},
      device: clariusCastDevice({
        connect: async (_input, callbacks) => {
          callbacks.newImuDataFn({
            tm: 9007199254740993n,
            gx: NaN,
            gy: 2,
            gz: 3,
            ax: 4,
            ay: 5,
            az: 6,
            mx: 7,
            my: 8,
            mz: 9,
            qw: 2,
            qx: 3,
            qy: 4,
            qz: 5,
          });
          return { headerVersion: "13.1.0", closed: false, close() {} };
        },
      }),
    },
  };
}
