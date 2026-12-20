import { CloudError } from "../../../cloud/helpers.js";
import { hwText, hwObject, huaweiHealthOrigin } from "./client.js";
import type { HuaweiClientOptions } from "./client.js";
import type { HuaweiEventType } from "./models.js";
import type { HuaweiSubscriptionResult } from "./requests.js";
import type { CloudResponse } from "../../../cloud/types.js";
/** Explicit enterprise subscription lifecycle, separate from the read client. Requires vendor registration, a verified callback, user consent and matching approved scopes. It never writes health measurements. */
export function createHuaweiSubscriptions(options: HuaweiClientOptions) {
  const token = hwText(options.accessToken, 16384),
    clientId = hwText(options.clientId, 128),
    version = hwText(options.appVersion, 128);
  if (
    typeof options.request !== "function" ||
    /\s/.test(token + clientId + version)
  )
    throw new CloudError("invalid-input");
  const headers = {
    authorization: "Bearer " + token,
    "content-type": "application/json",
    "x-client-id": clientId,
    "x-version": version,
  };
  return Object.freeze({
    async register(input: {
      readonly subscriberId: string;
      readonly eventTypes: readonly HuaweiEventType[];
    }): Promise<CloudResponse<HuaweiSubscriptionResult>> {
      if (options.signal?.aborted) throw new CloudError("closed");
      const subscriberId = hwText(input.subscriberId, 1000);
      if (
        !Array.isArray(input.eventTypes) ||
        !input.eventTypes.length ||
        input.eventTypes.length > 128
      )
        throw new CloudError("invalid-input");
      const events = input.eventTypes.map((e) => {
        const type = hwText(e.type, 128),
          subType = hwText(e.subType, 128),
          eventType = hwText(e.eventType, 400);
        if (
          !/^[A-Z_]+$/.test(type) ||
          !/^[A-Z_]+$/.test(subType) ||
          (eventType !== type + "$" + subType &&
            !eventType.startsWith(type + "$" + subType + "$"))
        )
          throw new CloudError("invalid-input");
        return {
          type,
          subType,
          eventType,
          ...(e.goalInfo === undefined ? {} : { goalInfo: e.goalInfo }),
        };
      });
      const r = await options.request({
        url: huaweiHealthOrigin + "/healthkit/v2/subscriptions",
        method: "POST",
        headers,
        body: JSON.stringify({ subscriberId, eventTypes: events }),
        numericMode: "lossless-integers",
      });
      if (options.signal?.aborted) throw new CloudError("closed");
      const rows = Array.isArray(r.data)
        ? r.data
        : hwObject(r.data).subscriptions;
      if (!Array.isArray(rows) || rows.length > 128)
        throw new CloudError("protocol");
      return r as unknown as CloudResponse<HuaweiSubscriptionResult>;
    },
    async remove(subscriptionId: string) {
      if (options.signal?.aborted) throw new CloudError("closed");
      const id = hwText(subscriptionId, 1000);
      if (id === "." || id === "..") throw new CloudError("invalid-input");
      const r = await options.request({
        url:
          huaweiHealthOrigin +
          "/healthkit/v2/subscriptions/" +
          encodeURIComponent(id),
        method: "DELETE",
        headers,
        allowEmptyResponse: true,
      });
      if (options.signal?.aborted) throw new CloudError("closed");
      return r;
    },
  });
}
