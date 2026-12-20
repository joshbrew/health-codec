export const channel = { type: "analog", index: 0 };
export const values = [
  { channel, value: -0.125 },
  { channel: { type: "calc", index: 2 }, value: 62.5, vendor: "retained" },
];
const escape = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export const scalar = (type, x) =>
  `<value><${type}>${escape(x)}</${type}></value>`;
export const structure = (x) =>
  `<value><struct>${Object.entries(x)
    .map(([k, v]) => `<member><name>${escape(k)}</name>${v}</member>`)
    .join("")}</struct></value>`;
export const array = (x) =>
  `<value><array><data>${x.join("")}</data></array></value>`;
export const xml = (value) =>
  `<?xml version="1.0"?><methodResponse><params><param>${value}</param></params></methodResponse>`;
export const latest = () =>
  array(
    values.map((v) =>
      structure({
        channel: structure({
          type: scalar("string", v.channel.type),
          index: scalar("int", v.channel.index),
        }),
        value: scalar("double", v.value),
        ...(v.vendor ? { vendor: scalar("string", v.vendor) } : {}),
      }),
    ),
  );
export const fault = () =>
  `<methodResponse><fault>${structure({ faultCode: scalar("int", 42), faultString: scalar("string", "private graph name") })}</fault></methodResponse>`;
export const argumentsFor = {
  getMPUnitType: [],
  getEnabledChannels: ["analog"],
  getChannelScaling: [channel],
  getSamplingRate: [],
  getDownsamplingDivider: [channel],
  getDataConnectionMethod: [],
  changeDataConnectionMethod: ["single"],
  getDataConnectionHostname: [],
  changeDataConnectionHostname: ["host<&>"],
  getTransportType: [],
  changeTransportType: ["tcp"],
  getUDPPacketSize: [],
  setUDPPacketSize: [512],
  getUDPBroadcastEnabled: [],
  changeUDPBroadcastEnabled: [true],
  getSingleConnectionModePort: [],
  changeSingleConnectionModePort: [15020],
  getDataDeliveryEnabled: [channel],
  changeDataDeliveryEnabled: [channel, true],
  getMostRecentSampleValueDeliveryEnabled: [channel],
  changeMostRecentSampleValueDeliveryEnabled: [channel, true],
  getDataConnectionPort: [channel],
  changeDataConnectionPort: [channel, 15020],
  getDataType: [channel],
  changeDataType: [channel, { type: "float", endian: "little" }],
  setDataConnectionTimeoutSec: [2],
  getMostRecentSampleValue: [channel],
  getMostRecentSampleValueArray: [],
  loadTemplate: [new Uint8Array([0, 255, 1])],
  getAcquisitionInProgress: [],
  toggleAcquisition: [],
  setOutputChannel: [channel, -0.25],
};
export const resultFor = {
  getMPUnitType: scalar("int", 200),
  getEnabledChannels: array([scalar("int", 0), scalar("int", 2)]),
  getChannelScaling: structure({
    scale: scalar("double", 0.1),
    offset: scalar("double", -2),
    vendor: scalar("string", "retained"),
  }),
  getSamplingRate: scalar("double", 2000),
  getDownsamplingDivider: scalar("int", 2),
  getDataConnectionMethod: scalar("string", "single"),
  getDataConnectionHostname: scalar("string", ""),
  getTransportType: scalar("string", "tcp"),
  getUDPPacketSize: scalar("int", 512),
  getUDPBroadcastEnabled: scalar("boolean", 0),
  getSingleConnectionModePort: scalar("int", 15020),
  getDataDeliveryEnabled: scalar("boolean", 1),
  getMostRecentSampleValueDeliveryEnabled: scalar("boolean", 1),
  getDataConnectionPort: scalar("int", 15020),
  getDataType: structure({
    type: scalar("string", "short"),
    endian: scalar("string", "little"),
  }),
  getMostRecentSampleValue: scalar("double", -0.125),
  getMostRecentSampleValueArray: latest(),
  getAcquisitionInProgress: scalar("boolean", 1),
};
export function fixtureXml(body) {
  const method = /<methodName>acq\.(\w+)<\/methodName>/.exec(body)?.[1];
  if (!Object.hasOwn(argumentsFor, method))
    throw new Error("Unexpected fixture method");
  return xml(resultFor[method] ?? scalar("int", 0));
}
export const fixtureFetch = async (_url, init) =>
  new Response(fixtureXml(init.body), {
    headers: { "content-type": "text/xml" },
  });
