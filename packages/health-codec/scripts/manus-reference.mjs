/** Development-only functional declaration reader. Never downloads or executes SDK code. */
export function parseManusReference(types, api) {
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\r\n]*/g, '');
  const source = strip(types), values = {}, limits = {}, enums = {}, structs = {}, functions = {};
  function expr(text) {
    const tokens = text.match(/\d+|[A-Za-z_]\w*|<<|[()+*\-]/g) ?? [];let at = 0;
    if (tokens.join('') !== text.replace(/\s/g, '')) throw Error('Unsupported constant: ' + text);
    function atom() { const t = tokens[at++];if (t === '(') { const n = shift();if (tokens[at++] !== ')') throw Error('Parenthesis');return n; }if (/^\d+$/.test(t)) return Number(t);if (!Object.hasOwn(values, t)) throw Error('Unknown constant: ' + t);return values[t]; }
    function multiply() { let n = atom();while (tokens[at] === '*') { at++;n *= atom(); }return n; }
    function add() { let n = multiply();while (['+', '-'].includes(tokens[at])) { const op = tokens[at++], b = multiply();n = op === '+' ? n + b : n - b; }return n; }
    function shift() { let n = add();while (tokens[at] === '<<') { at++;n <<= add(); }return n; }
    const result = shift();if (at !== tokens.length || !Number.isSafeInteger(result)) throw Error('Invalid constant');return result;
  }
  for (const m of source.matchAll(/^#define[ \t]+(\w+)[ \t]+([^\r\n]+)/gm)) {
    if (m[2].includes('"')) continue;
    limits[m[1]] = values[m[1]] = expr(m[2].trim());
  }
  for (const m of source.matchAll(/typedef\s+enum\s+(\w+)\s*\{([^}]+)\}\s*(\w+)\s*;/g)) {
    if (m[1] !== m[3]) throw Error('Enum alias');const row = {};let next = 0;
    for (const part of m[2].split(',').map(p => p.trim()).filter(Boolean)) {
      const e = part.match(/^(\w+)(?:\s*=\s*(.+))?$/);if (!e) throw Error('Enum syntax');
      const value = e[2] ? expr(e[2]) : next;row[e[1]] = values[e[1]] = value;next = value + 1;
    }
    enums[m[1]] = row;
  }
  for (const m of source.matchAll(/typedef\s+struct\s+(\w+)\s*\{([^}]+)\}\s*(\w+)\s*;/g)) {
    if (m[1] !== m[3]) throw Error('Struct alias');const row = [];
    for (const part of m[2].split(';').map(p => p.trim()).filter(Boolean)) {
      const f = part.match(/^(\w+)\s+(\w+)(?:\s*\[([^\]]+)\])?$/);if (!f) throw Error('Field syntax: ' + part);
      row.push({ name: f[2], type: f[1], ...(f[3] ? { capacity: expr(f[3]) } : {}) });
    }
    structs[m[1]] = row;
  }
  for (const m of strip(api).matchAll(/CORESDK_API\s+(\w+)\s+(CoreSdk_\w+)\s*\(([^;]*?)\)\s*;/g)) {
    functions[m[2]] = { returnType: m[1], parameters: m[3].trim().replace(/\s+/g, ' ') };
  }
  const callbacks = [...source.matchAll(/typedef\s+void\(\*(\w+)\)\(([^;]+)\);/g)].map(m => ({ name: m[1], parameters: m[2].trim().replace(/\s+/g, ' ') }));
  return { limits, enums, structs, functions, callbacks };
}

/** Active-prefix fields,checked against native capacity and the sibling count. */
export const manusArrayCounts = {
  TrackerSystem: { trackerSystemSettings: 'currentSettingsCount' },
  GestureProbabilities: { gestureData: 'gestureCount' },
  RawDeviceData: { sensorData: 'sensorCount' },
  ErgonomicsStream: { data: 'dataCount' },
  DeviceLandscape: { dongles: 'dongleCount', gloves: 'gloveCount' },
  UserLandscape: { users: 'userCount' },
  SkeletonLandscape: { skeletons: 'skeletonCount' },
  TrackerLandscape: { trackers: 'trackerCount' },
  TimeLandscape: { interfaces: 'interfaceCount' },
  NetDevicesLandscape: { netDevices: 'numberOfNetDevices' },
  ChainSettingsHand: { fingerChainIds: 'fingerChainIdsUsed' },
  ChainSettingsFoot: { toeChainIds: 'toeChainIdsUsed' },
  ChainSetup: { nodeIds: 'nodeIdCount' },
  Vertex: { weights: 'weightsCount' },
  TemporarySkeletonsInfoForSession: { skeletonInfo: 'skeletonCount' },
  TemporarySkeletonCountForAllSessions: { temporarySkeletonCountForSessions: 'sessionsCount' },
  TemporarySkeletonSessionsData: { temporarySkeletonsSessions: 'sessionsCount' },
};
