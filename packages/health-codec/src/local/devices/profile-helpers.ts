import type {DeviceBleStream} from './profile-types.js';
export const nus = '6e400001-b5a3-f393-e0a9-e50e24dcca9e', nusWrite = '6e400002-b5a3-f393-e0a9-e50e24dcca9e', nusRead = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';
export const nusBle = (delivery: DeviceBleStream['delivery'], namePrefix?: string) => ({ namePrefix, streams: { data: { service: nus, characteristic: nusRead, delivery } }, write: { service: nus, characteristic: nusWrite, chunkBytes: 20 } });
export const text = (s: string) => new TextEncoder().encode(s);