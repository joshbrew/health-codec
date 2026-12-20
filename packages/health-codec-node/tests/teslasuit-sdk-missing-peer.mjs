import {loadTeslasuitSdk} from 'health-codec-node/teslasuit/sdk';
try{
 await loadTeslasuitSdk({libraryPath:process.argv[2],librarySha256:process.argv[3],abiProfile:'estimated-windows-x64'});
 throw Error('Expected missing optional Koffi');
}catch(error){if(error.code!=='BACKEND_MISSING')throw error;process.send({code:error.code,packageName:error.packageName});}
process.disconnect();
