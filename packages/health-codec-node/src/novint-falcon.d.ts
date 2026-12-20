import type {NovintFalconFrame} from 'health-codec/local/novint-falcon';
export interface NovintFalconFtd2xxOptions{
 /** Explicit absolute stdlib Python3 interpreter. No pip/backend installation. */readonly pythonExecutable:string;
 /** Explicit trusted64-bit Windows FTD2XX DLL. Loaded only by the isolated child. */readonly libraryPath:string;
 readonly backend:'ftd2xx-windows-x64';
 /** Device must already run compatible firmware;this route never flashes or runs the SDK's active firmware probe. */readonly firmware:'preloaded';
 /** Exact1..15 non-NUL serial bytes returned by D2XX. No index/first-device fallback. */readonly selection:Readonly<{serialNumber:Uint8Array}>;
 /** Every acquisition sends only <AAAAAAAAAAAAAA>:zero motor counts,LEDs off,homing disabled. No arbitrary writer. */readonly mode:'zero-command-monitor';
 /** Default10000ms,100..300000. Native deadline retires the child. */readonly timeoutMs?:number;
 /** Default2000ms,100..30000. Grace before kill;actual exit is still awaited. */readonly closeTimeoutMs?:number;
 /** Default60000ms,1000..300000. No idle polling/heartbeat. */readonly leaseMs?:number;
 /** Default500ms,20..10000,and strictly less than timeoutMs. No-response is explicit failure. */readonly exchangeTimeoutMs?:number;
 /** Default2ms,1..20. Native-owner backoff while waiting for a response;never a servo callback. */readonly pollIntervalMs?:number;
 readonly signal?:AbortSignal;
}
export interface NovintFalconDriverInfo{
 readonly nativeStatus:0;readonly type:number;readonly id:0x0403cb48;readonly serialNumber:Uint8Array;readonly description:Uint8Array;
}
export interface NovintFalconNativeExchange{
 /** Local exchange count,not a device acquisition clock or sequence. Startup is1. */readonly exchange:number;
 readonly frames:readonly Uint8Array[];readonly chunks:readonly Uint8Array[];
 readonly native:Readonly<{writeStatus:0;writeBytes:16;readStatus:0;readCalls:number;polls:number;bytesRead:number}>;
 readonly command:Uint8Array;readonly firmwareIdentityVerified:false;
}
export interface NovintFalconReading{
 readonly exchange:number;readonly frames:readonly NovintFalconFrame[];
 /** Exact native read chunks/packets and driver receipts. No source time or physical zero acknowledgement is invented. */readonly raw:NovintFalconNativeExchange;
}
export interface NovintFalconMetadata{
 readonly backend:'ftd2xx-windows-x64';readonly mode:'zero-command-monitor';readonly firmware:'preloaded';readonly firmwareIdentityVerified:false;
 readonly selection:Readonly<{flags:number;type:number;id:number;locationId:number;serialNumber:Uint8Array;description:Uint8Array}>;
 readonly openedDevice:NovintFalconDriverInfo;
 /** Original driver/library DWORD version values;not coerced into a guessed version string. */readonly libraryVersion:number;readonly driverVersion:number;
 readonly purgedStartupRxBytes:number;readonly startup:NovintFalconReading;
 readonly nativeWidths:Readonly<{pointer:8;dword:4;status:4}>;readonly command:Uint8Array;
}
export interface NovintFalconCloseReport{
 readonly forced:boolean;readonly processExited:true;readonly noHandleOpened:boolean;
 /** FT_Close returned FT_OK,not merely the example SDK's cached closed flag. */readonly handleClosed:boolean;readonly closeStatus?:number;
 readonly zeroCommandRequired:boolean;
 /** FT_Write accepted all16 fixed-zero bytes. The wire has no independent motor-stop acknowledgement. */readonly zeroWriteCompleted:boolean;
 readonly physicalStopAcknowledged:false;
 readonly errors:readonly Readonly<{operation:'FT_Write'|'FT_Close';code:string;nativeStatus?:number}>[];
 readonly failure?:Readonly<{code:string;nativeStatus?:number;operation?:string;exchange?:Readonly<{chunks:readonly Uint8Array[];command:Uint8Array}>}>;
}
export class NovintFalconHostError extends Error{
 constructor(code:NovintFalconHostError['code'],nativeStatus?:number);
 readonly code:'input'|'aborted'|'ownership'|'backend-missing'|'backend-version'|'backend'|'device'|'metadata'|'format'|'capacity'|'sequence'|'deadline'|'busy'|'closed'|'not-ready';
 readonly nativeStatus?:number;
}
export interface NovintFalconConnection{
 /** Performs one explicit startup liveness exchange and retains all of its packets. */readonly ready:Promise<NovintFalconMetadata>;
 /** Resolves after actual child exit or OS-confirmed failure to create it;cleanup uncertainty remains explicit. */readonly closedPromise:Promise<NovintFalconCloseReport>;
 readonly closed:boolean;
 metadata():NovintFalconMetadata;
 /** Demand-only fixed-zero request and all complete response packets. No next-request prefetch;unexpected queued bytes fail explicitly. */read():Promise<NovintFalconReading>;
 readonly api:Readonly<{
  /** Actual native identity query for this owned handle. Changed identity retires the session. */FT_GetDeviceInfo():Promise<NovintFalconDriverInfo>;
  /** Original D2XX modem/line status DWORD;no FTDI status bits are silently discarded. */FT_GetModemStatus():Promise<Readonly<{nativeStatus:0;value:number}>>;
 }>;
 close():Promise<NovintFalconCloseReport>;
 stats():Readonly<{pending:boolean;stderrBytes:number;processExited:boolean;receiveBufferBytes:number;leaseHeld:boolean;lastFailure:NovintFalconHostError['code']|null}>;
}
export interface NovintFalconUsbSelection{
 /** Exact current bus/address plus physical port path. Replugging may require a new address. */readonly busNumber:number;readonly deviceAddress:number;readonly portNumbers:Uint8Array;
 /** Supported USB LANGID,not a guessed Unicode locale. */readonly languageId:number;
 /** Entire USB string descriptor including length/type and original UTF-16LE bytes. Not a D2XX serial string. */readonly serialDescriptor:Uint8Array;
}
export interface NovintFalconLibusbOptions extends Omit<NovintFalconFtd2xxOptions,'backend'|'selection'|'libraryPath'>{
 /** Absolute trusted libusb1.0.27+ library. Windows/Linux/macOS64-bit ABI;no driver detach or automatic setup. */readonly libraryPath:string;
 readonly backend:'libusb-1.0';readonly selection:NovintFalconUsbSelection;
}
export type NovintFalconOptions=NovintFalconFtd2xxOptions|NovintFalconLibusbOptions;
export interface NovintFalconUsbDeviceInfo{
 readonly nativeStatus:0;readonly selection:NovintFalconUsbSelection;
 readonly descriptor:Readonly<{vendorId:0x403;productId:0xcb48;serialIndex:number;configurationCount:number;raw:Uint8Array}>;
 /** Original supported LANGIDs descriptor. */readonly languageDescriptor:Uint8Array;
}
export interface NovintFalconUsbTransfer{
 readonly phase:'preflight'|'response';readonly nativeStatus:0|-7;
 /** Exactly one native bulk read,at most64bytes. Timeout may still carry data. */readonly raw:Uint8Array;
 /** Original zero or two FTDI bytes. Never interpreted as waveform payload. */readonly statusBytes:Uint8Array;readonly payload:Uint8Array;
}
export interface NovintFalconUsbReading{
 readonly exchange:number;readonly frames:readonly NovintFalconFrame[];
 readonly raw:Readonly<{exchange:number;frames:readonly Uint8Array[];transfers:readonly NovintFalconUsbTransfer[];native:Readonly<{writeStatus:0;writeBytes:16;readCalls:number;usbBytesRead:number;payloadBytesRead:number}>;command:Uint8Array;firmwareIdentityVerified:false}>;
}
export interface NovintFalconUsbMetadata{
 readonly backend:'libusb-1.0';readonly mode:'zero-command-monitor';readonly firmware:'preloaded';readonly firmwareIdentityVerified:false;
 readonly selection:NovintFalconUsbSelection;readonly openedDevice:NovintFalconUsbDeviceInfo;
 readonly libraryVersion:Readonly<{major:1;minor:0;micro:number;nano:number}>;
 readonly configurationDescriptor:Uint8Array;readonly configuration:number;readonly interfaceNumber:0;readonly alternateSetting:0;
 /** 0:no kernel driver reported;-12:query unsupported. Neither enables detach. */readonly kernelDriverStatus:0|-12;
 readonly startup:NovintFalconUsbReading;readonly nativeWidths:Readonly<{pointer:8;int:4;ssize:8;deviceDescriptor:18}>;readonly command:Uint8Array;
}
export interface NovintFalconUsbCloseReport{
 readonly forced:boolean;readonly processExited:true;readonly noHandleOpened:boolean;
 /** libusb_close is void. Returning from that call is distinct from an acknowledged close status. */readonly handleCloseReturned:boolean;readonly nativeCloseAcknowledged:false;
 readonly interfaceClaimed:boolean;readonly interfaceReleased:boolean;readonly releaseStatus?:number;
 readonly contextExitRequired:boolean;readonly contextExitReturned:boolean;readonly deviceListFreeRequired:boolean;readonly deviceListFreeReturned:boolean;
 readonly zeroCommandRequired:boolean;readonly zeroWriteCompleted:boolean;readonly physicalStopAcknowledged:false;
 readonly errors:readonly Readonly<{operation:string;code:string;nativeStatus?:number}>[];
 readonly failure?:Readonly<{code:string;nativeStatus?:number;operation?:string;exchange?:Readonly<{transfers:readonly Readonly<{phase:'preflight'|'response';nativeStatus:number;raw:Uint8Array}>[];command:Uint8Array}>}>;
}
export interface NovintFalconLibusbConnection{
 readonly ready:Promise<NovintFalconUsbMetadata>;readonly closedPromise:Promise<NovintFalconUsbCloseReport>;readonly closed:boolean;
 metadata():NovintFalconUsbMetadata;
 /** Preflight rejects queued payload;one fixed-zero exchange retains every bulk transfer/status prefix. Await consumer work before calling again. */read():Promise<NovintFalconUsbReading>;
 readonly api:Readonly<{
  /** Live selected-handle identity/descriptors;changed identity retires the owner. */libusb_get_device_descriptor():Promise<NovintFalconUsbDeviceInfo>;
  /** Live configuration query;changed configuration retires the owner. Never changes configuration. */libusb_get_configuration():Promise<Readonly<{nativeStatus:0;configuration:number}>>;
 }>;
 close():Promise<NovintFalconUsbCloseReport>;
 stats():ReturnType<NovintFalconConnection['stats']>;
}
/** Explicit optional native owner. No native work on import. Backend literal selects precise metadata,raw packets,native .api and cleanup hints. */
export function createNovintFalcon(options:NovintFalconFtd2xxOptions):NovintFalconConnection;
export function createNovintFalcon(options:NovintFalconLibusbOptions):NovintFalconLibusbConnection;
export function createNovintFalcon(options:NovintFalconOptions):NovintFalconConnection|NovintFalconLibusbConnection;
