import { callbackDevice } from "../../../api/callback.js";
import type { CallbackDeviceDefinition } from "../../../api/callback.js";
import { healthAction } from "../../../api/index.js";
import type {
  HealthOperationContext,
  HealthSetupResult,
} from "../../../api/types.js";
import { createSource } from "../../../core/index.js";
import { CloudError } from "../../../cloud/helpers.js";
import { fields, text, int } from "./common.js";
import { decodeAirthingsPublisher } from "./push-codec.js";
import type {
  AirthingsPublisherKind,
  AirthingsPublisherReading,
  AirthingsPublisherMessage,
  AirthingsPushSample,
  AirthingsPushQuantity,
} from "./push-types.js";
export interface AirthingsMqttPacket {
  readonly qos?: number;
  readonly retain?: boolean;
  readonly dup?: boolean;
}
export type AirthingsMqttMessage = (
  topic: string,
  payload: Uint8Array,
  packet: AirthingsMqttPacket,
) => void;
/** Structural MQTT.js-compatible surface. Install/select a client only in the app that uses MQTT. */
export interface AirthingsMqttClient {
  readonly connected: boolean;
  subscribe(
    topics: string[],
    options: { qos: 0 },
    callback: (
      error?: Error | null,
      grants?: readonly { topic: string; qos: number }[],
    ) => void,
  ): unknown;
  unsubscribe(
    topics: string[],
    callback: (error?: Error | null) => void,
  ): unknown;
  on(event: "message", listener: AirthingsMqttMessage): unknown;
  on(event: "close", listener: () => void): unknown;
  on(event: "error", listener: (error: Error) => void): unknown;
  removeListener(event: "message", listener: AirthingsMqttMessage): unknown;
  removeListener(event: "close", listener: () => void): unknown;
  removeListener(event: "error", listener: (error: Error) => void): unknown;
}
export interface AirthingsPublisherOptions<
  K extends AirthingsPublisherKind,
  C extends AirthingsMqttClient,
> {
  readonly kind: K;
  readonly client: C;
  readonly accountId: string;
  readonly locationId: string;
  readonly serialNumber: string;
  readonly targetUserId: string;
  readonly connectionId: string;
  /** Native template,default account/location/serial/message_type. Exact subscriptions,never wildcard ownership. */
  readonly topicTemplate?: string;
  readonly clock?: () => number;
  readonly operationTimeoutMs?: number;
  readonly closeTimeoutMs?: number;
  /** Retained snapshots are skipped by default. Opt-in retains packet.retain;it does not assert fresh acquisition. */
  readonly allowRetained?: boolean;
  readonly maxBufferedReadings?: number;
  readonly maxBufferedBytes?: number;
}
export interface AirthingsPublisherClose {
  readonly forced: boolean;
}
export interface AirthingsPublisherConnection<C extends AirthingsMqttClient> {
  readonly client: C;
  readonly closed: boolean;
  readonly topic: string;
  readonly closeResult: AirthingsPublisherClose | undefined;
  stats(): { readonly notifications: number; readonly ignoredRetained: number };
  /** Detach before unsubscribe. Never ends the shared client. Unsettled native work keeps its exact-topic lease. */
  close(): Promise<AirthingsPublisherClose>;
}
type Route<K extends AirthingsPublisherKind, V> = {
  readonly select: (r: AirthingsPublisherReading<K>) => V;
};
export type AirthingsPublisherRoutes<K extends AirthingsPublisherKind> = {
  readonly events: Route<K, AirthingsPublisherMessage<K>>;
} & (K extends "sample"
  ? {
      readonly temperature: Route<K, AirthingsPushQuantity>;
      readonly pressure: Route<K, AirthingsPushQuantity>;
    }
  : { readonly profile: Route<K, AirthingsPublisherMessage<K>> });
export type AirthingsPublisherDefinition<
  K extends AirthingsPublisherKind,
  C extends AirthingsMqttClient,
