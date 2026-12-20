import { createSnirfHdf5Backend } from "health-codec/files/snirf";
import {importNodeBackend} from '../../backends/load.mjs';
/** Optional peer loads only inside the owned optical-file worker. */
export async function openHdf5(path) {
  const h5 = await importNodeBackend('snirf-hdf5');
  await h5.ready;
  return createSnirfHdf5Backend(h5, path);
}
