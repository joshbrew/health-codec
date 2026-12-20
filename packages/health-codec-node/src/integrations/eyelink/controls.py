"""Owned,explicit PyLink control workflows. No vendor implementation/code bundled."""
import hashlib
import importlib.util
import os
from pathlib import Path
import re
import stat
import sys
import tempfile

GRANTS = {'configure': 'configuration', 'message': 'messages', 'calibrate': 'calibration',
          'driftCorrect': 'calibration', 'openDataFile': 'files', 'closeDataFile': 'files', 'transferDataFile': 'files'}


class Controls:
    def __init__(self, owner, options, sdk, failure):
        self.s, self.o, self.sdk, self.Failure = owner, options, sdk, failure
        self.grants = options['controls']
        self.edf_open = self.edf_closed = False
        self.edf_close_needed = False
        self.edf_close_status = None
        self.edf_closed_ok = True
        self.graphics_closed = True
        self.pupil_unit = 'unknown'
        self.root = None
        self.display_module = None
        if options['edf'] is not None:
            self.root = Path(options['edf']['localDirectory']).resolve(strict=True)
            if not self.root.is_dir():
                raise failure('input')

    def idle(self):
        if self.s.active or self.s.stop_needed:
            raise self.Failure('ownership')
        if self.s.tracker.isConnected() != 1:
            raise self.Failure('device')
        mode = self.s.tracker.getCurrentMode()
        if type(mode) is not int or not mode & self.sdk.IN_IDLE_MODE or mode & self.sdk.IN_RECORD_MODE:
            raise self.Failure('ownership')

    def code(self, value):
        if type(value) is not int or abs(value) > 9007199254740991:
            raise self.Failure('format')
        return value

    def calibration_result(self):
        result = self.code(self.s.tracker.getCalibrationResult())
        message = self.s.tracker.getCalibrationMessage()
        if type(message) is not str or len(message.encode('utf-16-le', errors='surrogatepass')) > 8192:
            raise self.Failure('format')
        return {'result': result, 'message': message}

    def invoke(self, method, value):
        grant = GRANTS.get(method)
        if grant and grant not in self.grants:
            raise self.Failure('ownership')
        t = self.s.tracker
        if method == 'status':
            mode = list(t.getModeData()) if self.s.mode_ready else None
            if mode is not None and (len(mode) != 5 or any(type(v) is not int for v in mode)):
                raise self.Failure('format')
            clock = t.trackerTime()
            if type(clock) is not int or not -(2**63) <= clock < 2**63:
                raise self.Failure('format')
            return {'recordingActive': self.s.active, 'modeFlags': self.code(t.getCurrentMode()),
                    'trackerTime': clock, 'trackerVersionCode': self.code(t.getTrackerVersion()),
                    'modeData': mode, 'calibration': self.calibration_result()}
        if method == 'startRecording':
            self.idle()
            return {'result': self.s.start()}
        if method == 'stopRecording':
            if not self.s.stop_needed:
                raise self.Failure('ownership')
            self.s.stop()
            return None
        if method == 'message':
            if type(value) is not str or not re.fullmatch(r'[\x20-\x7e]{1,255}', value):
                raise self.Failure('input')
            return {'result': self.code(t.sendMessage(value))}
        self.idle()
        if method == 'configure':
            if type(value) is not dict or set(value) != {'commands'} or type(value['commands']) is not list or not 1 <= len(value['commands']) <= 6:
                raise self.Failure('input')
            # Finite commands originate in the canonical JS config builder. No arbitrary SDK dispatcher.
            expressions = [r'screen_pixel_coords = -?\d+ -?\d+ -?\d+ -?\d+',
                           r'link_sample_data = (?:LEFT|RIGHT|GAZE|HREF|PUPIL|AREA|GAZERES|STATUS|INPUT|BUTTON|HTARGET)(?:,(?:LEFT|RIGHT|GAZE|HREF|PUPIL|AREA|GAZERES|STATUS|INPUT|BUTTON|HTARGET))*',
                           r'link_event_filter = (?:LEFT|RIGHT|FIXATION|FIXUPDATE|SACCADE|BLINK|MESSAGE|BUTTON|INPUT)(?:,(?:LEFT|RIGHT|FIXATION|FIXUPDATE|SACCADE|BLINK|MESSAGE|BUTTON|INPUT))*',
                           r'link_event_data = (?:GAZE|GAZERES|HREF|AREA|VELOCITY|STATUS)(?:,(?:GAZE|GAZERES|HREF|AREA|VELOCITY|STATUS))*',
                           r'pupil_size_diameter = (?:YES|NO)', r'calibration_type = (?:H3|HV3|HV5|HV9|HV13)']
            if any(type(c) is not str or len(c) > 1024 or not any(re.fullmatch(p,c) for p in expressions) for c in value['commands']):
                raise self.Failure('input')
            result = []
            for command in value['commands']:
                code = self.code(t.sendCommand(command))
                if code != 0:
                    raise self.Failure('device', code)
                result.append({'command': command, 'result': code})
                if command.startswith('pupil_size_diameter = '):
                    self.pupil_unit = 'diameter-arbitrary' if command.endswith('YES') else 'area-arbitrary'
            return {'commands': result, 'pupilUnit': self.pupil_unit}
        if method == 'driftCorrect':
            if type(value) is not dict or set(value) != {'x', 'y'} or any(type(v) is not int or abs(v)>32767 for v in value.values()):
                raise self.Failure('input')
            result = self.code(t.doDriftCorrect(value['x'], value['y'], 0, 0))
            return {'result': result, 'calibration': self.calibration_result()}
        if method == 'calibrate':
            return self.calibrate()
        if method in ('openDataFile', 'closeDataFile', 'transferDataFile'):
            if self.o['edf'] is None:
                raise self.Failure('unsupported')
            if method == 'openDataFile':
                if self.edf_open or self.edf_closed:
                    raise self.Failure('ownership')
                self.edf_close_needed = True
                self.edf_closed_ok = False
                status = self.code(t.openDataFile(self.o['edf']['remoteName']))
                if status != 0:
                    raise self.Failure('device', status)
                self.edf_open = True
                return {'result': status}
            if method == 'closeDataFile':
                if not self.edf_open:
                    raise self.Failure('ownership')
                return {'result': self.close_edf()}
            return self.transfer()
        raise self.Failure('input')

    def close_edf(self):
        # Never retry an explicit failed/partial close during automatic cleanup.
        self.edf_close_needed = False
        self.edf_close_status = self.code(self.s.tracker.closeDataFile())
        if self.edf_close_status != 0:
            raise self.Failure('device', self.edf_close_status)
        self.edf_open, self.edf_closed, self.edf_closed_ok = False, True, True
        return self.edf_close_status

    def calibrate(self):
        path = self.o['graphicsModulePath']
        if path is None:
            raise self.Failure('unsupported')
        module = self.display_module
        if module is None:
            spec = importlib.util.spec_from_file_location('health_codec_eyelink_display', path)
            module = importlib.util.module_from_spec(spec)
            sys.modules[spec.name] = module
            try:
                spec.loader.exec_module(module)
            except Exception:
                sys.modules.pop(spec.name, None)
                raise
            self.display_module = module
        if not callable(getattr(module,'createDisplay',None)) or not callable(getattr(module,'closeDisplay',None)):
            raise self.Failure('input')
        display = None
        self.graphics_closed = False
        try:
            display = module.createDisplay(self.s.tracker, self.sdk)
            if not isinstance(display, self.sdk.EyeLinkCustomDisplay):
                raise self.Failure('format')
            graphics = self.sdk.openGraphicsEx(display)
            if graphics is not None and self.code(graphics) != 0:
                raise self.Failure('device', graphics)
            self.s.tracker.doTrackerSetup()
            return self.calibration_result()
        finally:
            stopped = True
            try:
                self.sdk.closeGraphics()
            except Exception:
                stopped = False
            if display is not None:
                try:
                    module.closeDisplay(display)
                except Exception:
                    stopped = False
            self.graphics_closed = stopped
            if not stopped:
                raise self.Failure('device')

    def transfer(self):
        if not self.edf_closed or not self.edf_closed_ok:
            raise self.Failure('ownership')
        o = self.o['edf']
        if Path(o['localDirectory']).resolve(strict=True) != self.root:
            raise self.Failure('ownership')
        destination = self.root / o['remoteName']
        if destination.exists() or destination.is_symlink():
            raise self.Failure('ownership')
        # Native download goes to a unique private staging path,EDF-only opt0.
        # maxBytes is a post-transfer admission limit,not an SDK disk quota.
        with tempfile.TemporaryDirectory(prefix='.health-codec-eyelink-', dir=self.root) as directory:
            staged = Path(directory) / o['remoteName']
            native = self.code(self.s.tracker.receiveDataFile(o['remoteName'], str(staged), 0))
            if native < 0:
                raise self.Failure('device', native)
            info = staged.lstat()
            if not stat.S_ISREG(info.st_mode) or info.st_size > o['maxBytes']:
                raise self.Failure('capacity')
            if native != info.st_size:
                raise self.Failure('format')
            digest = hashlib.sha256()
            with staged.open('rb') as file:
                while True:
                    chunk = file.read(65536)
                    if not chunk:
                        break
                    digest.update(chunk)
            # Atomic no-replace publication;unsupported filesystems fail explicitly.
            os.link(staged, destination)
            return {'remoteName': o['remoteName'], 'localPath': str(destination), 'bytes': info.st_size,
                    'nativeBytes': native, 'sha256': digest.hexdigest()}

    def close(self):
        if self.edf_close_needed:
            try:
                self.close_edf()
            except Exception:
                pass
        return {'edfClosed': self.edf_closed_ok, 'edfCloseStatus': self.edf_close_status, 'graphicsClosed': self.graphics_closed}
