// src/integrations/android-haptics/vibrator-types.ts
var AndroidVibratorError = class extends Error {
  constructor(code, native) {
    super("Android vibrator " + code);
    this.code = code;
    this.native = native;
    this.name = "AndroidVibratorError";
  }
  code;
  native;
};
export {
  AndroidVibratorError
};
