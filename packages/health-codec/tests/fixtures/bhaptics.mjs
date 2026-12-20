// Original deterministic host fixture. No vendor implementation, assets, credentials or live output.
export function fixture() {
  const state = {
    connected: false,
    playing: new Set(),
    next: 0,
    initial: true,
    stopWorks: true,
    calls: [],
    devices: [
      {
        position: 0,
        deviceName: "fixture vest",
        address: "fixture",
        connected: true,
        paired: true,
        battery: 73,
        audioJackIn: false,
        vsm: 0,
        extension: { raw: true },
      },
    ],
    mappings: [{ eventName: "pulse", eventTime: 100, extension: [1, 2] }],
  };
  const sdk = {};
  for (const name of [
    "registry_and_initialize",
    "remote_registry_and_initialize",
    "retry_initialize",
    "close",
    "is_connected",
    "is_bhaptics_player_running",
    "is_bhaptics_player_installed",
    "run_bhaptics_player",
    "get_device_info_json",
    "get_haptic_mappings_json",
    "get_event_time",
    "is_bhaptics_device_connected",
    "is_playing_event",
    "is_playing_event_by_request_id",
    "is_playing_event_by_event_id",
    "play_event",
    "play_without_result",
    "play_param",
    "play_with_start_time",
    "play_loop",
    "play_dot",
    "play_path",
    "play_glove",
    "play_glove_dk3",
    "stop_by_request_id",
    "stop_by_event_name",
    "stop_all",
    "pause",
    "resume",
    "ping",
    "ping_all",
    "set_device_vsm",
    "swap_position",
  ])
    sdk[name] = async (...args) => {
      state.calls.push({ name, args });
      if (name.includes("registry_and_initialize")) {
        state.connected = state.initial;
        return state.initial;
      }
      if (name === "close") {
        state.connected = false;
        return;
      }
      if (name === "is_connected") return state.connected;
      if (name === "get_device_info_json") return JSON.stringify(state.devices);
      if (name === "get_haptic_mappings_json")
        return JSON.stringify(state.mappings);
      if (name === "get_event_time")
        return (
          state.mappings.find((v) => v.eventName === args[0])?.eventTime ?? 0
        );
      if (name === "is_playing_event_by_request_id")
        return state.playing.has(args[0]);
      if (name === "stop_by_request_id") {
        if (state.stopWorks) state.playing.delete(args[0]);
        return;
      }
      if (name.startsWith("play_")) {
        const id = state.next++;
        state.playing.add(id);
        return id;
      }
      if (name.startsWith("is_") || name === "run_bhaptics_player")
        return false;
    };
  return { sdk, state };
}
export const login = {
  appId: "fixture-app",
  apiKey: "fixture-key-not-a-credential",
};
export const options = (sdk, extra = {}) => ({
  sdk,
  targets: {
    vest: { position: "Vest", deviceIndex: 0, motorCount: 2 },
    glove: { position: "GloveL", deviceIndex: 0, motorCount: 8 },
  },
  eventKeys: ["pulse"],
  ...extra,
});
export const dot = {
  kind: "dot",
  target: "vest",
  motorValues: [0, 50],
  duration: 100,
};
