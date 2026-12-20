import type {ThinkGearPort} from 'health-codec/local/neurosky';
export interface ThinkGearConnectorPortOptions {readonly host?:'127.0.0.1'|'::1';readonly port?:number;readonly signal?:AbortSignal;readonly timeoutMs?:number;readonly closeTimeoutMs?:number;readonly maxPacketBytes?:number;readonly maxBufferedBytes?:number}
/** Loopback raw TCP only,default13854; host must own the service/headset/participant binding. */
export function openThinkGearConnector(options?:ThinkGearConnectorPortOptions):ThinkGearPort;
