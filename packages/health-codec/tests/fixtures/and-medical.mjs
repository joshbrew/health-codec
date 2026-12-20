import{getAndMedicalModel}from'../../dist/local/and-medical.js';
export const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
export const view=(...bytes)=>new DataView(Uint8Array.from(bytes).buffer);
export const bpBytes=()=>view(30,120,0,80,0,90,0,234,7,10,28,12,30,0,60,0,255,5,0);
export const weightBytes=()=>view(15,16,39,234,7,10,28,12,30,0,255,250,0,70,0);
export const temperatureBytes=()=>view(6,116,14,0,254,234,7,10,28,12,30,0,2);
export class Characteristic extends EventTarget{
 starts=0;stops=0;reads=0;writes=[];value;
 constructor(read=()=>view(0,0)){super();this.read=read;}
 async readValue(){this.reads++;return this.read();}
 async startNotifications(){this.starts++;return this;}
 async stopNotifications(){this.stops++;return this;}
 async writeValueWithResponse(bytes){this.writes.push([...bytes]);}
 emit(value){this.value=value;this.dispatchEvent(new Event('characteristicvaluechanged'));}
}
export function harness(model='ua-651ble'){
 const p=getAndMedicalModel(model).profile,measurement=new Characteristic(),feature=new Characteristic(()=>p.feature?.characteristic.includes('2a9e')?view(255,255,0,0):view(63,0)),attribute=new Characteristic(()=>view(1,2,3)),calls=[];
 let connects=0,disconnects=0;
 const device=Object.assign(new EventTarget(),{id:crypto.randomUUID(),name:'Host-selected sensor',gatt:{connected:false,async connect(){connects++;this.connected=true;return this;},disconnect(){disconnects++;this.connected=false;},async getPrimaryService(service){calls.push(['service',service]);if(service!==p.service)throw Error('Unselected service');return{getCharacteristic:async uuid=>{calls.push(['characteristic',uuid]);if(uuid===p.characteristic)return measurement;if(uuid===p.feature?.characteristic)return feature;return attribute;}};}}});
 return{p,device,measurement,feature,attribute,calls,get connects(){return connects;},get disconnects(){return disconnects;}};
}
