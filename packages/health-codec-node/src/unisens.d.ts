import type {UnisensOptions,UnisensRecording,UnisensMapping,UnisensDeviceOptions,unisensDevice} from 'health-codec/files/unisens';
export interface UnisensDirectoryOptions extends UnisensOptions {readonly path:string;/** Includes the manifest handle;default64,2–1024. */readonly maxOpenFiles?:number;}
/** Read-only regular files pinned by identity,size and mtime. No SDK/Python/native backend. */
export function openUnisensDirectory(options:UnisensDirectoryOptions):Promise<UnisensRecording>;
export interface UnisensDirectoryDeviceOptions extends Omit<UnisensDeviceOptions,'open'>{readonly path:string;readonly maxOpenFiles?:number;}
export function unisensDirectoryDevice<const M extends UnisensMapping>(mapping:M,options:UnisensDirectoryDeviceOptions):ReturnType<typeof unisensDevice<M>>;
