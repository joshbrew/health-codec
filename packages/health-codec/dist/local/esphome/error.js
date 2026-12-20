// src/integrations/esphome/web-types.ts
var EsphomeWebError = class extends Error {
  constructor(code, status) {
    super("ESPHome web " + code);
    this.code = code;
    this.status = status;
    this.name = "EsphomeWebError";
  }
  code;
  status;
};
export {
  EsphomeWebError
};
