import type { WhoopWireResponses } from './expected-whoop.js';
export type * from './expected-whoop.js';
import { CloudError, parseCloudJson, verifyHmacSha256 } from '../../../cloud/helpers.js';
import type { CloudContext, CloudRequest, Json } from '../../../cloud/types.js';
const base = 'https://api.prod.whoop.com/developer/v2/partner', encoder = new TextEncoder();
type Obj = { [key:string]:Json };
const object = (value: unknown): Obj => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new CloudError('protocol'); return value as Obj; };
const text = (value: unknown, max = 16384): string => { if (typeof value !== 'string' || !value.length || value.length > max || /[\x00-\x1f\x7f]/.test(value)) throw new CloudError('invalid-input'); return value; };
const uuid = (value: string) => { if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)) throw new CloudError('invalid-input'); return value.toLowerCase(); };
export interface WhoopPartnerOptions {
  readonly clientId: string; readonly clientSecret: string;
  readonly request: CloudContext['request'];
  /** Separate contract for binary content: host MUST enforce origin, streaming limit, deadline, quotas, no redirects/cookies. */
  readonly requestBytes?: (request: CloudRequest & { readonly maxResponseBytes: number }) => Promise<{ readonly bytes: Uint8Array; readonly contentType: string }>;
  /** Both before access and before returning data; bind the selected resource to the authorized partner/patient. Throw to deny. */
  readonly authorize: (access: { readonly kind: 'requisition'|'service-request'|'document'|'document-content'; readonly id: string; readonly resource?: Json }) => void | Promise<void>;
  readonly maxDocumentBytes?: number; readonly clock?: () => number;
}
/** Contracted healthcare-partner reads, independent from consumer grants and participant routing. No timers or automatic uploads. */
export function createWhoopPartnerReadClient(options: WhoopPartnerOptions) {
  const clientId = text(options.clientId), secret = text(options.clientSecret), request = options.request, bytesRequest = options.requestBytes, authorize = options.authorize, clock = options.clock ?? Date.now;
  const maxBytes = options.maxDocumentBytes ?? 8388608;
  if (typeof request !== 'function' || typeof authorize !== 'function' || typeof clock !== 'function' || !Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 33554432 || bytesRequest !== undefined && typeof bytesRequest !== 'function') throw new CloudError('invalid-input');
  let access: string | undefined, expires = 0, busy = false, closed = false;
  const open = () => { if (closed) throw new CloudError('closed'); };
  const policy = async (kind: 'requisition'|'service-request'|'document'|'document-content', id: string, resource?: Json) => { open(); try { await authorize({ kind,id,...(resource === undefined ? {} : { resource: structuredClone(resource) }) }); } catch { throw new CloudError('forbidden'); } open(); };
  async function token() {
    open(); const now = clock(); if (!Number.isSafeInteger(now) || now < 0) throw new CloudError('invalid-input');
    if (access && expires > now+30000) return access;
    const row = object((await request({ url: `${base}/token`, method: 'POST', headers: { 'content-type':'application/json' }, body: JSON.stringify({ grant_type:'client_credentials', client_id:clientId, client_secret:secret, scope:'whoop-partner/token' }) })).data);
    if (typeof row.token_type !== 'string' || row.token_type.toLowerCase() !== 'bearer' || !Number.isSafeInteger(row.expires_in) || (row.expires_in as number) < 1 || (row.expires_in as number) > 31536000) throw new CloudError('protocol');
    open(); access = text(row.access_token); expires = now + (row.expires_in as number)*1000; return access;
  }
  async function read(kind: 'requisition'|'service-request'|'document'|'document-content', input: string): Promise<Obj | { bytes: Uint8Array; contentType: string }> {
    open(); if (busy) throw new CloudError('capacity'); const id = uuid(input);
    if (kind === 'document-content' && !bytesRequest) throw new CloudError('invalid-input'); busy = true;
    try {
      await policy(kind,id);
      const path = kind === 'document-content' ? `document/${id}/content` : `${kind}/${id}`;
      let result: Obj | { bytes: Uint8Array; contentType: string } | undefined;
      for (let attempt = 0; attempt < 2; attempt++) {
        const bearer = await token();
        try {
          const input = { url:`${base}/${path}`, headers:{ authorization:`Bearer ${bearer}` }, numericMode:'lossless-integers' as const };
          if (kind === 'document-content') {
            const body = await bytesRequest!({ ...input, maxResponseBytes:maxBytes }); open();
            if (!(body.bytes instanceof Uint8Array) || body.bytes.byteLength > maxBytes) throw new CloudError('capacity');
            result = { bytes: new Uint8Array(body.bytes), contentType:text(body.contentType,256) };
          } else { const row = object((await request(input)).data); if (row.id !== id) throw new CloudError('protocol'); result = row; }
          break;
        } catch (error) { if (!(error instanceof CloudError) || error.code !== 'unauthorized' || attempt > 0) throw error; access = undefined; }
      }
      if (!result) throw new CloudError('protocol');
      await policy(kind,id,kind === 'document-content' ? { contentType:(result as { contentType:string }).contentType } : result as Obj);
      return result;
    } catch (error) { throw error instanceof CloudError ? error : new CloudError('provider-error'); }
    finally { busy = false; }
  }
  return Object.freeze({ requisition:(id:string) => read('requisition',id) as Promise<WhoopWireResponses['getLabRequisitionById'] & Obj>, serviceRequest:(id:string) => read('service-request',id) as Promise<WhoopWireResponses['getServiceRequestById'] & Obj>, document:(id:string) => read('document',id) as Promise<WhoopWireResponses['getDocumentById'] & Obj>,
    downloadDocument:(id:string) => read('document-content',id) as Promise<{ bytes:Uint8Array; contentType:string }>, close() { closed = true; access = undefined; expires = 0; } });
}

/** Partner signing differs from consumer webhooks. No signed timestamp/event ID exists; the host must durably deduplicate/authorize before acknowledgement. */
export async function verifyWhoopPartnerWebhook(input: { readonly signingSecret:string; readonly signature:string; readonly body:Uint8Array }) {
  const secret = text(input.signingSecret), signature = input.signature;
  if (!(input.body instanceof Uint8Array) || input.body.length > 65536 || !/^[a-f0-9]{64}$/.test(signature)) throw new CloudError('forbidden');
  const body = new Uint8Array(input.body);
  if (!await verifyHmacSha256(encoder.encode(secret),body,signature)) throw new CloudError('forbidden');
  let event: Obj; try { event = object(parseCloudJson(new TextDecoder('utf-8',{ fatal:true }).decode(body),'lossless-integers')); } catch { throw new CloudError('protocol'); }
  if (!['lab_requisition.created','clinical_report_review.requested'].includes(event.event_type as string)) throw new CloudError('protocol');
  const id = uuid(text(event.resource_id,36)), digest = new Uint8Array(await crypto.subtle.digest('SHA-256',body));
  return { id:Array.from(digest,b=>b.toString(16).padStart(2,'0')).join(''), resourceId:id, eventType:event.event_type as 'lab_requisition.created'|'clinical_report_review.requested', data:event };
}
