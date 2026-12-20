import { createSource } from "../../core/index.js";
import { HomeAssistantRestError as E } from "./rest-types.js";
import type {
  HomeAssistantRestOptions,
  HomeAssistantRestClient,
  HomeAssistantHistoryQuery,
  HomeAssistantHistoryRow,
  HomeAssistantHistoryState,
  HomeAssistantLogbookQuery,
  HomeAssistantLogbookEntry,
} from "./rest-types.js";
import { createHomeAssistantHttp, httpKeys } from "./rest-http.js";
import {
  fields,
  text,
  selection,
  entityId,
  object,
  range,
  state,
  config,
  services,
} from "./rest-validation.js";
/** Selected REST reads,independent of WebSocket. No request,poller,backend,cache or token refresh starts at construction. */
export function createHomeAssistantRestClient<
  F extends typeof fetch = typeof fetch,
>(input: HomeAssistantRestOptions<F>): HomeAssistantRestClient<F> {
  const o = fields(input, [
      ...httpKeys,
      "accessToken",
      "targetUserId",
      "connectionId",
      "entityIds",
      "allowContextLogbook",
    ]),
    ids = selection(o.entityIds),
    allowed = new Set(ids),
    token = o.accessToken as HomeAssistantRestOptions["accessToken"];
  if (typeof token !== "function") text(token, 16384);
  if (
    o.allowContextLogbook !== undefined &&
    typeof o.allowContextLogbook !== "boolean"
  )
    throw new E("input");
  const source = createSource({
      targetUserId: text(o.targetUserId),
      connectionId: text(o.connectionId),
      deviceId: "home-assistant",
      transport: "http",
    }),
    http = createHomeAssistantHttp(
      Object.fromEntries(
        httpKeys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]),
      ) as unknown as HomeAssistantRestOptions<F>,
    );
  const read = <T>(
    path: string,
    validate: (value: unknown) => unknown,
    input: unknown = {},
  ) => {
    const q = fields(input, ["signal"]);
    return http
      .request<T>(path, validate, {
        token,
        signal: q.signal as AbortSignal | undefined,
      })
      .then((r) =>
        Object.freeze({
          data: r.data,
          raw: Object.freeze({ ...r.raw, source }),
        }),
      );
  };
  const expect = (test: boolean) => {
    if (!test) throw new E("protocol");
  };
  return Object.freeze({
    fetch: http.fetch,
    source,
    get closed() {
      return http.closed;
    },
    get closeResult() {
      return http.closeResult;
    },
    close: http.close,
    status: (q = {}) =>
      read("/api/", (v) => expect(typeof object(v).message === "string"), q),
    getConfig: (q = {}) => read("/api/config", config, q),
    coreState: (q = {}) =>
      read(
        "/api/core/state",
        (v) => {
          const a = object(v),
            r = object(a.recorder_state);
          expect(
            typeof a.state === "string" &&
              typeof r.migration_in_progress === "boolean" &&
              typeof r.migration_is_live === "boolean",
          );
        },
        q,
      ),
    components: (q = {}) =>
      read(
        "/api/components",
        (v) =>
          expect(Array.isArray(v) && v.every((x) => typeof x === "string")),
        q,
      ),
    getStates: (q = {}) =>
      read(
        "/api/states",
        (v) => {
          expect(Array.isArray(v));
          for (const row of v as unknown[]) state(row);
        },
        q,
      ),
    getState(id: string, q = {}) {
      entityId(id);
      if (!allowed.has(id)) throw new E("input");
      return read(
        "/api/states/" + encodeURIComponent(id),
        (v) => expect(state(v).entity_id === id),
        q,
      );
    },
    getServices: (q = {}) => read("/api/services", services, q),
    events: (q = {}) =>
      read(
        "/api/events",
        (v) => {
          expect(Array.isArray(v));
          for (const row of v as unknown[]) {
            const e = object(row);
            expect(
              typeof e.event === "string" &&
                Number.isSafeInteger(e.listener_count) &&
                (e.listener_count as number) >= 0,
            );
          }
        },
        q,
      ),
    history<const M extends boolean = false>(
      query: HomeAssistantHistoryQuery<M>,
    ) {
      const q = fields(query, [
          "start",
          "end",
          "entityIds",
          "minimalResponse",
          "noAttributes",
          "significantChangesOnly",
          "skipInitialState",
          "signal",
        ]),
        r = range(q.start, q.end),
        selected = selection(q.entityIds ?? ids, allowed),
        queryIds = new Set(selected),
        params = new URLSearchParams({
          filter_entity_id: selected.join(","),
          end_time: r.end,
        });
      for (const [k, native] of [
        ["minimalResponse", "minimal_response"],
        ["noAttributes", "no_attributes"],
        ["skipInitialState", "skip_initial_state"],
      ] as const) {
        if (q[k] !== undefined && typeof q[k] !== "boolean")
          throw new E("input");
        if (q[k] === true) params.set(native, "");
      }
      if (q.significantChangesOnly !== undefined) {
        if (typeof q.significantChangesOnly !== "boolean") throw new E("input");
        params.set(
          "significant_changes_only",
          q.significantChangesOnly ? "1" : "0",
        );
      }
      return read<readonly (readonly HomeAssistantHistoryRow<M>[])[]>(
        "/api/history/period/" + encodeURIComponent(r.start) + "?" + params,
        (v) => {
          expect(Array.isArray(v));
          const groups = new Set<string>();
          for (const group of v as unknown[]) {
            expect(Array.isArray(group));
            let id: string | undefined;
            for (const raw of group as unknown[]) {
              const row = state(raw, true);
              if (row.entity_id !== undefined) {
                expect(queryIds.has(row.entity_id as string));
                if (id === undefined) id = row.entity_id as string;
                else expect(id === row.entity_id);
              } else expect(q.minimalResponse === true && id !== undefined);
            }
            if (id !== undefined) {
              expect(!groups.has(id));
              groups.add(id);
            } else expect((group as unknown[]).length === 0);
          }
        },
        { signal: q.signal },
      );
    },
    logbook(query: HomeAssistantLogbookQuery) {
      const q = fields(query, [
          "start",
          "end",
          "entityIds",
          "contextId",
          "signal",
        ]),
        r = range(q.start, q.end),
        params = new URLSearchParams({ end_time: r.end });
      let selected: ReadonlySet<string> | undefined;
      if (q.contextId !== undefined) {
        if (q.entityIds !== undefined || o.allowContextLogbook !== true)
          throw new E("input");
        params.set("context_id", text(q.contextId, 128));
      } else {
        const chosen = selection(q.entityIds ?? ids, allowed);
        selected = new Set(chosen);
        params.set("entity", chosen.join(","));
      }
      return read<readonly HomeAssistantLogbookEntry[]>(
        "/api/logbook/" + encodeURIComponent(r.start) + "?" + params,
        (v) => {
          expect(Array.isArray(v));
          for (const raw of v as unknown[]) {
            const row = object(raw);
            expect(typeof row.when === "string");
            for (const k of [
              "entity_id",
              "name",
              "domain",
              "state",
              "context_user_id",
              "context_entity_id",
              "context_entity_id_name",
              "context_domain",
              "context_state",
              "context_name",
            ])
              expect(
                row[k] === undefined ||
                  row[k] === null ||
                  typeof row[k] === "string",
              );
            for (const k of [
              "icon",
              "context_event_type",
              "context_source",
              "context_service",
            ])
              expect(row[k] === undefined || typeof row[k] === "string");
            if (row.attributes !== undefined) object(row.attributes);
            if (selected && typeof row.entity_id === "string")
              expect(selected.has(row.entity_id));
          }
        },
        { signal: q.signal },
      );
    },
  }) as HomeAssistantRestClient<F>;
}
