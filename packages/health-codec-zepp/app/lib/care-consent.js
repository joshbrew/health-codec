import { LocalStorage } from '@zos/storage';
export function readCareConsent() { return new LocalStorage().getItem('careEnabled', false) === true; }
export function writeCareConsent(enabled) { new LocalStorage().setItem('careEnabled', enabled === true); }
