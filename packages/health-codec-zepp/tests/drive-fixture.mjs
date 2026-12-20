import { DriveError, createGoogleDriveArchive } from '../lib/google-drive.mjs';
export const snapshot = (n = 1) => ({ schema: 'health-codec.zepp.snapshot.v1', observedAt: 1700000000000 + n,
  heartRate: { current: 0, last: 70, resting: null }, steps: { current: 0, target: 5000 }, sleep: { info: { totalTime: 420, score: 80 }, stages: [], stageConstants: {} } });
export function driveFixture() {
  let count = 0;const files = new Map(), permissions = new Map(), calls = [];
  const state = { owner: 'owner-1', failIndexOnce: false, failUploadOnce: false, forbidden: false };
  const request = async input => {
    calls.push(input);const url = new URL(input.url), method = input.method || 'GET';
    if (state.forbidden) throw new DriveError('forbidden', 403);
    if (url.pathname === '/drive/v3/about') return { data: { user: { permissionId: state.owner, displayName: 'Synthetic owner', emailAddress: 'owner@example.test' } } };
    if (url.pathname.endsWith('/generateIds')) return { data: { ids: Array.from({ length: Number(url.searchParams.get('count')) }, () => `file-${++count}`) } };
    if (url.pathname === '/drive/v3/files' && method === 'GET') {
      const query = url.searchParams.get('q');
      const privateKey = /key='(healthCodecGoogleHealth|healthCodecSamsungHealth|healthCodecAppleHealth)'/.exec(query)?.[1];
      if (privateKey) return { data: { files: [...files.values()].map(file => file.metadata).filter(file => file.appProperties?.[privateKey] === 'v1') } };
      const folder = /^'([^']+)' in parents/.exec(query)[1];
      const dataset = /value='([^']+)'/.exec(query)[1];
      const part = /key='healthCodecWorkbookPart' and value='([^']+)'/.exec(query)?.[1];
      const matching = [...files.values()].map(file => file.metadata).filter(file => file.parents?.includes(folder) && file.appProperties?.healthCodecWearables === dataset && (part === undefined || file.appProperties.healthCodecWorkbookPart === part));
      return { data: { files: structuredClone(matching) } };
    }
    if (url.pathname === '/drive/v3/files' && method === 'POST') {
      const meta = JSON.parse(input.body);meta.id ??= `file-${++count}`;if (files.has(meta.id)) throw new DriveError('already-exists', 409);
      const item = { ...meta, owners: [{ permissionId: state.owner, me: true }], capabilities: { canEdit: true, canShare: true } };
      files.set(meta.id, { metadata: item });permissions.set(meta.id, [{ id: 'owner-1', type: 'user', role: 'owner', emailAddress: 'owner@example.test' }]);return { data: structuredClone(item) };
    }
    if (url.pathname === '/upload/drive/v3/files' && method === 'POST') {
      const boundary = input.headers['content-type'].split('boundary=')[1], parts = input.body.split('--' + boundary);
      const meta = JSON.parse(parts[1].split('\r\n\r\n')[1].trim()), text = parts[2].split('\r\n\r\n')[1].trim();
      if (files.has(meta.id)) throw new DriveError('already-exists', 409);
      const item = { ...meta, owners: [{ permissionId: state.owner, me: true }], capabilities: { canEdit: true, canShare: true }, resourceKey: 'resource-key' };
      files.set(meta.id, { metadata: item, text });
      if (state.failUploadOnce && meta.appProperties?.healthCodecHash) { state.failUploadOnce = false;throw new DriveError('temporary', 503); }
      return { data: structuredClone(item) };
    }
    const match = url.pathname.match(/^\/(?:upload\/)?drive\/v3\/files\/([^/]+)(?:\/permissions(?:\/([^/]+))?)?$/);
    if (!match) throw Error('unexpected-fixture-route:' + url.pathname);
    const [, id, pid] = match, item = files.get(id);if (!item) throw new DriveError('not-found', 404);
    if (url.pathname.includes('/permissions')) {
      const list = permissions.get(id) || [];
      if (method === 'GET') return { data: { permissions: structuredClone(list) } };
      if (method === 'DELETE') { permissions.set(id, list.filter(row => row.id !== pid));return { data: null }; }
      const body = JSON.parse(input.body);
      if (method === 'POST') { const value = { id: `permission-${++count}`, ...body };list.push(value);permissions.set(id, list);return { data: structuredClone(value) }; }
      const current = list.find(row => row.id === pid);Object.assign(current, body);return { data: structuredClone(current) };
    }
    if (method === 'PATCH') { item.text = input.body;if (state.failIndexOnce) { state.failIndexOnce = false;throw new DriveError('temporary', 503); }return { data: structuredClone(item.metadata) }; }
    if (url.searchParams.get('alt') === 'media') return { data: item.text };
    return { data: structuredClone(item.metadata) };
  };
  const archive = createGoogleDriveArchive({ request, getAccessToken: async () => 'synthetic-token', expectedPermissionId: 'owner-1' });
  const dataset = async () => { const plan = await archive.prepareDataset();return archive.createDataset(plan); };
  return { request, archive, dataset, files, permissions, calls, state };
}
