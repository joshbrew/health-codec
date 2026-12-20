/** Synthetic standard-service transport,not a captured Helio packet or physical device. */
export function helioStrapFixture(){
 const calls=[];let callback;
 class Characteristic extends EventTarget{
  value;async startNotifications(){calls.push(['startNotifications']);return this;}
  async stopNotifications(){calls.push(['stopNotifications']);return this;}
  emit(bytes){this.value=new DataView(Uint8Array.from(bytes).buffer);this.dispatchEvent(new Event('characteristicvaluechanged'));}
 }
 const characteristic=new Characteristic();
 const gatt={connected:false,async connect(){calls.push(['connect']);this.connected=true;return this;},disconnect(){calls.push(['disconnect']);this.connected=false;},async getPrimaryService(id){calls.push(['service',id]);return {getCharacteristic:async id=>{calls.push(['characteristic',id]);return characteristic;}};}};
 const device=Object.assign(new EventTarget(),{id:'synthetic-helio',name:'Unverified synthetic broadcast',gatt});
 const bluetooth={async requestDevice(input){calls.push(['chooser',input]);return device;}};
 const native={async initialize(){calls.push(['nativeInitialize']);},async isEnabled(){return true;},async requestDevice(input){calls.push(['nativeChooser',input]);return {deviceId:'synthetic-helio',name:'Synthetic'};},async connect(id){calls.push(['nativeConnect',id]);},async disconnect(id){calls.push(['nativeDisconnect',id]);},async read(){return new DataView(new ArrayBuffer(0));},async write(){throw Error('No private writes');},async writeWithoutResponse(){throw Error('No private writes');},async startNotifications(id,service,uuid,onData){calls.push(['nativeStart',service,uuid]);callback=onData;},async stopNotifications(){calls.push(['nativeStop']);callback=undefined;}};
 return {calls,bluetooth,device,characteristic,native,emitNative(bytes){callback?.(new DataView(Uint8Array.from(bytes).buffer));},options:{targetUserId:'fixture-owner',connectionId:'fixture-connection',device,heartRatePushEnabled:true,clock:()=>1234}};
}
