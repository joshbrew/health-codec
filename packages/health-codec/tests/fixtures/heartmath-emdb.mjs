// Original synthetic native-record vectors,not vendor/customer database recordings.
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "native-session",
  deviceId: "emwave9",
  transport: "file",
};
export function words(values, width = 4, little = true) {
  const bytes = new Uint8Array(values.length * width),
    view = new DataView(bytes.buffer);
  values.forEach((v, i) =>
    width === 2
      ? view.setUint16(i * 2, v, little)
      : view.setInt32(i * 4, v, little),
  );
  return bytes;
}
export function fixture({ endian = 1, pulse = true } = {}) {
  const input = {
    databaseVersion: 9,
    row: {
      TestRecID: 9007199254740993n,
      ClientRecID: 7n,
      DateCreated: 1710000000n,
      LastModified: null,
      Title: "Zoë 東京",
      Comment: "opaque native note",
      CoreModuleVersion: "historical-test",
      SensorVersion: null,
      ChallengeLevel: 2,
      PulseStartTime: null,
      PulseEndTime: null,
      IBIStartTime: 1710000000n,
      IBIEndTime: 1710000003n,
      ZoneEPStartTime: 1709999999n,
      ZoneEPEndTime: 1710000003n,
      PulseIntervalTime: null,
      IBIIntervalTime: 2,
      EntrainmentIntervalTime: 500,
      PctMedium: 12.5,
      PctHigh: 80,
      Endian: endian,
      e2Starttime: null,
      e2DevID: "fixture-id",
      e2FWVer: null,
      Pulse: pulse ? words([0, 1, 65535, 42, 7], 2, endian === 1) : null,
      LiveIBI: words([800, 0, -1, 2147483647, -2147483648], 4, endian === 1),
      SampledIBI: words([900, 910, 920], 4, endian === 1),
      ArtifactFlag: words([0, -1, 3, 3], 4, endian === 1),
      AccumZoneScore: words([0, 4], 4, endian === 1),
      ZoneScore: words([0, 1, 2], 4, endian === 1),
      EntrainmentParameter: words([12345, -2], 4, endian === 1),
      Free2: 0,
      Free3: words([17, -99], 4, endian === 1),
      Tags: "keep tags 🙂",
      PowerSpectrum: new Uint8Array([0, 255, 3, 4, 5]),
    },
  };
  return {
    input,
    expected: {
      testRecId: input.row.TestRecID,
      clientRecId: input.row.ClientRecID,
      endian,
    },
    source,
  };
}
