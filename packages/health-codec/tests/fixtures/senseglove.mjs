// Original simulated RPC/native DTOs; no SDK, hardware access, personal data or cloud credentials.
export function profile(model = "nova2", deviceId = "fixture-right") {
  return {
    model,
    deviceId,
    isRight: true,
    deviceType: { dk1: 0, nova: 2, nova2: 3 }[model],
    hardwareVersion: "fixture",
    firmwareVersion: 1,
    subFirmwareVersion: 2,
    firmwareString: "v1.2",
    address: "fixture-address",
    ipcAddress: null,
    deviceIndex: 4,
    connectionType: 1,
    wireless: true,
    hasBattery: true,
    sdkVersion: "fixture-sdk",
    backendVersion: "fixture-backend",
    sgConnectVersion: "fixture-connect",
    backendType: 1,
    waveformSupport: Array.from({ length: 8 }, (_, i) => ({
      location: i + 1,
      supported: model !== "dk1",
    })),
    gloveInfoSerialized: "native fixture info",
    handGeometrySerialized: "native fixture hand model",
  };
}
export function stop(ok = true) {
  return {
    stopCalled: true,
    sendResult: ok,
    connectedBefore: true,
    connectedAfter: true,
    outcome: ok ? "sdk-stop-dispatched" : "unconfirmed",
  };
}
export function frame(model = "nova2", deviceId = "fixture-right") {
  const vec = { x: 0.1, y: -0.2, z: 0.3 },
    q = { x: 0, y: 0, z: 0, w: 1 },
    base = {
      model,
      parsedValues: 5,
      imuParsed: false,
      imuRotation: { ...q, x: NaN },
      text: "unaltered SDK diagnostic",
    };
  const sensors =
    model === "dk1"
      ? {
          ...base,
          sensorAngles: [[0.1, 0.2]],
          angleSequence: [0.1, 0.2],
          serialized: "raw SDK serialization",
        }
      : model === "nova"
        ? {
            ...base,
            sensorState: 2,
            sensorValues: [vec],
            batteryLevel: -1,
            charging: false,
            serialized: "raw SDK serialization",
          }
        : {
            ...base,
            sensorState: 5,
            sensorValues: [[vec]],
            batteryLevel: -1,
            charging: false,
          };
  return {
    model,
    deviceId,
    connected: true,
    hostTimeMs: 12.5,
    packetsReceivedPerSecond: 100,
    packetsSentPerSecond: 0,
    pose: {
      ok: true,
      value: {
        isRight: true,
        jointPositions: [[vec]],
        jointRotations: [[q]],
        handAngles: [[vec]],
        normalizedFlexion: [-1, 0.5],
        serialized: "unaltered SDK pose",
      },
    },
    imu: { ok: false, value: null },
    sensors: { ok: true, value: sensors },
    rawSensor: { ok: true, value: new Uint8Array([0, 128, 255]) },
    battery: { ok: false, value: null },
    charging: false,
    calibrationState: 3,
    calibrationInstruction: "move fingers",
    lastStop: null,
    glovePose: { ok: false, value: null },
    normalizedInput: { ok: false, value: null },
    lastStopReason: null,
    extension: { future: [1, 2] },
  };
}
export function receipt(output) {
  return {
    accepted: true,
    replaced: stop(),
    forceQueued: output.forceLevels ? true : null,
    vibrationQueued: output.vibrationLevels ? true : null,
    squeezeQueued: output.squeezeLevel === undefined ? null : true,
    sendResult:
      output.forceLevels ||
      output.vibrationLevels ||
      output.squeezeLevel !== undefined
        ? true
        : null,
    waveforms: (output.waveforms ?? []).map((w) => ({
      location: w.location,
      sent: true,
      effective: {
        ...w.waveform,
        infinite: false,
        effectTime: w.waveform.attack + w.waveform.sustain + w.waveform.decay,
        totalEffectTime:
          (w.waveform.attack + w.waveform.sustain + w.waveform.decay) *
          w.waveform.repeatAmount,
        frequencyJumps: false,
      },
    })),
    rollback: null,
    physicalOutput: "unknown",
  };
}
export const waveform = {
  amplitude: 0.5,
  waveType: 1,
  attack: 0,
  sustain: 0.1,
  decay: 0,
  frequencyStart: 170,
  frequencyEnd: 170,
  frequencySwitchTime: 0,
  frequencySwitchFactor: 1,
  repeatAmount: 1,
};
export function fixture() {
  const state = {
    calls: [],
    serial: 0,
    opened: new Map(),
    closeWorks: true,
    profiles: ["dk1", "nova", "nova2"].map((m) => profile(m, m + "-right")),
  };
  const rpc = {
    customDiagnostic: async () => ({ code: 7 }),
    async request(method, input) {
      state.calls.push({ method, input });
      if (method === "devices") return state.profiles;
      if (method === "open") {
        const p = state.profiles.find((p) => p.deviceId === input.deviceId);
        if (!p) throw Error("fixture not found");
        const session = "fixture-session-" + ++state.serial;
        state.opened.set(session, p);
        return {
          session,
          profile: p,
          maxHoldMs: input.maxHoldMs,
          idleTimeoutMs: input.idleTimeoutMs,
          nativeWatchdog: true,
        };
      }
      const p = state.opened.get(input.session);
      if (!p) throw Error("fixture closed");
      if (method === "read") return frame(p.model, p.deviceId);
      if (method === "output") return receipt(input.output);
      if (method === "stop") return stop(state.closeWorks);
      if (method === "close") {
        state.opened.delete(input.session);
        return {
          released: state.closeWorks,
          possibleOutput: !state.closeWorks,
          stop: state.closeWorks ? stop() : stop(false),
        };
      }
      if (method === "calibration") return { completed: true };
      if (method === "sensorMode") return { sent: true };
      throw Error("fixture unknown method");
    },
  };
  return { rpc, state };
}
