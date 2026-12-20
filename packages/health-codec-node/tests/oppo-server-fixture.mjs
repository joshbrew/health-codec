import{oppoHealthDevice}from'health-codec/local/oppo';
import{oppoFixture}from'../../health-codec/tests/oppo-fixture.mjs';
export function createDevices(){return Object.fromEntries(['health-connect','healthkit'].map(provider=>[provider,{setup:{},device:oppoHealthDevice({...oppoFixture(provider).options,deviceId:provider,records:provider==='healthkit'?{steps:'steps'}:{steps:'steps',hrv:'hrvRmssd',temperature:'skinTemperature'}})}]));}
