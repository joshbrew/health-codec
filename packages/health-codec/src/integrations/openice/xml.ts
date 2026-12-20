import schema from "./schema/types.json" with { type: "json" };
import { openIceSelection } from "./config.js";
import { OpenIceError } from "./types.js";
import type { OpenIceSelection } from "./types.js";
export type IceShape = {
  kind: string;
  name?: string;
  item?: IceShape;
  max?: number;
};
export type IceDefinition = {
  kind: string;
  value?: IceShape;
  values?: readonly string[];
  extensibility?: string;
  fields?: readonly { name: string; key: boolean; type: IceShape }[];
};
function freeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) freeze(v);
    Object.freeze(value);
  }
  return value;
}
export const openIceSchema = freeze(schema) as unknown as {
  readonly definitions: Readonly<Record<string, IceDefinition>>;
  readonly topics: Readonly<Record<string, string>>;
};
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
function attrs(s: IceShape): string {
  if (s.kind === "ref")
    return `type="nonBasic" nonBasicTypeName="ice::${s.name}"`;
  if (s.kind === "sequence")
    return attrs(s.item!) + ` sequenceMaxLength="${s.max}"`;
  if (s.kind === "string" || s.kind === "wstring")
    return `type="${s.kind}" stringMaxLength="${s.max}"`;
  return `type="${({ long: "int32", float: "float32", octet: "byte", boolean: "boolean" } as Record<string, string>)[s.kind]}"`;
}
/** Pure generation of bounded,read-only Connext XML. No file includes,macros,plugins,publishers or control readers. */
export function openIceConnectorXml(input: OpenIceSelection): string {
  const c = openIceSelection(input),
    needed = new Set<string>();
  const addShape = (s: IceShape) => {
    if (s.kind === "ref") add(s.name!);
    if (s.kind === "sequence") addShape(s.item!);
  };
  const add = (name: string) => {
    if (needed.has(name)) return;
    const d = openIceSchema.definitions[name];
    if (d.kind === "alias") addShape(d.value!);
    d.fields?.forEach((f) => addShape(f.type));
    needed.add(name);
  };
  const topics = [...new Set(Object.values(c.readers).map((r) => r.topic))];
  topics.forEach((t) => add(openIceSchema.topics[t]));
  const types = [...needed]
    .map((name) => {
      const d = openIceSchema.definitions[name];
      if (d.kind === "alias")
        return `<typedef name="${name}" ${attrs(d.value!)}/>`;
      if (d.kind === "enum")
        return (
          `<enum name="${name}">` +
          d
            .values!.map((v, i) => `<enumerator name="${v}" value="${i}"/>`)
            .join("") +
          "</enum>"
        );
      const extensibility =
        name === "Time_t" && c.wireProfile === "published-xml"
          ? "nested"
          : d.extensibility;
      return (
        `<struct name="${name}"${extensibility === "nested" ? ' nested="true"' : extensibility === "default" ? "" : ` extensibility="${extensibility}"`}>` +
        d
          .fields!.map(
            (f) =>
              `<member name="${f.name}" ${attrs(f.type)}${f.key ? ' key="true"' : ""}/>`,
          )
          .join("") +
        "</struct>"
      );
    })
    .join("");
  const readers = Object.entries(c.readers)
    .map(([name, r]) => {
      const values: string[] = [];
      const param = (v: string | number) => {
        const n = values.length;
        values.push(
          typeof v === "number"
            ? String(v)
            : "'" + v.replaceAll("'", "''") + "'",
        );
        return "%" + n;
      };
      let expression: string;
      if (r.topic === "Patient") expression = "mrn = " + param(c.patientMrn!);
      else {
        const udi = param(c.uniqueDeviceIdentifier);
        expression =
          r.topic === "TimeSync"
            ? `(heartbeat_source = ${udi} OR heartbeat_recipient = ${udi})`
            : "unique_device_identifier = " + udi;
      }
      for (const [key, field] of [
        ["metricIds", "metric_id"],
        ["unitIds", "unit_id"],
        ["instanceIds", "instance_id"],
      ] as const) {
        const list = r[key];
        if (list)
          expression +=
            " AND (" +
            list.map((v) => field + " = " + param(v)).join(" OR ") +
            ")";
      }
      if (values.length > 100) throw new OpenIceError("bounds");
      return `<data_reader name="${name}" topic_ref="${r.topic}"><datareader_qos><reliability><kind>${r.reliability === "reliable" ? "RELIABLE" : "BEST_EFFORT"}_RELIABILITY_QOS</kind></reliability><durability><kind>${r.durability === "transient-local" ? "TRANSIENT_LOCAL" : "VOLATILE"}_DURABILITY_QOS</kind></durability><history><kind>KEEP_ALL_HISTORY_QOS</kind></history><resource_limits><max_samples>${c.maxCacheSamples}</max_samples><max_instances>${c.maxInstances}</max_instances><max_samples_per_instance>${c.maxCacheSamples}</max_samples_per_instance><initial_samples>1</initial_samples><initial_instances>1</initial_instances></resource_limits></datareader_qos><content_filter name="${name}Filter" kind="builtin.sql"><expression>${escape(expression)}</expression><expression_parameters>${values.map((v) => "<element>" + escape(v) + "</element>").join("")}</expression_parameters></content_filter></data_reader>`;
    })
    .join("");
  return (
    '<dds><types><module name="ice">' +
    types +
    '</module></types><domain_library name="HealthCodecDomains"><domain name="Selected" domain_id="' +
    c.domainId +
    '">' +
    [...new Set(topics.map((t) => openIceSchema.topics[t]))]
      .map((t) => `<register_type name="ice::${t}" type_ref="ice::${t}"/>`)
      .join("") +
    topics
      .map(
        (t) =>
          `<topic name="${t}" register_type_ref="ice::${openIceSchema.topics[t]}"/>`,
      )
      .join("") +
    '</domain></domain_library><domain_participant_library name="HealthCodec"><domain_participant name="Reader" domain_ref="HealthCodecDomains::Selected"><participant_qos><discovery><initial_peers>' +
    c.peers!.map((ip) => "<element>udpv4://" + ip + "</element>").join("") +
    "</initial_peers><multicast_receive_addresses/><accept_unknown_peers>false</accept_unknown_peers></discovery><transport_builtin><mask>UDPv4</mask></transport_builtin><property><value><element><name>dds.transport.UDPv4.builtin.parent.allow_interfaces</name><value>" +
    c.interfaces!.join(",") +
    '</value></element></value></property></participant_qos><subscriber name="Selected"><subscriber_qos><partition><name>' +
    c.partitions.map((v) => "<element>" + escape(v) + "</element>").join("") +
    "</name></partition></subscriber_qos>" +
    readers +
    "</subscriber></domain_participant></domain_participant_library></dds>"
  );
}