> = Omit<
  CallbackDeviceDefinition<
    Record<string, never>,
    AirthingsPublisherConnection<C>,
    AirthingsPublisherReading<K>,
    AirthingsPublisherRoutes<K>
  >,
  "setup" | "api"
> & {
  readonly setup: (
    input: Record<string, never>,
    context: HealthOperationContext,
  ) => Promise<HealthSetupResult<AirthingsPublisherConnection<C>>>;
  readonly api: CallbackDeviceDefinition<
    Record<string, never>,
    AirthingsPublisherConnection<C>,
    AirthingsPublisherReading<K>,
    AirthingsPublisherRoutes<K>
  >["api"] & { readonly lastCloseResult: AirthingsPublisherClose | undefined };
};
const owners = new WeakMap<object, Map<string, object>>();
/** Resolve one publisher topic;labels are routing fences,not authentication of the broker's publisher. */
export function airthingsPublisherTopic(input: {
  readonly accountId: string;
  readonly locationId: string;
  readonly serialNumber: string;
  readonly kind: AirthingsPublisherKind;
  readonly topicTemplate?: string;
}): string {
  const o = fields(input, [
      "accountId",
      "locationId",
      "serialNumber",
      "kind",
      "topicTemplate",
    ]),
    values: Record<string, string> = {};
  for (const k of ["accountId", "locationId", "serialNumber"]) {
    const v = text(o[k], 128);
    if (!/^[A-Za-z0-9_-]+$/.test(v)) throw new CloudError("invalid-input");
    values[k] = v;
  }
  if (o.kind !== "sample" && o.kind !== "metadata")
    throw new CloudError("invalid-input");
  const template = text(
    o.topicTemplate ??
      "${account_id}/${location_id}/${serial_number}/${message_type}",
    512,
  );
  if (!template.includes("${serial_number}"))
    throw new CloudError("invalid-input");
  const variables: Record<string, string> = {
    account_id: values.accountId,
    location_id: values.locationId,
    serial_number: values.serialNumber,
    message_type: o.kind as string,
  };
  const topic = template.replace(/\$\{([^}]+)\}/g, (_m, k: string) => {
    if (!Object.hasOwn(variables, k)) throw new CloudError("invalid-input");
    return variables[k];
  });
  if (!/^[A-Za-z0-9_\/-]+$/.test(topic) || topic.length > 1024)
    throw new CloudError("invalid-input");
  return topic;
}
/** One selected current Publisher stream. Broker TLS/authentication and publishing ACLs belong to the explicitly supplied host client. */
export function airthingsPublisherDevice<
  const K extends AirthingsPublisherKind,
  C extends AirthingsMqttClient,
