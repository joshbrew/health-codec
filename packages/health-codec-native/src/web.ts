import type { NativeHealthBridge, NativeRequest, HealthAvailability } from 'health-codec/local/health';
export class HealthCodecHealthWeb implements NativeHealthBridge {
  async availability(request: NativeRequest): Promise<HealthAvailability> { return { provider: request.provider, platform: 'web', availability: 'unsupported', metrics: [] }; }
  private unavailable(): never { throw new Error('Local health stores require the installed iOS/Android native plugin'); }
  async readAccess(): Promise<never> { return this.unavailable(); }
  async requestReadAccess(): Promise<never> { return this.unavailable(); }
  async readHistory(): Promise<never> { return this.unavailable(); }
  async beginChanges(): Promise<never> { return this.unavailable(); }
  async readChanges(): Promise<never> { return this.unavailable(); }
  async cancel(): Promise<void> {}
}
