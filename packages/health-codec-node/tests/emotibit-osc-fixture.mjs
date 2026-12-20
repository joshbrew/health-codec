/** Independent test emitter:OSC-string/int32/IEEE float encoding;never imports the production decoder. */
export function oscString(s) {
  const b = Buffer.alloc(Math.ceil((s.length + 1) / 4) * 4);
  b.write(s, "ascii");
  return b;
}
export function oscMessage(address, values) {
  const payload = Buffer.alloc(values.length * 4);
  values.forEach((v, i) => payload.writeFloatBE(v, i * 4));
  return Buffer.concat([
    oscString(address),
    oscString("," + "f".repeat(values.length)),
    payload,
  ]);
}
export function oscBundle(packets, time = 1n) {
  const h = Buffer.alloc(16);
  h.write("#bundle\0", "ascii");
  h.writeBigUInt64BE(time, 8);
  return Buffer.concat([
    h,
    ...packets.flatMap((p) => {
      const n = Buffer.alloc(4);
      n.writeInt32BE(p.length);
      return [n, p];
    }),
  ]);
}
export function infoFixture() {
  const stream = (name, type, typeTags, units, extra = {}) => ({
    info: {
      name,
      type,
      typeTags,
      channel_count: typeTags.length,
      channel_format: "float",
      units,
      ...extra,
    },
  });
  return [
    {
      info: {
        name: "EmotiBitData",
        type: "Multimodal",
        source_id: "fixture-source",
        hardware_version: "V03A",
        sku: "MD",
        device_id: "fixture-device",
        feather_version: "M0",
        feather_wifi_mac_addr: "00:11:22:33:44:55",
        firmware_version: "1.14.3",
        firmware_variant: "synthetic-reference",
        created_at: "2026-10-25_10-11-12-000000",
      },
    },
    stream("Accelerometer", "Accelerometer", ["AX", "AY", "AZ"], "g", {
      nominal_srate: 25,
      setup: { range: 4, acc_bwp: 2, acc_us: 0 },
    }),
    stream("Gyroscope", "Gyroscope", ["GX", "GY", "GZ"], "degrees/second", {
      nominal_srate: 25,
      setup: { range: 500, gyr_bwp: 2, gyr_us: 0 },
    }),
    stream("Magnetometer", "Magnetometer", ["MX", "MY", "MZ"], "microteslas", {
      nominal_srate: 25,
      setup: {},
    }),
    stream(
      "ElectrodermalActivity",
      "ElectrodermalActivity",
      ["EA"],
      "microsiemens",
      {
        nominal_srate: 15,
        setup: {
          eda_series_resistance: 1000,
          adc_bits: 16,
          enable_digital_filter: true,
          samples_averaged: 5,
          oversampling_rate: 75,
          voltage_reference_1: 1.2,
          voltage_reference_2: 2.4,
          EDA_feedback_amp_resistance: 10000,
          EDR_amplification: 10,
          EDA_crossover_filter_frequency: 0.01,
          VCC: 3.3,
          ISR_ADC_offset_correction: 0,
        },
      },
    ),
    stream(
      "SkinConductanceResponseAmplitude",
      "ElectrodermalActivity",
      ["SA"],
      "microsiemens",
    ),
    stream(
      "SkinConductanceResponseFrequency",
      "ElectrodermalActivity",
      ["SF"],
      "count/min",
      { nominal_srate: 0.2 },
    ),
    stream(
      "SkinConductanceResponseRiseTime",
      "ElectrodermalActivity",
      ["SR"],
      "secs",
    ),
    stream("Humidity0", "Humidity", ["H0"], "Percent", {
      nominal_srate: 7.5,
      setup: {
        resolution: "RESOLUTION_H11_T11",
        samples_averaged: 1,
        oversampling_rate: 7.5,
      },
    }),
    stream("Temperature0", "Temperature", ["T0"], "degrees celcius", {
      nominal_srate: 7.5,
      sensor_part_number: "Si7013",
      sensor_serial_number_a: 4294967295,
      sensor_serial_number_b: 1,
    }),
    stream("Temperature1", "Temperature", ["T1"], "degrees celcius", {
      nominal_srate: 7.5,
      sensor_part_number: "MAX30101",
    }),
    stream("Thermopile", "Temperature", ["TH"], "degrees celcius", {
      nominal_srate: 7.5,
      oversampling_rate: 8,
      setup: { samples_averaged: 1 },
    }),
    stream("PPG", "PPG", ["PI", "PR", "PG"], "raw units", {
      nominal_srate: 25,
      setup: {
        LED_power_level: 10,
        samples_averaged: 4,
        LED_mode: 3,
        oversampling_rate: 100,
        pulse_width: 411,
        ADC_range: 16384,
      },
    }),
    stream("HeartRate", "PPG", ["HR"], "bpm", { channel_format: "int" }),
    stream("InterBeatInterval", "PPG", ["BI"], "mS"),
  ];
}
