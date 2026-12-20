import {
  join,
  u16,
  u32,
  list,
  attr,
  object,
  packet,
  options,
} from "./intellivue.mjs";
export { join, u16, u32, list, attr, object, packet, options };
export const unicode = (value) => {
  const bytes = [];
  for (let i = 0; i < value.length; i++)
    bytes.push(...u16(value.charCodeAt(i)));
  return join(u16(bytes.length), bytes);
};
export const label = (value) =>
  join(
    u16(value.length),
    Uint8Array.from(value, (c) => c.charCodeAt(0)),
  );
export const sized = (id, bytes) => join(u16(id), u16(bytes.length), bytes);
export function alarm(choice = 516) {
  const general = join(u16(65535), u32(0xffffffff), u16(17), u16(0x7e00));
  const payload =
    choice === 516
      ? join(general, unicode("** \ue40d\ud800\0"))
      : choice === 513
        ? general
        : Uint8Array.of(255, 128, 0);
  return join(
    u16(0x4182),
    u16(0x0123),
    u16(0x0401),
    u16(0xf708),
    object(),
    sized(choice, payload),
  );
}
export function metadataWire(layout) {
  switch (layout) {
    case "text":
      return unicode("A\ue40d\ud800\0");
    case "bytes":
      return join(u16(6), Uint8Array.of(255, 0, 128, 1, 2, 3));
    case "u16":
    case "i16":
      return u16(65535);
    case "u32":
      return u32(0xffffffff);
    case "resolution":
      return Uint8Array.of(4, 2);
    case "metric":
      return join(
        u32(8000),
        u16(130),
        u16(0xf000),
        Uint8Array.of(1, 3),
        u16(65535),
      );
    case "range":
      return join(u16(4), u16(65534));
    case "fixed":
      return list(join(u16(5), u16(32768)));
    case "grid":
      return list(join(u32(0xfd007d00), u16(100), u16(4)));
    case "calibration":
      return join(
        u32(0x007fffff),
        u32(0xff000140),
        u16(4),
        u16(65535),
        u16(2),
        u16(65535),
      );
    case "measure":
      return join(u32(0xff000140), u16(0x0aa0));
    case "enum":
      return join(
        u16(99),
        u16(0xa003),
        sized(4, join(u16(123), u32(0x00800000), u16(544))),
      );
    case "model":
      return join(label("PHI\0"), label("MP70\0\0"));
    case "localization":
      return join(u32(0x12345678), u16(33), u16(11));
    case "system-spec":
      return list(
        sized(258, list(join(u16(1), u16(6), u32(0xffffffff)))),
        sized(0xffff, Uint8Array.of(9)),
      );
    case "general":
      return list(
        sized(1, join(object(), object())),
        sized(9, Uint8Array.of(8)),
      );
    case "production":
      return list(join(u16(6), u16(1), label("J.00.00 ")));
    case "device-alert":
      return join(u16(0xf708), u16(65535), u16(1024), u16(4), u16(0x0404));
    case "alarms":
      return list(alarm());
    case "protocol":
      return list(join(u16(5), u16(1), u16(24105), u16(32768)));
    case "network":
      return Uint8Array.of(1, 2, 3, 4, 5, 6, 192, 168, 1, 9, 255, 255, 255, 0);
    case "text-ids":
      return list(u32(0xffffffff), u32(0x12345678));
    default:
      throw new Error("Unknown independent fixture layout");
  }
}
export const attributePacket = (...a) =>
  packet({ commandType: 3, payload: join(object(), list(...a)) });
