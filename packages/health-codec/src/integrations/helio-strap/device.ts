import {heartRateDevice,type HeartRateSetupOptions,type LocalBufferOptions}from '../../api/local.js';
import {healthAction}from '../../api/index.js';
import type{HealthOperationContext}from '../../api/types.js';
export type HelioStrapSetup=HeartRateSetupOptions & {
  /** Host confirmation of Zepp > Device > Amazfit Helio Strap > Health Monitoring > Heart Rate Push.
   * Missing/false returns a Bluetooth setup action before any chooser/radio operation;not an SDK verification. */
  readonly heartRatePushEnabled?:boolean;
};
/** Helio Strap's documented standard heart-rate broadcast. One canonical SIG decoder/common lifecycle,
 * with explicit selection and receipt clocks. RR/contact/energy exist only if actually supplied.
 * No private pairing,raw PPG,history,BioCharge,HRV computation or Strap Pro equivalence is inferred. */
export function helioStrapDevice(bounds:LocalBufferOptions={}){
  const base=heartRateDevice(bounds);
  const allowed=new Set(['targetUserId','connectionId','device','bluetooth','transport','clock','shutdownTimeoutMs','signal','heartRatePushEnabled']);
  return Object.freeze({...base,id:'helio-strap',
    async setup(input:HelioStrapSetup,context:HealthOperationContext){
      if(!input||typeof input!=='object'||Array.isArray(input)||Object.getOwnPropertySymbols(input).length)throw new TypeError('Helio Strap setup must contain explicit own data fields');
      const selected:Record<string,unknown>={};
      for(const[key,descriptor]of Object.entries(Object.getOwnPropertyDescriptors(input))){
        if(!allowed.has(key)||!('value'in descriptor))throw new TypeError('Unsupported Helio Strap setup field');
        selected[key]=descriptor.value;
      }
      if(selected.heartRatePushEnabled!==undefined&&typeof selected.heartRatePushEnabled!=='boolean')throw new TypeError('Confirm the Heart Rate Push setting with a boolean');
      if(selected.heartRatePushEnabled!==true)return healthAction({kind:'bluetooth',description:'Enable Heart Rate Push in Zepp > Device > Amazfit Helio Strap > Health Monitoring,then select the strap.'});
      const{heartRatePushEnabled,...native}=selected;void heartRatePushEnabled;
      return base.setup(native as unknown as HeartRateSetupOptions,context);
    },
  });
}
