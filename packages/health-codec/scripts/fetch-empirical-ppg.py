from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).resolve().parents[2] / 'dynamic-signal-filter' / 'scripts' / 'fetch-empirical-ppg.py'), run_name='__main__')
