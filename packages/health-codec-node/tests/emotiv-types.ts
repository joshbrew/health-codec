import {createCortexNodeSocketFactory} from 'health-codec-node/emotiv';
import {connectCortexRpc} from 'health-codec/local/emotiv';
const createSocket=createCortexNodeSocketFactory({ca:'host-provided-trusted-CA',maxMessageBytes:1024});
const client=await connectCortexRpc({createSocket});const response=await client.call('getCortexInfo',{});const version:string=response.result.version;void version;
// @ts-expect-error TLS verification cannot be disabled through this helper.
createCortexNodeSocketFactory({rejectUnauthorized:false});
