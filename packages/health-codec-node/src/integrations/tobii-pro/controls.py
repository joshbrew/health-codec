"""Independent public-property projection and explicit Tobii SDK controls.
No arbitrary SDK dispatch,auto calibration,license persistence or retry.
"""
import math

GROUPS = ('configuration', 'calibration', 'licenses')
READS = {'getAllGazeOutputFrequencies': 'get_all_gaze_output_frequencies', 'getGazeOutputFrequency': 'get_gaze_output_frequency',
         'getAllEyeTrackingModes': 'get_all_eye_tracking_modes', 'getEyeTrackingMode': 'get_eye_tracking_mode',
         'getDisplayArea': 'get_display_area', 'retrieveCalibrationData': 'retrieve_calibration_data'}
WRITES = {'setGazeOutputFrequency': ('configuration', 'set_gaze_output_frequency'), 'setEyeTrackingMode': ('configuration', 'set_eye_tracking_mode'),
          'setDisplayArea': ('configuration', 'set_display_area'), 'setDeviceName': ('configuration', 'set_device_name'),
          'applyCalibrationData': ('calibration', 'apply_calibration_data'), 'applyLicenses': ('licenses', 'apply_licenses'),
          'clearAppliedLicenses': ('licenses', 'clear_applied_licenses')}

def identity(t):
    return {k: getattr(t, k) for k in ('address', 'serial_number', 'device_name', 'model', 'firmware_version', 'runtime_version')} | {'device_capabilities': list(t.device_capabilities)}

