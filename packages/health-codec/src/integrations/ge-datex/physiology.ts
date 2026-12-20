import { datexNumericFields as f } from "./physiology-fields.js";
import { DatexError as E, type DatexDescriptor } from "./types.js";
import type {
  DatexGroup,
  DatexPhysiology,
  DatexBasicData,
  DatexExt1Data,
  DatexExt2Data,
  DatexExt3Data,
  DatexEegChannel,
} from "./physiology-types.js";
export function decodePhysiology(
  raw: Uint8Array,
  descriptor: DatexDescriptor,
): DatexPhysiology {
  if (raw.length !== 278) throw new E("format");
  const body = raw.subarray(4, 274),
    v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
    classWord = v.getUint16(276, true),
    classId = (classWord >>> 8) & 15;
  let offset = 0;
  const take = (n: number) => {
    if (offset + n > body.length) throw new E("format");
    const b = body.subarray(offset, offset + n);
    offset += n;
    return b;
  };
  function group<const K extends readonly string[]>(
    keys: K,
    extra = 0,
    header = true,
  ): DatexGroup<Record<K[number], number>> {
    const b = take((header ? 6 : 0) + keys.length * 2 + extra),
      d = new DataView(b.buffer, b.byteOffset, b.byteLength),
      values: Record<string, number> = {};
    keys.forEach(
      (key, i) => (values[key] = d.getInt16((header ? 6 : 0) + 2 * i, true)),
    );
    return {
      raw: b,
      header: header
        ? { status: d.getUint32(0, true), label: d.getUint16(4, true) }
        : undefined,
      values: values as Record<K[number], number>,
      reserved: b.subarray(b.length - extra),
    };
  }
  const pressure = () => group(f.basic.p1),
    temperature = () => group(f.basic.t1);
  const base = {
    kind: "physiology" as const,
    raw,
    descriptor,
    timeSeconds: v.getUint32(0, true),
    body,
    marker: v.getUint8(274),
    reserved: v.getUint8(275),
    classWord,
    classId,
  };
  switch (classId) {
    case 0: {
      const data: DatexBasicData = {
        ecg: group(f.basic.ecg),
        p1: pressure(),
        p2: pressure(),
        p3: pressure(),
        p4: pressure(),
        nibp: pressure(),
        t1: temperature(),
        t2: temperature(),
        t3: temperature(),
        t4: temperature(),
        spo2: group(f.basic.spo2),
        co2: group(f.basic.co2),
        o2: group(f.basic.o2),
        n2o: group(f.basic.o2),
        aa: group(f.basic.aa),
        flowVolume: group(f.basic.flowVolume),
        cardiacWedge: group(f.basic.cardiacWedge),
        nmt: group(f.basic.nmt),
        ecgExtra: group(f.basic.ecgExtra, 0, false),
        svo2: group(f.basic.svo2),
        p5: pressure(),
        p6: pressure(),
        reserved: take(2),
      };
      return { ...base, class: "basic", data };
    }
    case 1: {
      const ecg = group(
          f.ext1.ecgArrhythmia.slice(0, 3) as ["hr", "rr_time", "pvc"],
          36,
        ),
        ev = new DataView(
          ecg.reserved.buffer,
          ecg.reserved.byteOffset,
          ecg.reserved.byteLength,
        );
      const data: DatexExt1Data = {
        ecgArrhythmia: {
          ...ecg,
          values: { ...ecg.values, arrh_reserved: ev.getUint32(0, true) },
          reserved: ecg.reserved.subarray(4),
        },
        ecg12: group(f.ext1.ecg12),
        reserved: take(192),
      };
      return { ...base, class: "ext1", data };
    }
    case 2: {
      const nmt2 = group(f.ext2.nmt2);
      const eegRaw = take(72),
        eegView = new DataView(
          eegRaw.buffer,
          eegRaw.byteOffset,
          eegRaw.byteLength,
        );
      const channels = Array.from({ length: 4 }, (_, i) => {
        const b = eegRaw.subarray(8 + i * 16, 24 + i * 16),
          d = new DataView(b.buffer, b.byteOffset, b.byteLength);
        return {
          raw: b,
          ampl: d.getInt16(0, true),
          sef: d.getInt16(2, true),
          mf: d.getInt16(4, true),
          delta_proc: d.getInt16(6, true),
          theta_proc: d.getInt16(8, true),
          alpha_proc: d.getInt16(10, true),
          beta_proc: d.getInt16(12, true),
          bsr: d.getInt16(14, true),
        };
      }) as unknown as [
        DatexEegChannel,
        DatexEegChannel,
        DatexEegChannel,
        DatexEegChannel,
      ];
      const eeg: DatexExt2Data["eeg"] = {
        raw: eegRaw,
        header: {
          status: eegView.getUint32(0, true),
          label: eegView.getUint16(4, true),
        },
        values: { femg: eegView.getInt16(6, true), channels },
        reserved: eegRaw.subarray(72),
      };
      const bis = group(f.ext2.bis, 2),
        entropy = group(f.ext2.entropy, 16),
        reserved1 = take(58),
        eeg2Raw = take(31),
        eeg2View = new DataView(
          eeg2Raw.buffer,
          eeg2Raw.byteOffset,
          eeg2Raw.byteLength,
        );
      const data: DatexExt2Data = {
        nmt2,
        eeg,
        bis,
        entropy,
        reserved1,
        eeg2: {
          raw: eeg2Raw,
          header: {
            status: eeg2View.getUint32(0, true),
            label: eeg2View.getUint16(4, true),
          },
          values: {
            common_reference: eeg2View.getUint8(6),
            montage: Array.from(eeg2Raw.subarray(7, 15)) as [
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
            ],
          },
          reserved: eeg2Raw.subarray(15),
        },
        reserved: take(41),
      };
      return { ...base, class: "ext2", data };
    }
    case 3: {
      const data: DatexExt3Data = {
        gasExchange: group(f.ext3.gasExchange),
        flowVolume2: group(f.ext3.flowVolume2, 14),
        balanceGas: group(f.ext3.balanceGas),
        tonometry: group(f.ext3.tonometry),
        aa2: group(f.ext3.aa2, 16),
        reserved: take(154),
      };
      return { ...base, class: "ext3", data };
    }
    default:
      return { ...base, class: "unknown", data: undefined };
  }
}
