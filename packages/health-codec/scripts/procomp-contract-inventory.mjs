/** Source-only historical contract inventory. Never loads COM or executes third-party code. */
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const hash = (text) => createHash("sha256").update(text).digest("hex");
const line = (text, at) => text.slice(0, at).split("\n").length;
export function inventoryProCompContract(text) {
  assert.equal(typeof text, "string");
  assert.ok(text.includes("compiler-generated file created 03/29/06"));
  const interfaces = [];
  for (const m of text.matchAll(
    /struct __declspec\(uuid\("([^"]+)"\)\)\s+(\w+)\s*:\s*(\w+)\s*\{([^}]*?)\};/g,
  )) {
    const [declaration, iid, name, base, body] = m,
      offset = m.index + declaration.indexOf("{") + 1,
      members = [];
    for (const v of body.matchAll(
      /virtual HRESULT __stdcall (\w+)\s*\([\s\S]*?\)\s*=\s*0\s*;/g,
    ))
      members.push({
        name: v[1],
        kind: v[1].startsWith("get_")
          ? "property-get"
          : v[1].startsWith("put_")
            ? "property-set"
            : "method",
        sourceLine: line(text, offset + v.index),
        declarationSha256: hash(v[0]),
      });
    const events = [];
    for (const e of body.matchAll(/^[ \t]*HRESULT (\w+)\s*\([\s\S]*?\)\s*;/gm))
      events.push({
        name: e[1],
        sourceLine: line(text, offset + e.index),
        declarationSha256: hash(e[0].trim()),
      });
    const dispatchEvents = name.startsWith("_");
    interfaces.push({
      name,
      iid,
      base,
      sourceLine: line(text, m.index),
      ownRawMemberCount: members.length,
      eventDeclarationCount: dispatchEvents ? events.length : 0,
      hresultWrapperCount: dispatchEvents ? 0 : events.length,
      disposition: "historical-contract-only-no-runtime-binding",
      members,
      events: dispatchEvents ? events : [],
      hresultWrappers: dispatchEvents ? [] : events,
    });
  }
  assert.equal(interfaces.length, 9);
  assert.equal(new Set(interfaces.map((i) => i.name)).size, 9);
  assert.equal(
    interfaces.reduce((n, i) => n + i.members.length, 0),
    Array.from(text.matchAll(/virtual HRESULT __stdcall /g)).length,
    "Every raw declaration must be inventoried exactly once",
  );
  const effective = (name, seen = new Set()) => {
    if (seen.has(name)) throw Error("Cyclic historical interface");
    seen.add(name);
    const i = interfaces.find((i) => i.name === name);
    return i ? i.ownRawMemberCount + effective(i.base, seen) : 0;
  };
  for (const i of interfaces) i.effectiveRawMemberCount = effective(i.name);
  const enums = [];
  for (const e of text.matchAll(/enum (TTLAPI_\w+)\s*\{([^}]+)\};/g))
    enums.push({
      name: e[1],
      sourceLine: line(text, e.index),
      memberCount: Array.from(e[2].matchAll(/\bTTLAPI_\w+\s*=/g)).length,
      declarationSha256: hash(e[0]),
    });
  const coclasses = [];
  for (const c of text.matchAll(
    /struct __declspec\(uuid\("([^"]+)"\)\)\s+(\w+);/g,
  ))
    coclasses.push({
      name: c[2],
      clsid: c[1],
      sourceLine: line(text, c.index),
    });
  assert.equal(
    coclasses.find((c) => c.name === "TTLLive").clsid,
    "897b372a-f588-4143-aa5d-3414d1dbc42e",
  );
  return {
    schemaVersion: 1,
    source: "TTLLiveCtrl.tlh",
    sourceSha256: hash(text),
    generated: "2006-03-29 19:20:14 (source-local time;timezone unknown)",
    platformEvidence:
      "Source labels Win32;no current architecture/runtime handshake performed",
    implemented: false,
    interfaces,
    enums,
    coclasses,
    summary: {
      interfaces: interfaces.length,
      ownRawMembers: interfaces.reduce((n, i) => n + i.ownRawMemberCount, 0),
      events: interfaces.reduce((n, i) => n + i.eventDeclarationCount, 0),
      enums: enums.length,
      enumMembers: enums.reduce((n, e) => n + e.memberCount, 0),
      coclasses: coclasses.length,
    },
  };
}
