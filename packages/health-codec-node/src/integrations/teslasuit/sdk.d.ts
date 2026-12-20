import type {TeslasuitNativeApi,TeslasuitRecords} from 'health-codec/local/teslasuit';
export interface TeslasuitEstimatedMember{readonly cType:string;readonly offset:number;readonly size:number;readonly alignment:number}
export interface TeslasuitEstimatedLayout{readonly size:number;readonly alignment:number;readonly fields:Readonly<Record<string,TeslasuitEstimatedMember>>}
export interface TeslasuitEstimatedAbi{
 readonly id:'estimated-windows-x64';readonly vendorValidated:false;readonly architecture:'x64';readonly platform:'win32';
 readonly pointerBytes:8;readonly intBytes:4;readonly boolBytes:1;readonly enumBytes:4;readonly maximumMemberAlignment:8;
 readonly endianness:'little';readonly callingConvention:'windows-x64';readonly reason:string;
 readonly layouts:Readonly<Record<keyof TeslasuitRecords,TeslasuitEstimatedLayout>>;
}
/** Ordinary Windows x64 C layout estimate,not a vendor SDK/header certification. Importing this metadata loads no FFI/SDK. */
export const teslasuitEstimatedAbi:TeslasuitEstimatedAbi;
export class TeslasuitSdkError extends Error{
 readonly code:'input'|'platform'|'isolation'|'library'|'hash'|'layout'|'declaration'|'load'|'symbols';
 constructor(code:TeslasuitSdkError['code']);
}
export interface TeslasuitSdkOptions{
 readonly libraryPath:string;
 /** Pin a trusted local binary. Hash matching is not vendor authenticity or ABI validation;the directory must remain host-controlled. */
 readonly librarySha256:string;
 readonly abiProfile:'estimated-windows-x64';
}
export interface TeslasuitSdkBinding{
 /** Full138 original native C methods. Pointers stay exact local addresses;no C strings/callbacks are automatically decoded/registered.
  * Calls are synchronous. Native callback/lifecycle/output ownership must be implemented inside this dedicated SDK process.
  */
 readonly api:TeslasuitNativeApi;
 /** Actual FFI type names for callers explicitly using Koffi's native allocation/decode/callback tools. */
 readonly types:Readonly<Record<keyof TeslasuitRecords,string>>;
 readonly abi:TeslasuitEstimatedAbi;
 readonly librarySha256:string;
 readonly vendorValidated:false;
 readonly nativeFunctionCount:number;
}
/** Import is inert. Explicit load requires Windows x64 in a forked Node child with IPC;worker threads/main app are rejected.
 * Loads optional Koffi3.3.3 only after argument/platform/process/path/hash checks. Registers no callbacks and calls no SDK export.
 * No unload/automatic SDK init/shutdown/stream/output is provided. The library stays retained until the child exits.
 * This is an experimental raw binding foundation,not the nine-family sensor host or a validated Teslasuit SDK adapter.
 */
export function loadTeslasuitSdk(options:TeslasuitSdkOptions):Promise<TeslasuitSdkBinding>;
