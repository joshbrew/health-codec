import{oneplusHealthDevice}from'health-codec/local/oneplus';
import{oneplusFixture}from'../../health-codec/tests/oneplus-fixture.mjs';
export function createDevices(){return{watch:{setup:{},device:oneplusHealthDevice({...oneplusFixture().options,records:{steps:'steps',hrv:'hrvRmssd',temperature:'skinTemperature'}})}};}
