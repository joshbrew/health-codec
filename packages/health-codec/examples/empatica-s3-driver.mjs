/** Optional Node host wiring. Pass an authenticated AWS SDK v3 S3Client and its command classes.
 * No SDK dependency is loaded here, no client is created, and no credential is accepted/logged/stored by health-codec.
 * AWS references: GetObject / ListObjectsV2. Read-only, exact If-Match ranges, bounded body, private request diagnostics.
 * @returns {import('health-codec/cloud/empatica').EmpaticaObjectDriver} */
export function empaticaS3Driver(s3, {ListObjectsV2Command, GetObjectCommand}) {
  if (typeof s3?.send !== 'function' || typeof ListObjectsV2Command !== 'function' || typeof GetObjectCommand !== 'function') throw new TypeError('Invalid S3 host');
  return Object.freeze({
    async list({bucket,prefix,continuation,maxKeys,signal}) {
      const result=await s3.send(new ListObjectsV2Command({Bucket:bucket,Prefix:prefix,ContinuationToken:continuation,MaxKeys:maxKeys}),{abortSignal:signal});
      if(result.IsTruncated && !result.NextContinuationToken)throw new Error('Invalid S3 page');
      const objects=(result.Contents??[]).filter(item=>!(item.Key===prefix&&item.Size===0)).map(item=>({key:item.Key,etag:item.ETag,size:item.Size,...(item.LastModified?{lastModifiedMs:item.LastModified.getTime()}:{})}));
      return {objects,continuation:result.IsTruncated?result.NextContinuationToken:undefined};
    },
    async read({bucket,key,etag,offset,length,signal}) {
      if(!length)return {etag,bytes:new Uint8Array(0)};
      const end=offset+length-1,result=await s3.send(new GetObjectCommand({Bucket:bucket,Key:key,IfMatch:etag,Range:`bytes=${offset}-${end}`}),{abortSignal:signal});
      const body=result.Body;
      try {
        if(result.$metadata?.httpStatusCode!==206 || result.ETag!==etag || result.ContentLength!==length || !new RegExp(`^bytes ${offset}-${end}/[0-9]+$`).test(result.ContentRange??'') || typeof body?.[Symbol.asyncIterator]!=='function')throw new Error('Invalid S3 range');
        const bytes=new Uint8Array(length);let used=0;
        for await(const chunk of body){if(signal?.aborted)throw new Error('Aborted S3 read');if(!(chunk instanceof Uint8Array)||used+chunk.length>length)throw new Error('Invalid S3 body');bytes.set(chunk,used);used+=chunk.length;}
        if(used!==length)throw new Error('Truncated S3 body');return {etag:result.ETag,bytes};
      } finally {body?.destroy?.();}
    }
  });
}
