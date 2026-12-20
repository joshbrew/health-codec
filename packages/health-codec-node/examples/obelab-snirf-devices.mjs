import { nirsitSnirfDevice } from "health-codec-node/obelab/snirf";
/** Trusted demo registration;set these host values after mapping the permitted native subject to the server owner. */
export function createDevices() {
  const path = process.env.HEALTH_CODEC_OBELAB_SNIRF_PATH,
    subjectId = process.env.HEALTH_CODEC_OBELAB_SUBJECT_ID;
  if (!path || !subjectId)
    throw new Error(
      "Configure the host recording and permitted native SubjectID",
    );
  return {
    head: {
      setup: {},
      device: nirsitSnirfDevice({
        path,
        expected: { subjectId },
        ...(process.env.HEALTH_CODEC_OBELAB_SUBJECT_PATH
          ? { subject: process.env.HEALTH_CODEC_OBELAB_SUBJECT_PATH }
          : {}),
        batchRows: 256,
      }),
    },
  };
}
