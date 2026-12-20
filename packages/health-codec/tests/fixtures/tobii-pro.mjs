export const source = {
  transport: "native",
  targetUserId: "owner",
  connectionId: "selected-tobii",
  deviceId: "fixture-tracker",
};
export function gaze() {
  return {
    device_time_stamp: 9223372036854775807n,
    system_time_stamp: 123456789,
    left_gaze_point_on_display_area: [-0, 1.5],
    right_gaze_point_on_display_area: [NaN, Infinity],
    left_gaze_point_in_user_coordinate_system: [1, 2, 3],
    right_gaze_point_in_user_coordinate_system: [4, 5, 6],
    left_gaze_origin_in_user_coordinate_system: [7, 8, 9],
    right_gaze_origin_in_user_coordinate_system: [10, 11, 12],
    left_gaze_point_validity: 1,
    right_gaze_point_validity: 0,
    left_gaze_origin_validity: true,
    right_gaze_origin_validity: false,
    left_pupil_diameter: 3.4,
    right_pupil_diameter: NaN,
    left_pupil_validity: 1,
    right_pupil_validity: 0,
    unknown_native_field: { untouched: [1, "raw"] },
  };
}
export function metadata(streams = ["gaze"]) {
  return {
    address: "tet-tcp://fixture",
    serial_number: "FIX",
    device_name: "",
    model: "synthetic",
    firmware_version: "fixture",
    runtime_version: "fixture",
    device_capabilities: ["capability_has_gaze_data"],
    packageVersion: "2.1.0",
    sdkVersion: "2.1.0.3",
    pythonVersion: [3, 10, 0],
    streams,
    queuePolicy: "fail-closed",
    maxBufferedRecords: 1024,
    maxBufferedBytes: 8388608,
    batchRecords: 64,
    controlPolicy: [],
  };
}
export const batch = (data = gaze(), stream = "gaze", sequence = 1) => ({
  source,
  stream,
  records: [
    {
      stream,
      subscription: {
        gaze: "eyetracker_gaze_data",
        eyeOpenness: "eyetracker_eye_openness_data",
        externalSignal: "eyetracker_external_signal",
        timeSynchronization: "eyetracker_time_synchronization_data",
        userPosition: "eyetracker_user_position_guide",
        eyeImages: "eyetracker_eye_images",
        notifications: "eyetracker_notification_device_warnings",
        streamErrors: "eyetracker_stream_errors",
      }[stream],
      sequence,
      data,
    },
  ],
});
