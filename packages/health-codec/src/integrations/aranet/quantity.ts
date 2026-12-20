import type{AranetQuantity}from'./types.js';
/** Internal canonical scalar projection;raw words and invalid/ambiguous encodings survive unchanged. */
export const aranetQuantity=<U extends string>(raw:number,unit:U,divisor=1,invalid=false):AranetQuantity<U>=>({raw,value:invalid?null:raw/divisor,unit,valid:!invalid});
export const aranetTemperature=(raw:number)=>aranetQuantity(raw,'degC',20,(raw&0xc000)!==0);
export const aranetPressure=(raw:number)=>aranetQuantity(raw,'hPa',10,(raw&0x8000)!==0);
export const aranetHumidity2=(raw:number)=>aranetQuantity(raw,'%',10,(raw&0x8000)!==0);
