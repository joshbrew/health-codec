"""Model-specific declarations over the canonical stdlib ABI loader."""
import json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'transports'/'process'/'python'))
from declaration_abi import Declarations,DeclarationABI,Failure,integer
SCHEMA=json.loads((Path(__file__).parent/'abi.json').read_text(encoding='utf-8'))
_declarations=Declarations(SCHEMA)
STRUCTURES=_declarations.structures
ctype=_declarations.ctype
snapshot=_declarations.snapshot
construct=_declarations.construct
class ABI(DeclarationABI):
    def __init__(self,path,expected_hash,library=None):super().__init__(path,expected_hash,_declarations,library)
    def enable_controls(self,names=None):self.bind(SCHEMA['controlFunctions']if names is None else{name:SCHEMA['controlFunctions'][name]for name in names})
