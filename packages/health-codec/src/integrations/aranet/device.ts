import{pullDevice,type PullRoute,type PullDeviceDefinition}from'../../api/pull.js';
import{healthAction}from'../../api/index.js';
import type{HealthOperationContext,HealthSetupResult}from'../../api/types.js';
import{connectAranet,aranetOptions}from'./client.js';
import{aranetProfile}from'./codec.js';
import{AranetError,type AranetModel,type AranetOptions,type AranetSetup,type AranetConnection,type AranetReading,type AranetProfile,type AranetQuantity}from'./types.js';
type TemperatureModel='aranet4'|'aranet2'|'radon-plus';type PressureModel='aranet4'|'radon-plus'|'radon-one';
type Native<M extends AranetModel>=AranetReading<M>|AranetProfile<M>;
type Route<M extends AranetModel,K extends string>=PullRoute<AranetConnection<M>,Native<M>>&{read(c:AranetConnection<M>):Promise<K extends'profile'?AranetProfile<M>:AranetReading<M>>;select(r:Native<M>):K extends'profile'?AranetProfile<M>:AranetQuantity<K extends'temperature'?'degC':'hPa'>};
export type AranetRoutes<M extends AranetModel>={readonly profile:Route<M,'profile'>}&([M] extends[TemperatureModel]?{readonly temperature:Route<M,'temperature'>}:{})&([M] extends[PressureModel]?{readonly pressure:Route<M,'pressure'>}:{});
export type AranetDeviceDefinition<M extends AranetModel>=Omit<PullDeviceDefinition<AranetSetup,AranetConnection<M>,Native<M>,AranetRoutes<M>>,'setup'>&{readonly setup:(input:AranetSetup,context:HealthOperationContext)=>Promise<HealthSetupResult<AranetConnection<M>>>};
/** Familiar start/getProfile/getTemperature/getPressure/stream/disconnect lifecycle with concrete selected-model hints.
 * Common temperature/pressure are ambient,never body temperature/blood pressure. Full native environmental
 * reading (CO2,humidity,radon/radiation) and information reads remain on .api.connection().current()/information().
 * No false physiological getter or new universal environmental schema is introduced.
 */
export function aranetDevice<const M extends AranetModel>(model:M,input:Omit<AranetOptions<M>,'model'|'signal'>):AranetDeviceDefinition<M>{
  if(!input||typeof input!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(input)))throw new AranetError('input');const fields:Record<string,unknown>={};
  for(const key of Reflect.ownKeys(input)){const d=Object.getOwnPropertyDescriptor(input,key)!;if(typeof key!=='string'||key==='model'||key==='signal'||!d.enumerable||!('value'in d))throw new AranetError('input');fields[key]=d.value;}
  const options=aranetOptions({...fields,model}as unknown as AranetOptions<M>);
  const routes:Record<string,unknown>={profile:{readerKey:'profile',read:async(c:AranetConnection<M>)=>c.profile,select:(r:AranetProfile<M>)=>r}};
  if(['aranet4','aranet2','radon-plus'].includes(model))routes.temperature={read:(c:AranetConnection<M>)=>c.current(),select:(r:AranetReading)=>'temperature'in r.current?r.current.temperature:undefined};
  if(['aranet4','radon-plus','radon-one'].includes(model))routes.pressure={read:(c:AranetConnection<M>)=>c.current(),select:(r:AranetReading)=>'pressure'in r.current?r.current.pressure:undefined};
  const base=pullDevice<AranetSetup,AranetConnection<M>,Native<M>,AranetRoutes<M>>({id:`aranet-${model}`,transport:'bluetooth',routes:routes as AranetRoutes<M>,connect:(setup,signal)=>connectAranet({...options,...setup,model,signal})});
  return Object.freeze({...base,async setup(input:AranetSetup,context:HealthOperationContext){
    if(!input||typeof input!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(input)))throw new AranetError('input');const setup:Record<string,unknown>={};
    for(const key of Reflect.ownKeys(input)){const d=Object.getOwnPropertyDescriptor(input,key)!;if(typeof key!=='string'||!['device','bluetooth','smartHomeEnabled'].includes(key)||!d.enumerable||!('value'in d))throw new AranetError('input');setup[key]=d.value;}
    if(options.device&&setup.device&&options.device!==setup.device||options.bluetooth&&setup.bluetooth&&options.bluetooth!==setup.bluetooth)throw new AranetError('ownership');
    const selected={...options,...setup};if(selected.smartHomeEnabled!==undefined&&typeof selected.smartHomeEnabled!=='boolean')throw new AranetError('input');
    if(selected.smartHomeEnabled!==true)return healthAction({kind:'bluetooth',description:'Enable Bluetooth and Smart Home Integration in Aranet Home;pair with the displayed PIN if requested,then confirm smartHomeEnabled:true. Select the exact model and firmware service. This is ambient environmental data.'});
    return base.setup(setup as AranetSetup,context as HealthOperationContext<AranetConnection<M>>);
  }});
}
