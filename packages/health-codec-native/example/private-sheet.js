import { CapacitorHttp } from '@capacitor/core';
import { createDriveFetchRequest, createGoogleDriveArchive } from '../../health-codec-zepp/lib/google-drive.mjs';

export async function withPrivateSheet(provider, token, signal, action) {
  const request = createDriveFetchRequest({ sheets: true, fetch: async (url, input) => {
    if (input.signal.aborted) throw new DOMException('Google request cancelled', 'AbortError');
    const result = await CapacitorHttp.request({ url, method: input.method, headers: input.headers,
      data: input.body, responseType: 'text', disableRedirects: true, connectTimeout: 10000, readTimeout: 15000 });
    const body = [204, 205, 304].includes(result.status) ? null :
      typeof result.data === 'string' ? result.data : JSON.stringify(result.data);
    return new Response(body, { status: result.status, headers: result.headers });
  } });
  const getAccessToken = () => token;
  const about = await request({ url: 'https://www.googleapis.com/drive/v3/about?fields=user(permissionId)', headers: { Authorization: 'Bearer ' + token }, signal });
  if (!about.data?.user?.permissionId) throw Error('Google account access could not be verified.');
  const archive = createGoogleDriveArchive({
    request: input => request({ ...input, signal }), getAccessToken, expectedPermissionId: about.data.user.permissionId,
  });
  try {
    const spreadsheet = await archive.privateWearableSpreadsheet(provider, { create: true });
    if (signal.aborted) throw new DOMException('Google request cancelled', 'AbortError');
    return await action({ spreadsheet, getAccessToken, request });
  } finally { archive.close(); }
}
