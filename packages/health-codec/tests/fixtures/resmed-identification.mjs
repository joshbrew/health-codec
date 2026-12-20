export const identificationSource = {
  targetUserId: "synthetic-owner",
  connectionId: "selected-card",
  deviceId: "host-selected-pap",
  transport: "file",
};
export const identificationJson =
  '\ufeff{ "FlowGenerator": {"IdentificationProfiles":{"Product":{"SerialNumber":"00001234","ProductCode":"039000","ProductName":"AirSense 11 AutoSet","Unknown":{"counter":9007199254740993,"decimal":1.2300}}}},"Other":[true,null]}\r\n';
export const identificationTgt =
  "\ufeff  #SRN 00001234\r\n#PCD 039000\n#PNA S9_(AutoSet)\r#EXTRA untouched\r\n#SRN SECOND\r\n#SRN THIRD\r\n#empty\nnot an instruction to run\n\n";
export const identificationBytes = (text = identificationJson) =>
  new TextEncoder().encode(text);
export function identificationFile(
  path = "Identification.json",
  text = identificationJson,
  extra = {},
) {
  let opens = 0,
    closes = 0,
    reads = 0;
  const bytes = identificationBytes(text),
    file = {
      path,
      size: bytes.length,
      open: async () => {
        opens++;
        return {
          input: {
            size: bytes.length,
            async read(offset, length) {
              reads++;
              return bytes.slice(offset, offset + length);
            },
          },
          async close() {
            closes++;
          },
        };
      },
      ...extra,
    };
  return { bytes, file, counts: () => ({ opens, closes, reads }) };
}
