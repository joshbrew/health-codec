export function metadata(dtype = "<i2", shape = [1, 2, 3], iq = false) {
  const tag = (name, v) => ({ $type: "arrus." + name, ...v });
  const model = tag("devices.probe.ProbeModel", {
    model_id: tag("devices.probe.ProbeModelId", {
      manufacturer: "synthetic",
      name: "two-channel",
    }),
    n_elements: 2,
    pitch: 0.001,
    curvature_radius: { $float: "nan" },
    tx_frequency_range: [1e6, 5e6],
    lens: null,
    matching_layer: null,
    voltage_range: null,
    element_pos_x: [-0.0005, 0.0005],
    element_pos_z: [0, 0],
    element_angle: [0, 0],
  });
  const tx = tag("ops.us4r.Tx", {
      aperture: [true, true],
      excitation: tag("ops.us4r.Pulse", {
        center_frequency: 3e6,
        n_periods: 2,
        inverse: false,
        amplitude_level: 2,
      }),
      delays: null,
      focus: { $float: "inf" },
      angle: 0,
      speed_of_sound: 1540,
      placement: "Probe:0",
    }),
    rx = tag("ops.us4r.Rx", {
      aperture: [true, true],
      sample_range: [0, 3],
      downsampling_factor: 1,
      padding: [0, 0],
      init_delay: "tx_start",
      placement: "Probe:0",
      depth_range: null,
      time_range: null,
    });
  return {
    context: tag("metadata.FrameAcquisitionContext", {
      device: tag("devices.us4r.Us4RDTO", {
        probe: tag("devices.probe.ProbeDTO", { model, device_id: "Probe:0" }),
        sampling_frequency: 65e6,
        data_sampling_frequency: 65e6,
        device_id: "Us4R:0",
      }),
      sequence: null,
      raw_sequence: tag("ops.us4r.TxRxSequence", {
        ops: [tag("ops.us4r.TxRx", { tx, rx, pri: 0.001 })],
        tgc_curve: [],
        sri: null,
        n_repeats: 1,
        name: null,
      }),
      medium: tag("medium.MediumDTO", {
        name: "synthetic",
        speed_of_sound: 1540,
      }),
      custom_data: { counter: { $integer: "9007199254740993" } },
      constants: [],
    }),
    data_description: tag("metadata.EchoDataDescription", {
      sampling_frequency: 65e6,
      custom: {},
      spacing: null,
    }),
    input_shape: shape,
    is_iq_data: iq,
    dtype,
    version: null,
    name: "fixture",
  };
}
export function header(overrides = {}) {
  return {
    protocol: "health-codec-ultrasound/1",
    source: "arrus",
    sourceVersion: "synthetic-0.14",
    sequenceIndex: "0",
    droppedBefore: "0",
    kind: "rf",
    dtype: "i16",
    shape: [1, 2, 3],
    axes: ["batch", "channel", "sample"],
    layout: "logical",
    sampleRateHz: 65e6,
    native: metadata(),
    ...overrides,
  };
}
export const json = (v) => new TextEncoder().encode(JSON.stringify(v));
export const samples = () =>
  new Uint8Array(new Int16Array([-32768, -1, 0, 1, 7, 32767]).buffer);
export function source(bytes, fragment = 7) {
  let pos = 0,
    closed = false;
  return {
    get position() {
      return pos;
    },
    get closed() {
      return closed;
    },
    async read(max, signal) {
      if (signal.aborted) throw Error("abort");
      if (pos === bytes.length) return null;
      const out = bytes.slice(pos, pos + Math.min(max, fragment));
      pos += out.length;
      return out;
    },
    async close() {
      closed = true;
    },
  };
}
