import type { DeviceProfile } from './profile-types.js';
export declare const workerProfileIds: readonly string[];
export declare function loadWorkerProfile(id: string): Promise<DeviceProfile>;
