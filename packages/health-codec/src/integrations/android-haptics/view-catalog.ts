/** Public SDK constants,including the SDK's own KEYBOARD_TAP/KEYBOARD_PRESS alias. Not physical support. */
const constants = [
  { name: "LONG_PRESS", id: 0, minSdk: 3 },
  { name: "VIRTUAL_KEY", id: 1, minSdk: 5 },
  { name: "KEYBOARD_TAP", id: 3, minSdk: 8 },
  { name: "CLOCK_TICK", id: 4, minSdk: 21 },
  { name: "CONTEXT_CLICK", id: 6, minSdk: 23 },
  { name: "KEYBOARD_PRESS", id: 3, minSdk: 27 },
  { name: "KEYBOARD_RELEASE", id: 7, minSdk: 27 },
  { name: "VIRTUAL_KEY_RELEASE", id: 8, minSdk: 27 },
  { name: "TEXT_HANDLE_MOVE", id: 9, minSdk: 27 },
  { name: "GESTURE_START", id: 12, minSdk: 30 },
  { name: "GESTURE_END", id: 13, minSdk: 30 },
  { name: "CONFIRM", id: 16, minSdk: 30 },
  { name: "REJECT", id: 17, minSdk: 30 },
  { name: "NO_HAPTICS", id: -1, minSdk: 34 },
  { name: "TOGGLE_ON", id: 21, minSdk: 34 },
  { name: "TOGGLE_OFF", id: 22, minSdk: 34 },
  { name: "GESTURE_THRESHOLD_ACTIVATE", id: 23, minSdk: 34 },
  { name: "GESTURE_THRESHOLD_DEACTIVATE", id: 24, minSdk: 34 },
  { name: "DRAG_START", id: 25, minSdk: 34 },
  { name: "SEGMENT_TICK", id: 26, minSdk: 34 },
  { name: "SEGMENT_FREQUENT_TICK", id: 27, minSdk: 34 },
] as const;
export const androidViewFeedbackConstants = Object.freeze(
  constants.map((row) => Object.freeze(row)),
);
export type AndroidViewFeedbackType =
  (typeof androidViewFeedbackConstants)[number]["name"];
