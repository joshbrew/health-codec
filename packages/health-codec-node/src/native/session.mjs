import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { createSource } from 'health-codec';
import { BridgeFrameDecoder,decodeBridgeMessage,encodeBridgeMessage,pairBridgeBatches } from 'health-codec/bridges';
import { defaults,libraryPath } from '../limits.mjs';
import {trackNativeSession,untrackNativeSession} from './lifecycle.mjs';

export class NativeSession {
  #child; #pending; #nextId=0; #closing=false; #closed=false; #closePromise;
  constructor(options) {
    const limits=defaults(options); libraryPath(options.libraryPath);
    if(options.kind!=='resolve-lsl') createSource(options.source);
    this.source=options.source ? createSource(options.source) : undefined;
    this.timeoutMs=limits.timeoutMs;
    // A native SDK may block or keep global acquisition threads. A process boundary gives
    // bounded shutdown without terminating a worker while its DLL still runs in the parent.
    this.#child=spawn(process.execPath,[fileURLToPath(new URL('./host.mjs',import.meta.url))],{stdio:['pipe','pipe','pipe'],windowsHide:true});
    trackNativeSession(this);
    const decoder=new BridgeFrameDecoder(); this.#child.stderr.on('data',()=>{});
    this.#child.stdout.on('data',chunk=>{
      try { decoder.feed(chunk,frame=>{
        const pending=this.#pending;
        if (!pending || pending.id !== new DataView(frame).getUint32(16, true)) return;
        const message = decodeBridgeMessage(frame, pending.input);
        let response;
        if (!message.error) {
          if (pending.op === 'readWithRaw') {
            if (pending.input) {
              const views = pairBridgeBatches(pending.input, message);
              response = pending.raw ? [pending.inputFrame, frame] : views;
            } else if (message.hasProcessed === true) {
              if (!message.batch) throw new Error('Native processing reply omitted its input batch');
              pending.input = message.batch;
              if (pending.raw) pending.inputFrame = frame;
              return;
            } else {
              if (!message.batch && message.result !== null) throw new Error('Invalid native bridge read reply');
              response = pending.raw ? [frame] : message.batch ? { raw: message.batch } : null;
            }
          } else response = pending.raw ? frame : message.batch ?? message.result;
        }
        this.#pending=undefined; clearTimeout(pending.timer);
        if(message.error) { const error=Object.assign(new Error(message.error.message),{code:message.error.code}); pending.reject(error); }
        else pending.resolve(response);
      }); } catch(error) { this.#fail(error); }
    });
    this.#child.on('error',error=>this.#fail(error));
    this.#child.on('exit',(code,signal)=>{ untrackNativeSession(this);this.#closed=true; if(this.#pending) this.#fail(new Error(`Native host exited (${code??signal})`)); });
    this.#child.stdin.on('error',error=>this.#fail(error));
    this.ready=this.#request('init',{options:{...options,...limits,sessionId:randomUUID()}}).catch(error=>{this.#fail(error);throw error;});
    void this.ready.catch(()=>{});
  }
  get closed() { return this.#closed||this.#closing; }
  #fail(error) { const pending=this.#pending; this.#pending=undefined; if(pending) {clearTimeout(pending.timer);pending.reject(error);} this.#closed=true; this.#child.kill(); }
  #request(op,payload={},raw=false,timeoutMs=this.timeoutMs) {
    if(this.#closed) return Promise.reject(new Error('Native session closed'));
    if(this.#pending) return Promise.reject(Object.assign(new Error('Native request already pending; await it before submitting more'),{code:'busy'}));
    const id=++this.#nextId; let frame;
    try {frame=encodeBridgeMessage({id,op,...payload});} catch(error) {return Promise.reject(error);}
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>this.#fail(new Error('Native request deadline exceeded; native host terminated')),timeoutMs);
      this.#pending={id,op,resolve,reject,timer,raw};
      this.#child.stdin.write(new Uint8Array(frame),error=>{if(error)this.#fail(error);});
    });
  }
  async #operation(op,payload={},raw=false) { await this.ready; if(this.closed) throw new Error('Native session closed'); return this.#request(op,payload,raw); }
  read(preset) { return this.#operation('read',{...(preset===undefined ? {} : {preset})}); }
  readWithRaw(preset) { return this.#operation('readWithRaw',{ preset, compactTimestamps: true }); }
  /** Preserve ownership of the native frames for binary forwarding. */
  readFramesWithRaw(preset, options) {
    return this.#operation('readWithRaw', { preset, compactTimestamps: options?.compactTimestamps === true }, true);
  }
  /** Gateway fast path: forward the owned frame without re-encoding sample values. */
  readFrame(preset) { return this.#operation('read',{...(preset===undefined ? {} : {preset})},true); }
  clockCorrection() { return this.#operation('clockCorrection'); }
  clock() { return this.#operation('clock'); }
  hasConsumers() { return this.#operation('hasConsumers'); }
  insertMarker(value,preset) { return this.#operation('insertMarker',{value,...(preset===undefined ? {} : {preset})}); }
  push(batch) { return this.#operation('push',{batch}); }
  close() {
    if(this.#closePromise) return this.#closePromise;
    this.#closing=true;
    // Cancel delivery immediately. The child finishes its current call before processing close.
    if(this.#pending) { const p=this.#pending;this.#pending=undefined;clearTimeout(p.timer);p.reject(new Error('Native session closing')); }
    this.#closePromise=(async()=>{
      if(this.#closed) return {forced:true};
      try { const result=await this.#request('close',{},false,2000); this.#closed=true; this.#child.stdin.end(); return result; }
      catch { this.#child.kill(); this.#closed=true; return {forced:true}; }
    })(); return this.#closePromise;
  }
}
