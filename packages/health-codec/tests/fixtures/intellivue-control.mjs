import { join, u16, u32, list, attr, packet } from "./intellivue.mjs";
export { join, u16, u32, list, attr };
export const offer = {
  profile: "philips-data-export-2015-08",
  minPollPeriodTicks125us: 8000,
  receiveMtu: 1364,
  transmitMtu: 1364,
  extension: {
    numericPeriod: "realtime",
    waveforms: true,
    enumerations: true,
    dynamicModalities: true,
  },
};
export const li = (n) =>
  n <= 254 ? Uint8Array.of(n) : join(Uint8Array.of(255), u16(n));
export const asn = (n) =>
  n <= 127
    ? Uint8Array.of(n)
    : n <= 255
      ? Uint8Array.of(129, n)
      : join(Uint8Array.of(130), u16(n));
export function accepted({
  bits = 0x8d000000,
  extension = true,
  shortMarker = false,
  period = 8000,
  rx = 1364,
  tx = 1364,
  options = [],
  extraProfiles = [],
  extraPackages = [],
  extAttrs = [],
  padding = 0,
  protocol = 0x80000000,
  nomenclature = 0x40000000,
  system = 0x00800000,
  revision = 0x80000000,
} = {}) {
  const packages = list(
    ...(extension ? [attr(0xf001, join(u32(bits), list(...extAttrs)))] : []),
    ...extraPackages,
  );
  const profile = attr(
    1,
    join(
      u32(revision),
      u32(period),
      u32(rx),
      u32(tx),
      u32(0xffffffff),
      u32(0x60000000),
      packages,
    ),
  );
  const user = join(
    u32(protocol),
    u32(nomenclature),
    u32(0),
    u32(system),
    u32(0x40000000),
    list(...options),
    list(profile, ...extraProfiles),
  );
  const marker = Uint8Array.from(
    shortMarker
      ? [0xbe, 0x80, 0x28, 0x80, 0x81]
      : [0xbe, 0x80, 0x28, 0x80, 2, 1, 2, 0x81],
  );
  // Synthetic presentation prefix;not a full ACSE conformance fixture.
  const body = join(
    new Uint8Array(padding).fill(0x55),
    marker,
    asn(user.length),
    user,
    new Uint8Array(16),
  );
  return join(Uint8Array.of(14), li(body.length), body);
}
export function mdsPacket(
  attrs = [],
  {
    eventObject = join(u16(33), u16(0), u16(0)),
    innerObject = eventObject,
    eventType = 3334,
    commandType = 1,
  } = {},
) {
  const payload = join(innerObject, list(...attrs));
  return packet({
    ro: 1,
    commandType,
    payload: join(
      eventObject,
      u32(0x12345678),
      u16(eventType),
      u16(payload.length),
      payload,
    ),
  });
}
