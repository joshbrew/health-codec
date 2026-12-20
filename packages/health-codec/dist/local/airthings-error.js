// src/integrations/airthings/error.ts
var AirthingsError = class extends Error {
  constructor(code) {
    super(`Airthings ${code}`);
    this.code = code;
    this.name = "AirthingsError";
  }
  code;
};
export {
  AirthingsError
};
