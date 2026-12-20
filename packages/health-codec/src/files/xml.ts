import {binaryFile, fileBytes, checkImportAbort, HealthImportError, importInteger, utf8Length, type BinaryFileSource} from './binary.js';
export interface XmlAttribute {readonly name: string; readonly localName: string; readonly namespaceURI: string; readonly value: string}
export type XmlEvent =
  | {readonly kind: 'start' | 'end'; readonly name: string; readonly localName: string; readonly namespaceURI: string; readonly depth: number; readonly attributes: readonly XmlAttribute[]; readonly raw: string; readonly offset: number}
  | {readonly kind: 'text'; readonly text: string; readonly raw: string; readonly depth: number; readonly offset: number}
  | {readonly kind: 'declaration' | 'comment' | 'instruction'; readonly raw: string; readonly depth: number; readonly offset: number};
export interface XmlReadOptions {
  readonly maxBytes?: number; readonly maxTokenChars?: number; readonly maxDepth?: number; readonly maxAttributes?: number; readonly maxEvents?: number;
  /** Permit an internal grammar declaration, as used by Apple Health exports. Entities and external references are always rejected; DTD defaults are not applied. */
  readonly allowInternalDoctype?: boolean; readonly signal?: AbortSignal;
}
const xmlName = /^[A-Za-z_][A-Za-z0-9_.-]*(?::[A-Za-z_][A-Za-z0-9_.-]*)?$/;
const validCode = (n: number) => n === 9 || n === 10 || n === 13 || n >= 32 && n <= 0xd7ff || n >= 0xe000 && n <= 0xfffd || n >= 0x10000 && n <= 0x10ffff;
function entities(text: string, offset: number): string {
  return text.replace(/&([^;]*);|&/g, (whole, name: string | undefined) => {
    if (name === undefined) throw new HealthImportError('format', offset);
    const fixed: Record<string, string> = {amp: '&', lt: '<', gt: '>', apos: "'", quot: '"'};
    if (Object.hasOwn(fixed, name)) return fixed[name];
    if (!/^#(?:[0-9]+|x[0-9a-fA-F]+)$/.test(name)) throw new HealthImportError('unsupported', offset);
    const n = name[1] === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1)); if (!validCode(n)) throw new HealthImportError('format', offset);
    return String.fromCodePoint(n);
  });
}
/** Incremental, namespace-aware UTF-8 XML events for health exports. ASCII element/attribute names are supported; diagnostics use character offsets. No DOM, entity fetching or schema execution. */
export async function* readXmlStream(input: AsyncIterable<Uint8Array>, options: XmlReadOptions = {}): AsyncGenerator<XmlEvent> {
  const maxBytes = importInteger(options.maxBytes ?? 8 * 1024 ** 3, 1, Number.MAX_SAFE_INTEGER), maxToken = importInteger(options.maxTokenChars ?? 1024 ** 2, 64, 16 * 1024 ** 2);
  const maxDepth = importInteger(options.maxDepth ?? 64, 1, 256), maxAttributes = importInteger(options.maxAttributes ?? 256, 1, 4096), maxEvents = importInteger(options.maxEvents ?? 20_000_000, 1, 100_000_000);
  const decoder = new TextDecoder('utf-8', {fatal: true}), stack: {name: string; localName: string; namespaceURI: string; ns: Record<string, string>}[] = [];
  const baseNS = Object.assign(Object.create(null), {xml: 'http://www.w3.org/XML/1998/namespace'});
  let buffer = '', total = 0, offset = 0, count = 0, root = false, rootClosed = false, doctype = false;
  function* drain(final: boolean): Generator<XmlEvent> {
    while (buffer) {
      checkImportAbort(options.signal);
      if (offset === 0 && buffer[0] === '\uFEFF') {buffer = buffer.slice(1); offset++; continue;}
      let end = -1;
      if (buffer[0] !== '<') {end = buffer.indexOf('<'); if (end < 0 && final) end = buffer.length;}
      else if (buffer.startsWith('<!--')) {const p = buffer.indexOf('-->'); if (p >= 0) end = p + 3;}
      else if (buffer.startsWith('<![CDATA[')) {const p = buffer.indexOf(']]>'); if (p >= 0) end = p + 3;}
      else if (buffer.startsWith('<?')) {const p = buffer.indexOf('?>'); if (p >= 0) end = p + 2;}
      else {
        let quote = '', brackets = 0;
        for (let i = 1; i < buffer.length; i++) {const c = buffer[i]; if (quote) {if (c === quote) quote = '';} else if (c === '"' || c === "'") quote = c; else if (c === '[') brackets++; else if (c === ']') brackets--; else if (c === '>' && brackets === 0) {end = i + 1; break;}}
      }
      if (end < 0) {if (buffer.length > maxToken) throw new HealthImportError('capacity', offset); if (final) throw new HealthImportError('truncated', offset); return;}
      if (end > maxToken || ++count > maxEvents) throw new HealthImportError('capacity', offset);
      const raw = buffer.slice(0, end), at = offset; buffer = buffer.slice(end); offset += end;
      for (const c of raw) if (!validCode(c.codePointAt(0)!)) throw new HealthImportError('format', at);
      if (raw[0] !== '<') {
        if (raw.includes(']]>')) throw new HealthImportError('format', at);
        const text = entities(raw.replace(/\r\n?/g, '\n'), at);
        if (!stack.length && text.trim()) throw new HealthImportError('format', at);
        yield {kind: 'text', text, raw, depth: stack.length, offset: at}; continue;
      }
      if (raw.startsWith('<!--')) {if (raw.slice(4, -3).includes('--') || raw.endsWith('--->')) throw new HealthImportError('format', at); yield {kind: 'comment', raw, depth: stack.length, offset: at}; continue;}
      if (raw.startsWith('<![CDATA[')) {if (!stack.length) throw new HealthImportError('format', at); yield {kind: 'text', text: raw.slice(9, -3).replace(/\r\n?/g, '\n'), raw, depth: stack.length, offset: at}; continue;}
      if (raw.startsWith('<?')) {
        if (/^<\?xml(?:\s|\?)/i.test(raw) && (root || at > 1 || /encoding\s*=\s*['"](?!utf-8['"])/i.test(raw))) throw new HealthImportError('unsupported', at);
        yield {kind: 'instruction', raw, depth: stack.length, offset: at}; continue;
      }
      if (raw.startsWith('<!')) {
        if (!options.allowInternalDoctype || root || doctype || !/^<!DOCTYPE\s+[A-Za-z_]/.test(raw) || /<!ENTITY|\b(?:SYSTEM|PUBLIC)\s+['"]|%\s*[A-Za-z_]/i.test(raw)) throw new HealthImportError('unsupported', at);
        doctype = true; yield {kind: 'declaration', raw, depth: 0, offset: at}; continue;
      }
      if (raw.startsWith('</')) {
        const name = raw.slice(2, -1).trim(); const entry = stack.pop();
        if (!xmlName.test(name) || !entry || entry.name !== name) throw new HealthImportError('format', at);
        yield {kind: 'end', name, localName: entry.localName, namespaceURI: entry.namespaceURI, depth: stack.length, attributes: [], raw, offset: at};
        if (!stack.length) rootClosed = true; continue;
      }
      const selfClosing = raw.endsWith('/>'), body = raw.slice(1, selfClosing ? -2 : -1);
      const head = /^([^\s]+)([\s\S]*)$/.exec(body); if (!head || !xmlName.test(head[1]) || rootClosed) throw new HealthImportError('format', at);
      const name = head[1], attrs: {name: string; value: string}[] = []; let rest = head[2];
      while (rest.trim()) {
        const match = /^\s+([^\s=]+)\s*=\s*(["'])([\s\S]*?)\2/.exec(rest);
        if (!match || !xmlName.test(match[1]) || match[3].includes('<') || attrs.some(a => a.name === match[1])) throw new HealthImportError('format', at);
        if (attrs.length >= maxAttributes) throw new HealthImportError('capacity', at);
        attrs.push({name: match[1], value: entities(match[3].replace(/\r\n?|\n|\t/g, ' '), at)}); rest = rest.slice(match[0].length);
      }
      if (stack.length >= maxDepth) throw new HealthImportError('capacity', at);
      const ns: Record<string, string> = Object.create(stack.at(-1)?.ns ?? baseNS);
      for (const attr of attrs) if (attr.name === 'xmlns' || attr.name.startsWith('xmlns:')) {
        const prefix = attr.name === 'xmlns' ? '' : attr.name.slice(6);
        if (prefix === 'xmlns' || prefix === 'xml' && attr.value !== baseNS.xml || prefix !== 'xml' && attr.value === baseNS.xml || attr.value === 'http://www.w3.org/2000/xmlns/' || prefix && !attr.value) throw new HealthImportError('format', at);
        ns[prefix] = attr.value;
      }
      const resolve = (q: string, attribute = false) => {const parts = q.split(':'), prefix = parts.length === 2 ? parts[0] : '';
        const uri = prefix ? ns[prefix] : attribute ? '' : ns[''] ?? ''; if (prefix && !uri) throw new HealthImportError('format', at);
        return {localName: parts.at(-1)!, namespaceURI: uri};};
      const resolved = resolve(name), expanded = new Set<string>();
      const attributes = attrs.map(a => {
        const r = a.name === 'xmlns' || a.name.startsWith('xmlns:') ? {localName: a.name === 'xmlns' ? 'xmlns' : a.name.slice(6), namespaceURI: 'http://www.w3.org/2000/xmlns/'} : resolve(a.name, true);
        const key = `${r.namespaceURI}\0${r.localName}`; if (expanded.has(key)) throw new HealthImportError('format', at); expanded.add(key); return {...a, ...r};
      });
      const depth = stack.length; root = true;
      yield {kind: 'start', name, ...resolved, depth, attributes, raw, offset: at};
      if (selfClosing) {yield {kind: 'end', name, ...resolved, depth, attributes: [], raw: '', offset}; if (!depth) rootClosed = true;}
      else stack.push({name, ...resolved, ns});
    }
  }
  try {
    for await (const chunk of input) {
      checkImportAbort(options.signal);
      if (!(chunk instanceof Uint8Array) || typeof SharedArrayBuffer !== 'undefined' && chunk.buffer instanceof SharedArrayBuffer) throw new HealthImportError('input');
      total += chunk.length; if (total > maxBytes) throw new HealthImportError('capacity', offset);
      for (let i = 0; i < chunk.length; i += 32768) {buffer += decoder.decode(chunk.subarray(i, i + 32768), {stream: true}); yield* drain(false);}
    }
    buffer += decoder.decode(); yield* drain(true);
    if (stack.length || !root || !rootClosed) throw new HealthImportError('truncated', offset);
  } catch (error) {throw error instanceof HealthImportError ? error : new HealthImportError('format', offset);}
}
/** Read an explicitly supplied source; at most one 32 KiB input range is outstanding. A string is encoded as UTF-8; external encodings are unsupported. */
export async function* readXml(input: BinaryFileSource | Uint8Array | Blob | string, options: XmlReadOptions = {}): AsyncGenerator<XmlEvent> {
  checkImportAbort(options.signal);
  const limit = options.maxBytes ?? 8 * 1024 ** 3;
  if (typeof input === 'string' ? utf8Length(input) > limit : input instanceof Uint8Array && input.byteLength > limit) throw new HealthImportError('capacity');
  const source = typeof input === 'string' ? binaryFile(new TextEncoder().encode(input)) : input instanceof Uint8Array || typeof Blob !== 'undefined' && input instanceof Blob ? binaryFile(input) : input as BinaryFileSource;
  if (!source || typeof source.read !== 'function' || !Number.isSafeInteger(source.size) || source.size < 0 || source.size > (options.maxBytes ?? 8 * 1024 ** 3)) throw new HealthImportError('capacity');
  async function* chunks() {for (let offset = 0; offset < source.size; offset += 32768) yield await fileBytes(source, offset, Math.min(32768, source.size - offset), options.signal);}
  yield* readXmlStream(chunks(), options);
}
/** Small metadata tree. Mixed text and child order are retained; namespace-qualified attributes remain an array. */
export interface XmlNode {readonly name: string; readonly localName: string; readonly namespaceURI: string; readonly attributes: readonly XmlAttribute[]; readonly content: readonly (XmlNode | string)[]}
export interface XmlRecord {readonly node: XmlNode; readonly rawXml: string; readonly offset: number}
export interface XmlRecordOptions {readonly maxRecordChars?: number; readonly maxRecordNodes?: number}
/** Select independent subtrees from SAX events without building the enclosing file tree. Nested selections belong to their selected parent. */
export async function* xmlRecords(events: AsyncIterable<XmlEvent>, select: (event: Extract<XmlEvent, {kind: 'start' | 'end'}>) => boolean, options: XmlRecordOptions = {}): AsyncGenerator<XmlRecord> {
  const maxChars = importInteger(options.maxRecordChars ?? 4 * 1024 ** 2, 1, 64 * 1024 ** 2), maxNodes = importInteger(options.maxRecordNodes ?? 100000, 1, 1000000);
  type MutableNode = {name: string; localName: string; namespaceURI: string; attributes: readonly XmlAttribute[]; content: (XmlNode | string)[]};
  let stack: MutableNode[] = [], raw: string[] = [], chars = 0, nodes = 0, offset = 0;
  for await (const event of events) {
    if (!stack.length && !(event.kind === 'start' && select(event))) continue;
    chars += event.raw.length; if (chars > maxChars) throw new HealthImportError('capacity', event.offset); raw.push(event.raw);
    if (event.kind === 'start') {
      if (++nodes > maxNodes) throw new HealthImportError('capacity', event.offset);
      const node: MutableNode = {name: event.name, localName: event.localName, namespaceURI: event.namespaceURI, attributes: event.attributes, content: []};
      if (stack.length) stack.at(-1)!.content.push(node); else offset = event.offset; stack.push(node);
    } else if (event.kind === 'text') stack.at(-1)!.content.push(event.text);
    else if (event.kind === 'end') {const node = stack.pop()!; if (!stack.length) {yield {node, rawXml: raw.join(''), offset}; raw = []; chars = 0; nodes = 0;}}
  }
  if (stack.length) throw new HealthImportError('truncated', offset);
}
