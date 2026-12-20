// src/web.ts
var HealthCodecHealthWeb = class {
  async availability(request) {
    return { provider: request.provider, platform: "web", availability: "unsupported", metrics: [] };
  }
  unavailable() {
    throw new Error("Local health stores require the installed iOS/Android native plugin");
  }
  async readAccess() {
    return this.unavailable();
  }
  async requestReadAccess() {
    return this.unavailable();
  }
  async readHistory() {
    return this.unavailable();
  }
  async beginChanges() {
    return this.unavailable();
  }
  async readChanges() {
    return this.unavailable();
  }
  async cancel() {
  }
};
export {
  HealthCodecHealthWeb
};
