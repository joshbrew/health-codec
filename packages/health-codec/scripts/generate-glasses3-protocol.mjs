/** Development-only: extract factual wire signatures from an explicit pinned vendor API snapshot.
 * No SDK code,prose help,sample serials/UUIDs or observed children are copied into generated artifacts. */
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const input = process.argv[2];
if (!input) throw Error("Pass the pinned2.2.4 JSON source path");
const text = await readFile(input, "utf8"),
  normalized = text.replace(/\r\n/g, "\n").trimEnd() + "\n",
  actual = createHash("sha1")
    .update("blob " + Buffer.byteLength(normalized) + "\0")
    .update(normalized)
    .digest("hex");
// The connector source can omit a final newline; accept only exact Git blob alternatives.
const blobOf = (s) =>
    createHash("sha1")
      .update("blob " + Buffer.byteLength(s) + "\0")
      .update(s)
      .digest("hex"),
  expected = "1bc6b9acacd87892c26157a9668a2c2cbe70be03";
if (actual !== expected && blobOf(normalized.slice(0, -1)) !== expected)
  throw Error("Unrecognized Glasses3 source snapshot");
const source = JSON.parse(text),
  rows = [],
  objects = Object.keys(source).filter(
    (p) =>
      !p
        .split("/")
        .some((s) => s && !s.startsWith("<") && /^[a-f0-9]{8}-/.test(s)),
  );
for (const path of objects)
  for (const [kind, key] of [
    ["property", "properties"],
    ["action", "actions"],
    ["signal", "signals"],
  ])
    for (const [name, v] of Object.entries(source[path][key] ?? {}))
      rows.push({
        path:
          path +
          (kind === "property" ? "." : kind === "action" ? "!" : ":") +
          name,
        kind,
        ...(kind === "property"
          ? {
              type: v.type,
              writable: v.mode === "rw",
              ...(v.type === "enum" ? { values: v.range } : {}),
              nullable: /\bnull\b/i.test(v.help),
            }
          : kind === "action"
            ? { args: v.args, result: v.return }
            : { args: v.args }),
      });
const root = new URL("../src/integrations/tobii-glasses3/", import.meta.url);
await writeFile(
  new URL("protocol.ts", root),
  '/** Independently extracted factual2.2.4 signatures. No vendor implementation/help/observed device IDs. */\nfunction freeze<T>(value:T):T { if(value && typeof value === "object") { for(const child of Object.values(value)) freeze(child); Object.freeze(value); } return value; }\nexport const glasses3Objects = freeze(' +
    JSON.stringify(objects, null, 2) +
    " as const);\nexport const glasses3Protocol = freeze(" +
    JSON.stringify(rows, null, 2) +
    " as const);\n",
);
const key = (p) =>
  p.includes("<")
    ? "[path: `" +
      p
        .replaceAll("<UUID>", "${string}")
        .replaceAll("<SerialNumber>", "${string}") +
      "`]"
    : JSON.stringify(p);
const value = (t) =>
  t === null
    ? "null"
    : ({
        string: "string",
        bytes: "string",
        boolean: "boolean",
        int: "number",
        real: "number",
        enum: "string",
        array: "readonly Glasses3Json[]",
        object: "Glasses3JsonObject",
      }[t] ?? "Glasses3Json");
const specialProperty = {
  "/rudimentary.gaze-sample": 'Glasses3Sample<"gaze", Glasses3GazeData>',
  "/rudimentary.imu-sample": 'Glasses3Sample<"imu", Glasses3ImuData>',
  "/rudimentary.event-sample": 'Glasses3Sample<"event", Glasses3EventData>',
  "/rudimentary.sync-port-sample":
    'Glasses3Sample<"syncport", Glasses3SyncData>',
};
const specialSignal = {
  "/rudimentary:gaze": "readonly [timestamp: number, data: Glasses3GazeData]",
  "/rudimentary:imu": "readonly [timestamp: number, data: Glasses3ImuData]",
  "/rudimentary:event": "readonly [timestamp: number, data: Glasses3EventData]",
  "/rudimentary:sync-port":
    "readonly [timestamp: number, data: Glasses3SyncData]",
  "/rudimentary:scene": "readonly [timestamp: number, jpegBase64: string]",
};
const notes = {
  "/system.recording-unit-serial":
    "Exact reported serial;null means not detected. This is not authenticated hardware identity.",
  "/system.version":
    "Reported recording-unit firmware version. No implicit firmware migration.",
  "/settings.gaze-frequency":
    "Configured gaze frequency;not proof of rudimentary signal emission rate.",
  "/rudimentary!keepalive":
    "Explicitly enables rudimentary emission for6seconds;common readers renew at5seconds while active.",
  "/recordings/<UUID>.gaze-samples":
    "Original count;-1 means unavailable. Unsafe64-bit JSON integers fail visibly instead of rounding.",
  "/recordings/<UUID>.valid-gaze-samples":
    "Original count;-1 means unavailable. No sentinel normalization.",
  "/recordings/<UUID>!meta-insert":
    "Native Base64 metadata string;null removes the key. No automatic deletion.",
  "/rudimentary:scene":
    "Explicit downscaled Base64 JPEG stream. Never subscribed by common sensor getters.",
  "/rudimentary:gaze":
    "Native gaze object and device seconds;missing/null fields retain tracking-invalid meaning. No UTC conversion.",
  "/rudimentary:imu":
    "Native axes and device seconds;no coordinate rotation or unit conversion.",
};
const prop = (r) =>
  specialProperty[r.path] ??
  (r.type === "enum" && r.values?.every((v) => typeof v === "string")
    ? "Glasses3OpenEnum<" + r.values.map(JSON.stringify).join(" | ") + ">"
    : value(r.type));
