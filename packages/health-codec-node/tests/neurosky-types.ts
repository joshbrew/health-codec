import {openThinkGearConnector} from 'health-codec-node/neurosky';
import type {ThinkGearPort,ThinkGearConnectorOptions} from 'health-codec/local/neurosky';
const openPort:ThinkGearConnectorOptions['openPort']=signal=>openThinkGearConnector({signal});const native:ThinkGearPort=openThinkGearConnector({host:'::1',port:13854});void openPort;void native;
// @ts-expect-error Legacy plaintext connector factory is loopback-only.
openThinkGearConnector({host:'outside.invalid'});
