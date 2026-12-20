"""Synthetic demand producer for the real helper/IPC path;no SDK binary/hardware.
Produces exact64-row bursts on demand,not a claim about a physical device clock/rate.
"""
from pathlib import Path
import importlib.util
path=Path(__file__).with_name('tobii_pro_fixture.py')
spec=importlib.util.spec_from_file_location('tobii_fixture',path)
fixture=importlib.util.module_from_spec(spec)
spec.loader.exec_module(fixture)

class Session(fixture.Session):
    def pull(self,stream):
        if stream=='gaze':
            callback=self.fake.tracker.callbacks[self.fake.EYETRACKER_GAZE_DATA]
            for _ in range(self.batch):callback(fixture.gaze())
        return super().pull(stream)

if __name__=='__main__':fixture.bridge.main(Session)