>(input: AirthingsPublisherOptions<K, C>): AirthingsPublisherDefinition<K, C> {
  const o = fields(input, [
      "kind",
      "client",
      "accountId",
      "locationId",
      "serialNumber",
      "targetUserId",
      "connectionId",
      "topicTemplate",
      "clock",
      "operationTimeoutMs",
      "closeTimeoutMs",
      "allowRetained",
      "maxBufferedReadings",
      "maxBufferedBytes",
    ]),
    kind = o.kind as K,
    client = o.client as C,
    topic = airthingsPublisherTopic({
      kind,
      accountId: o.accountId as string,
      locationId: o.locationId as string,
      serialNumber: o.serialNumber as string,
      ...(o.topicTemplate === undefined
        ? {}
        : { topicTemplate: o.topicTemplate as string }),
    }),
    serial = text(o.serialNumber, 128),
    source = createSource({
      targetUserId: o.targetUserId as string,
      connectionId: o.connectionId as string,
      deviceId: serial,
      transport: "mqtt",
    }),
    timeout = int(o.operationTimeoutMs ?? 10000, 1, 60000),
    closeTimeout = int(o.closeTimeoutMs ?? 2000, 1, 10000),
    clock = (o.clock ?? Date.now) as () => number;
  if (
    !client ||
    typeof client !== "object" ||
    ["on", "removeListener", "subscribe", "unsubscribe"].some(
      (k) =>
        typeof (client as unknown as Record<string, unknown>)[k] !== "function",
    ) ||
    typeof clock !== "function" ||
    (o.allowRetained !== undefined && typeof o.allowRetained !== "boolean")
  )
    throw new CloudError("invalid-input");
  let lastCloseResult: AirthingsPublisherClose | undefined;
  const events = { select: (r: AirthingsPublisherReading<K>) => r.message };
  const quantity =
    (field: "temp" | "pressure") =>
    (r: AirthingsPublisherReading<K>): AirthingsPushQuantity => {
      const m = r.message as AirthingsPushSample;
      return {
        present: Object.hasOwn(m, field),
        value: m[field],
        unit: m.sensorUnits?.[field],
        recorded: m.recorded,
      };
    };
  const routes = {
    events,
    ...(kind === "sample"
      ? {
          temperature: { select: quantity("temp") },
          pressure: { select: quantity("pressure") },
        }
      : { profile: events }),
  } as unknown as AirthingsPublisherRoutes<K>;
  const base = callbackDevice<
    Record<string, never>,
    AirthingsPublisherConnection<C>,
    AirthingsPublisherReading<K>,
    AirthingsPublisherRoutes<K>
  >({
    id: "airthings-publisher-" + kind,
    transport: "mqtt",
    routes,
    maxBufferedReadings: o.maxBufferedReadings as number | undefined,
    maxBufferedBytes: o.maxBufferedBytes as number | undefined,
    retainedBytes: (r) => r.retainedBytes + r.topic.length * 2,
    bufferWhileIdle: true,
    async connect(_input, callbacks, signal) {
      lastCloseResult = undefined;
      let leases = owners.get(client);
      if (!leases) {
        leases = new Map();
        owners.set(client, leases);
      }
      if (leases.has(topic)) throw new CloudError("forbidden");
      const lease = {};
      leases.set(topic, lease);
      let closed = false,
        notifications = 0,
        ignoredRetained = 0,
        sequence = 0,
        result: AirthingsPublisherClose | undefined,
        closing: Promise<AirthingsPublisherClose> | undefined,
        subscribed = false,
        detached = true;
      let settle!: (
        error?: Error | null,
        grants?: readonly { topic: string; qos: number }[],
      ) => void;
      const subscription = new Promise<void>((resolve, reject) => {
        settle = (e, grants) => {
          if (e) reject(new CloudError("provider-error"));
          else if (
            !grants ||
            grants.length !== 1 ||
            grants[0].topic !== topic ||
            grants[0].qos !== 0
          )
            reject(new CloudError("protocol"));
          else resolve();
        };
      });
      void subscription.catch(() => {});
      const cancelWaits = new Set<() => void>();
      const bounded = <T>(p: Promise<T>) =>
        new Promise<T>((resolve, reject) => {
          let done = false;
          const finish = (error?: CloudError, value?: T) => {
              if (done) return;
              done = true;
              clearTimeout(timer);
              cancelWaits.delete(cancel);
              error ? reject(error) : resolve(value as T);
            },
            cancel = () => finish(new CloudError("closed")),
            timer = setTimeout(() => {
              finish(new CloudError("deadline"));
              void close();
            }, timeout);
          cancelWaits.add(cancel);
          p.then(
            (v) => finish(undefined, v),
            (e) =>
              finish(
                e instanceof CloudError ? e : new CloudError("provider-error"),
              ),
          );
          if (closed) cancel();
        });
      const release = () => {
        if (detached && leases!.get(topic) === lease) leases!.delete(topic);
      };
      const fail = () => {
        void close();
        callbacks.fail(new CloudError("closed"));
      };
      const onMessage: AirthingsMqttMessage = (received, payload, packet) => {
        if (closed || received !== topic) return;
        notifications++;
        if (packet?.retain && !o.allowRetained) {
          ignoredRetained++;
          return;
        }
        try {
          if (packet?.qos !== 0) throw new CloudError("protocol");
          const decoded = decodeAirthingsPublisher(kind, payload);
          if (decoded.message.serialNumber !== serial)
            throw new CloudError("forbidden");
          const time = clock();
          if (!Number.isFinite(time)) throw new CloudError("invalid-input");
          void callbacks
            .push({
              ...decoded,
              kind,
              topic,
              source,
              receivedTimeMs: time,
              sequence: sequence++,
              packet: { qos: 0, retain: !!packet.retain, dup: !!packet.dup },
            })
            .catch(fail);
        } catch {
          fail();
        }
      };
      const onError = (_error: Error) => fail(),
        onClose = () => fail(),
        abort = () => {
          void close();
        };
      function close(): Promise<AirthingsPublisherClose> {
        if (closing) return closing;
        closed = true;
        signal.removeEventListener("abort", abort);
        for (const cancel of [...cancelWaits]) cancel();
        for (const [event, fn] of [
          ["message", onMessage],
          ["close", onClose],
          ["error", onError],
        ] as const)
          try {
            client.removeListener(
              event as "message",
              fn as AirthingsMqttMessage,
            );
          } catch {
            detached = false;
          }
        const cleanup = (
          subscribed ? subscription.catch(() => {}) : Promise.resolve()
        ).then(
          () =>
            new Promise<void>((resolve) => {
              if (!subscribed) {
                release();
                resolve();
                return;
              }
              try {
                client.unsubscribe([topic], (error) => {
                  if (!error) {
                    release();
                    resolve();
                  } else resolve();
                });
              } catch {
                resolve();
              }
            }),
        );
        closing = new Promise((resolve) => {
          let done = false;
          const finish = (forced: boolean) => {
              if (done) return;
              done = true;
              clearTimeout(timer);
              result = Object.freeze({ forced });
              lastCloseResult = result;
              resolve(result);
            },
            timer = setTimeout(() => finish(true), closeTimeout);
          cleanup.then(
            () => finish(!detached || leases!.get(topic) === lease),
            () => finish(true),
          );
        });
        return closing;
      }
      try {
        if (signal.aborted || !client.connected) throw new CloudError("closed");
        client.on("message", onMessage);
        client.on("close", onClose);
        client.on("error", onError);
        signal.addEventListener("abort", abort, { once: true });
        subscribed = true;
        try {
          client.subscribe([topic], { qos: 0 }, settle);
        } catch {
          settle(new Error());
        }
        await bounded(subscription);
        if (closed) throw new CloudError("closed");
        return Object.freeze({
          client,
          topic,
          get closed() {
            return closed;
          },
          get closeResult() {
            return result;
          },
          stats: () => ({ notifications, ignoredRetained }),
          close,
        });
      } catch (e) {
        const closeResult = await close(),
          error =
            e instanceof CloudError ? e : new CloudError("provider-error");
        Object.defineProperty(error, "closeResult", { value: closeResult });
        throw error;
      }
    },
  });
  return Object.freeze({
    ...base,
    api: Object.freeze({
      ...base.api,
      get lastCloseResult() {
        return lastCloseResult;
      },
    }),
    async setup(input: Record<string, never>, context: HealthOperationContext) {
      fields(input, []);
      if (!client.connected)
        return healthAction({
          kind: "bridge",
          description:
            "Connect an explicitly selected MQTT client to your broker,configure current Airthings MQTT Publisher with matching account/location/device topic and units,and restrict publishing ACLs to its authorized principal. Browser hosts need a broker WebSocket endpoint;Node may use MQTT/TLS. The retired Airthings-hosted broker is not used.",
        });
      return base.setup(input, context);
    },
  }) as AirthingsPublisherDefinition<K, C>;
}
