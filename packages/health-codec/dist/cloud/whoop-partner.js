// src/integrations/whoop/cloud/whoop-partner.ts
import { CloudError, parseCloudJson, verifyHmacSha256 } from "./helpers.js";
var base = "https://api.prod.whoop.com/developer/v2/partner";
var encoder = new TextEncoder();
var object = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new CloudError("protocol");
  return value;
};
var text = (value, max = 16384) => {
  if (typeof value !== "string" || !value.length || value.length > max || /[\x00-\x1f\x7f]/.test(value)) throw new CloudError("invalid-input");
  return value;
};
var uuid = (value) => {
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)) throw new CloudError("invalid-input");
  return value.toLowerCase();
};
function createWhoopPartnerReadClient(options) {
  const clientId = text(options.clientId), secret = text(options.clientSecret), request = options.request, bytesRequest = options.requestBytes, authorize = options.authorize, clock = options.clock ?? Date.now;
  const maxBytes = options.maxDocumentBytes ?? 8388608;
  if (typeof request !== "function" || typeof authorize !== "function" || typeof clock !== "function" || !Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 33554432 || bytesRequest !== void 0 && typeof bytesRequest !== "function") throw new CloudError("invalid-input");
  let access, expires = 0, busy = false, closed = false;
  const open = () => {
    if (closed) throw new CloudError("closed");
  };
  const policy = async (kind, id, resource) => {
    open();
    try {
      await authorize({ kind, id, ...resource === void 0 ? {} : { resource: structuredClone(resource) } });
    } catch {
      throw new CloudError("forbidden");
    }
    open();
  };
  async function token() {
    open();
    const now = clock();
    if (!Number.isSafeInteger(now) || now < 0) throw new CloudError("invalid-input");
    if (access && expires > now + 3e4) return access;
    const row = object((await request({ url: `${base}/token`, method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ grant_type: "client_credentials", client_id: clientId, client_secret: secret, scope: "whoop-partner/token" }) })).data);
    if (typeof row.token_type !== "string" || row.token_type.toLowerCase() !== "bearer" || !Number.isSafeInteger(row.expires_in) || row.expires_in < 1 || row.expires_in > 31536e3) throw new CloudError("protocol");
    open();
    access = text(row.access_token);
    expires = now + row.expires_in * 1e3;
    return access;
  }
  async function read(kind, input) {
    open();
    if (busy) throw new CloudError("capacity");
    const id = uuid(input);
    if (kind === "document-content" && !bytesRequest) throw new CloudError("invalid-input");
    busy = true;
    try {
      await policy(kind, id);
      const path = kind === "document-content" ? `document/${id}/content` : `${kind}/${id}`;
      let result;
      for (let attempt = 0; attempt < 2; attempt++) {
        const bearer = await token();
        try {
          const input2 = { url: `${base}/${path}`, headers: { authorization: `Bearer ${bearer}` }, numericMode: "lossless-integers" };
          if (kind === "document-content") {
            const body = await bytesRequest({ ...input2, maxResponseBytes: maxBytes });
            open();
            if (!(body.bytes instanceof Uint8Array) || body.bytes.byteLength > maxBytes) throw new CloudError("capacity");
            result = { bytes: new Uint8Array(body.bytes), contentType: text(body.contentType, 256) };
          } else {
            const row = object((await request(input2)).data);
            if (row.id !== id) throw new CloudError("protocol");
            result = row;
          }
          break;
        } catch (error) {
          if (!(error instanceof CloudError) || error.code !== "unauthorized" || attempt > 0) throw error;
          access = void 0;
        }
      }
      if (!result) throw new CloudError("protocol");
      await policy(kind, id, kind === "document-content" ? { contentType: result.contentType } : result);
      return result;
    } catch (error) {
      throw error instanceof CloudError ? error : new CloudError("provider-error");
    } finally {
      busy = false;
    }
  }
  return Object.freeze({
    requisition: (id) => read("requisition", id),
    serviceRequest: (id) => read("service-request", id),
    document: (id) => read("document", id),
    downloadDocument: (id) => read("document-content", id),
    close() {
      closed = true;
      access = void 0;
      expires = 0;
    }
  });
}
async function verifyWhoopPartnerWebhook(input) {
  const secret = text(input.signingSecret), signature = input.signature;
  if (!(input.body instanceof Uint8Array) || input.body.length > 65536 || !/^[a-f0-9]{64}$/.test(signature)) throw new CloudError("forbidden");
  const body = new Uint8Array(input.body);
  if (!await verifyHmacSha256(encoder.encode(secret), body, signature)) throw new CloudError("forbidden");
  let event;
  try {
    event = object(parseCloudJson(new TextDecoder("utf-8", { fatal: true }).decode(body), "lossless-integers"));
  } catch {
    throw new CloudError("protocol");
  }
  if (!["lab_requisition.created", "clinical_report_review.requested"].includes(event.event_type)) throw new CloudError("protocol");
  const id = uuid(text(event.resource_id, 36)), digest = new Uint8Array(await crypto.subtle.digest("SHA-256", body));
  return { id: Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join(""), resourceId: id, eventType: event.event_type, data: event };
}
export {
  createWhoopPartnerReadClient,
  verifyWhoopPartnerWebhook
};