class ControlOwner:
    def __init__(self, tracker, sdk, options, failure):
        self.t, self.sdk, self.o, self.F = tracker, sdk, options, failure
        self.policy = options.get('controls', [])
        if not isinstance(self.policy, list) or len(self.policy) > 3 or len(set(self.policy)) != len(self.policy) or any(x not in GROUPS for x in self.policy): raise self.F('input')
        self.calibration, self.mode, self.leave_attempted = None, None, False

    def owned(self):
        if self.t.serial_number != self.o['serial'] or self.t.address != self.o['address']: raise self.F('ownership')

    def grant(self, group):
        if group not in self.policy: raise self.F('unsupported')

    def capability(self, value):
        if value not in self.t.device_capabilities: raise self.F('unsupported')

    def blob(self, value):
        if not isinstance(value, bytes) or not 1 <= len(value) <= 1048576: raise self.F('input')
        return value

    def point(self, value, n, finite=False):
        if not isinstance(value, (list, tuple)) or len(value) != n or any(type(x) not in (int, float) or (finite and not math.isfinite(x)) for x in value): raise self.F('format')
        return list(value)

    def area(self, a):
        return {k: self.point(getattr(a, k), 3) for k in ('bottom_left', 'bottom_right', 'top_left', 'top_right')} | {'width': a.width, 'height': a.height}

    def result(self, result):
        points = result.calibration_points
        if len(points) > 64: raise self.F('capacity')
        samples, out = 0, []
        for p in points:
            if len(p.calibration_samples) > 512-samples: raise self.F('capacity')
            samples += len(p.calibration_samples)
            rows = []
            for s in p.calibration_samples:
                rows.append({eye: {'position_on_display_area': self.point(getattr(s, eye).position_on_display_area, 2), 'validity': getattr(s, eye).validity} for eye in ('left_eye', 'right_eye')})
            out.append({'position_on_display_area': self.point(p.position_on_display_area, 2), 'calibration_samples': rows})
        return {'status': result.status, 'calibration_points': out}

    def invoke(self, method, value):
        self.owned()
        if method == 'getSystemTimeStamp':
            if value is not None: raise self.F('input')
            result = self.sdk.get_system_time_stamp()
        elif method in READS:
            if value is not None: raise self.F('input')
            result = getattr(self.t, READS[method])()
            if method == 'getDisplayArea': result = self.area(result)
            if method in ('getAllEyeTrackingModes', 'getAllGazeOutputFrequencies'):
                if len(result) > 256: raise self.F('capacity')
                result = list(result)
            if method == 'retrieveCalibrationData' and result is not None:
                if not isinstance(result, bytes) or len(result) > 1048576: raise self.F('capacity')
        elif method in WRITES:
            self.grant(WRITES[method][0])
            if self.calibration is not None: raise self.F('input')
            fn = getattr(self.t, WRITES[method][1])
            if method == 'clearAppliedLicenses':
                if value is not None: raise self.F('input')
                result = fn()
            elif method == 'setDisplayArea':
                self.capability('capability_can_set_display_area')
                if not isinstance(value, dict) or set(value) != {'bottom_left', 'top_left', 'top_right'}: raise self.F('input')
                area = {k: tuple(self.point(value[k], 3, True)) for k in value}
                result = fn(self.sdk.DisplayArea(area))
            elif method == 'applyLicenses':
                if not isinstance(value, list) or not 1 <= len(value) <= 16: raise self.F('input')
                total = 0
                for v in value:
                    self.blob(v)
                    total += len(v)
                    if total > 1048576: raise self.F('capacity')
                failed = fn([self.sdk.LicenseKey(v) for v in value])
                if len(failed) > 16: raise self.F('capacity')
                result = []
                total = 0
                for failure in failed:
                    key = failure.license_key.key_string
                    if not isinstance(key, bytes) or len(key) > 1048576-total: raise self.F('capacity')
                    total += len(key)
                    result.append({'license_key': {'key_string': key}, 'validation_result': failure.validation_result})
            elif method == 'applyCalibrationData': result = fn(self.blob(value))
            elif method == 'setGazeOutputFrequency':
                if type(value) not in (float, int) or not math.isfinite(value) or value <= 0: raise self.F('input')
                result = fn(value)
            else:
                if not isinstance(value, str) or len(value) > 4096 or (not value and method != 'setDeviceName') or any(ord(x) < 32 or ord(x) == 127 for x in value): raise self.F('input')
                result = fn(value)
        elif method.startswith('calibration'):
            self.grant('calibration')
            if method == 'calibrationEnter':
                if self.calibration is not None or value not in ('screen', 'monocular'): raise self.F('input')
                self.capability('capability_can_do_screen_based_calibration')
                if value == 'monocular': self.capability('capability_can_do_monocular_calibration')
                cls = self.sdk.ScreenBasedCalibration if value == 'screen' else self.sdk.ScreenBasedMonocularCalibration
                # Remember before entering:partial native entry must still get one cleanup attempt.
                self.calibration, self.mode, self.leave_attempted = cls(self.t), value, False
                result = self.calibration.enter_calibration_mode()
            else:
                if self.calibration is None: raise self.F('input')
                if method in ('calibrationCollect', 'calibrationDiscard'):
                    expected = {'x', 'y', 'eye'} if self.mode == 'monocular' else {'x', 'y'}
                    if not isinstance(value, dict) or set(value) != expected or any(type(value[k]) not in (float, int) or not math.isfinite(value[k]) or not 0 <= value[k] <= 1 for k in ('x', 'y')): raise self.F('input')
                    args = [value['x'], value['y']]
                    if self.mode == 'monocular':
                        if value['eye'] not in ('selected_eye_left', 'selected_eye_right', 'selected_eye_both'): raise self.F('input')
                        args.append(value['eye'])
                    result = getattr(self.calibration, 'collect_data' if method == 'calibrationCollect' else 'discard_data')(*args)
                elif method == 'calibrationCompute':
                    if value is not None: raise self.F('input')
                    result = self.result(self.calibration.compute_and_apply())
                elif method == 'calibrationLeave':
                    if value is not None or self.leave_attempted: raise self.F('input')
                    self.leave_attempted = True
                    result = self.calibration.leave_calibration_mode()
                    self.calibration, self.mode = None, None
                else: raise self.F('input')
        else: raise self.F('input')
        self.owned()
        return result

    def close(self):
        active = self.calibration is not None
        left = not active
        if active and not self.leave_attempted:
            self.leave_attempted = True
            try:
                self.calibration.leave_calibration_mode()
                left = True
            except Exception: pass
        self.calibration, self.t = None, None
        return {'calibrationWasActive': active, 'calibrationLeft': left}
