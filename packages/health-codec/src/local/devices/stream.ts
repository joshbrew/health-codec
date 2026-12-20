import { getDeviceProfile } from './profiles.js';
import { createProfileStream, type ProfileStreamOptions } from './profile-stream.js';

export interface DeviceStreamOptions extends Omit<ProfileStreamOptions, 'profile'> {
  profile: string | ProfileStreamOptions['profile'];
}

/** One decoder/framer per physical stream. Never share state between devices or participants. */
export function createDeviceStream(options: DeviceStreamOptions) {
  const profile = typeof options.profile === 'string' ? getDeviceProfile(options.profile) : options.profile;
  return createProfileStream({ ...options, profile });
}
