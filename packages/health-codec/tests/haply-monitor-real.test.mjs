import test from 'node:test';import assert from 'node:assert/strict';
import {startHaplyMonitorPeer} from './haply-monitor-peer.mjs';
import {runHaplyMonitorProof} from './haply-monitor-proof.mjs';
test('actual Node22 HTTP/WebSocket common monitoring and global events use no actuator messages',async()=>{
 const peer=await startHaplyMonitorPeer();try{const proof=await runHaplyMonitorProof(peer.config);assert.equal(proof.confirmedSocketCleanup,true);assert.equal(peer.commands.length,3);assert.deepEqual(peer.errors,[]);}finally{await peer.close();}
});
