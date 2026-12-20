import{airthingsDevice}from'health-codec/local/airthings';import{airthingsFixture}from'../../health-codec/tests/airthings-fixture.mjs';
export function createDevices(){return Object.fromEntries([['room','wave-plus'],['old','wave-gen1']].map(([id,model])=>{const{model:_model,...options}=airthingsFixture(model).options;return[id,{setup:{},device:airthingsDevice(model,options)}];}));}