let out =
  '/** Generated factual API signatures with original JSDoc;full source audit in docs/motion/TOBII-GLASSES3.md. */\nimport type {Glasses3Json,Glasses3JsonObject,Glasses3GazeData,Glasses3ImuData,Glasses3EventData,Glasses3SyncData,Glasses3Sample} from "./types.js";\nexport type Glasses3OpenEnum<T extends string> = T | (string & {});\n';
for (const [name, kind] of [
  ["Glasses3Properties", "property"],
  ["Glasses3Actions", "action"],
  ["Glasses3Signals", "signal"],
]) {
  out += "export interface " + name + " {\n";
  for (const r of rows.filter((r) => r.kind === kind)) {
    out +=
      "/** " +
      (notes[r.path] ??
        "Native " +
          kind +
          " " +
          r.path +
          ". Source-specific values remain unchanged;unsupported firmware fails explicitly.") +
      " */\nreadonly " +
      key(r.path) +
      ": ";
    if (kind === "property") out += prop(r) + (r.nullable ? " | null" : "");
    if (kind === "action")
      out +=
        "{readonly args: readonly [" +
        r.args
          .map(
            (t, i) =>
              "arg" +
              i +
              ": " +
              value(t) +
              (r.path.endsWith("!meta-insert") && i === 1 ? " | null" : ""),
          )
          .join(", ") +
        "]; readonly result: " +
        (r.path.endsWith("!meta-lookup")
          ? "string | null"
          : r.path === "/system!available-gaze-frequencies"
            ? "readonly number[]"
            : r.path.endsWith("!meta-keys")
              ? "readonly string[]"
              : value(r.result)) +
        "}";
    if (kind === "signal")
      out +=
        specialSignal[r.path] ??
        "readonly [" +
          r.args.map((t, i) => "arg" + i + ": " + value(t)).join(", ") +
          "]";
    out += ";\n";
  }
  out += "}\n";
}
out +=
  "export interface Glasses3WritableProperties {\n" +
  rows
    .filter((r) => r.kind === "property" && r.writable)
    .map(
      (r) =>
        "/** Explicit native write;no automatic retry,readback or hidden setting change. */\nreadonly " +
        key(r.path) +
        ": " +
        prop(r) +
        (r.nullable ? " | null" : "") +
        ";",
    )
    .join("\n") +
  "\n}\n";
out +=
  "export type Glasses3ObjectPath = " +
  objects
    .map(
      (p) =>
        "`" +
        p
          .replaceAll("<UUID>", "${string}")
          .replaceAll("<SerialNumber>", "${string}") +
        "`",
    )
    .join(" | ") +
  ";\n";
await writeFile(new URL("api-types.ts", root), out);
const guide = [
  "# Glasses3 native API signatures",
  "",
  "Independent wire-signature inventory from the pinned2.2.4 API snapshot. All calls are explicit; no vendor prose,SDK implementation,observed device IDs or recording lists are redistributed. Object/array contents remain JSON where the source supplies no deeper schema; known gaze/IMU/event records have separate precise types. See [the workflow guide](docs/motion/TOBII-GLASSES3.md).",
  "",
  "Use `client.get(property)`, `client.set(writableProperty,value)`, `client.call(action,args)` and `client.subscribe(signal,callback)`. Each RPC result includes `data`, original parsed `raw`, and exact `text`. Action arguments are a positional array;property writes are a scalar body;subscription/unsubscription use null/numeric ID. `<UUID>` and `<SerialNumber>` are validated dynamic path segments.",
  "",
];
for (const [title, kind] of [
  ["Properties", "property"],
  ["Actions", "action"],
  ["Signals", "signal"],
]) {
  guide.push(
    "## " + title,
    "",
    "| Native path | Expected wire shape |",
    "| --- | --- |",
  );
  for (const r of rows.filter((r) => r.kind === kind)) {
    const shape =
      kind === "property"
        ? (r.writable ? "read/write " : "read ") +
          r.type +
          (r.nullable ? " or null" : "")
        : kind === "action"
          ? "[" +
            r.args.join(", ") +
            "] → " +
            (r.path.endsWith("!meta-lookup")
              ? "bytes or null"
              : (r.result ?? "null"))
          : "[" + r.args.join(", ") + "]";
    guide.push("| `" + r.path + "` | " + shape + " |");
  }
  guide.push("");
}
await writeFile(
  new URL("../docs/motion/TOBII-GLASSES3-API.md", import.meta.url),
  guide.join("\n"),
);
console.log(
  JSON.stringify({
    objects: objects.length,
    properties: rows.filter((r) => r.kind === "property").length,
    actions: rows.filter((r) => r.kind === "action").length,
    signals: rows.filter((r) => r.kind === "signal").length,
    writable: rows.filter((r) => r.writable).length,
    sourceBlob: expected,
    vendorProseOrCodeCopied: false,
  }),
);
