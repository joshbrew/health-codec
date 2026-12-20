import type {PupilCoreTransport} from 'health-codec/local/pupil-core';
export interface PupilCoreNodeOptions {
  /** Explicit IPv4/IPv6 address. No network discovery,arbitrary URLs or host changes from advertised ports. */readonly host:string;
  readonly port?:number;readonly timeoutMs?:number;readonly maxMessageBytes?:number;readonly receiveHighWaterMark?:number;
  /** Existing application-owned zeromq6 module can be injected. Otherwise the optional peer is dynamically imported only at connection. */
  readonly zmq?:PupilCoreZmqModule;
}
/** Minimal structural binding; actual zeromq6 module also exposes many unrelated socket classes. */
export interface PupilCoreZmqSocket {readonly closed:boolean;connect(endpoint:string):void;send?(frames:readonly Uint8Array[]):Promise<void>;receive?():Promise<readonly Uint8Array[]>;subscribe?(...prefixes:string[]):void;close():void;}
export interface PupilCoreZmqModule {readonly Request:new(options?:Record<string,unknown>)=>PupilCoreZmqSocket;readonly Subscriber:new(options?:Record<string,unknown>)=>PupilCoreZmqSocket;readonly Publisher:new(options?:Record<string,unknown>)=>PupilCoreZmqSocket;}
/** Inert factory. Owns a strict REQ socket,per-reader SUB sockets and optional bounded PUB sockets. No automatic replay. */
export function createPupilCoreNodeTransport(options:PupilCoreNodeOptions):(signal:AbortSignal)=>Promise<PupilCoreTransport>;
