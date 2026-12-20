// Original synthetic reports;not copied manufacturer/patient captures.
export const cnModels = ["CN-3000", "CN-6000", "CN-3500", "CN-6500"];
export const cnRecord = (type, fields = {}) => {
  const n = Math.max(1, ...Object.keys(fields).map(Number)),
    a = Array(n).fill("");
  a[0] = type;
  for (const [k, v] of Object.entries(fields)) a[Number(k) - 1] = v;
  return a.join("|") + "\r";
};
export const cnHeader = (model) =>
  cnRecord("H", {
    2: "\\^&",
    5: model + "^00-30^00001^^^SYNTHETIC^SITE-CODE",
    13: "E1394-97",
  });
export const cnResult = (fields = {}) =>
  cnRecord("R", {
    2: "1",
    3: "^^^041^PT sec^100.00^9^^^^1",
    4: "  10.2",
    5: "sec",
    7: "N",
    9: "F",
    13: "20261101013000",
    ...fields,
  });
export const cnApplication = (
  model = "CN-6500",
  results = [cnResult()],
  action = "N",
) =>
  Uint8Array.from(
    [
      ...(cnHeader(model) +
        cnRecord("P", { 2: "1", 5: "SYNTHETIC-ID", 6: "^First^Last" }) +
        cnRecord("O", {
          2: "1",
          4: "000001^01^       SAMPLE-1^B^E^M^0001",
          6: "R",
          12: action,
        }) +
        results.join("") +
        cnRecord("L", { 2: "1", 3: "N" })),
    ].map((c) => c.charCodeAt(0)),
  );
export const cnComments = [
  cnRecord("C", {
    2: "1",
    3: "I",
    4: "CAL^042^20260101^0000123^CALLOT",
    5: "I",
  }),
  cnRecord("C", { 2: "2", 3: "I", 4: "LOT^040^L1^^L3^L4^L5", 5: "I" }),
  cnRecord("C", {
    2: "3",
    3: "I",
    4: "QC^040^202610310201^^QCLOT1\\QC^040^202610300159^^QCLOT2",
    5: "I",
  }),
];
