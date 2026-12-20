import{homeAssistantDevice}from'health-codec/local/home-assistant';import{homeFixture,ids}from'../../health-codec/tests/home-assistant-fixture.mjs';
export function createDevices(){const f=homeFixture(),{entityIds,...o}=f.options;return{home:{setup:{},device:homeAssistantDevice({heartRate:ids[0],temperature:ids[1]},o)}};}
