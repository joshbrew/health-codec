/** Independent BioGraph selected text-export reader;no SDK,COM,TCP or backend download. */
export * from "../integrations/procomp/biograph/types.js";
export { openBioGraph } from "../integrations/procomp/biograph/reader.js";
export {
  connectBioGraph,
  bioGraphDevice,
} from "../integrations/procomp/biograph/device.js";
export type { BioGraphRoutes } from "../integrations/procomp/biograph/device.js";
