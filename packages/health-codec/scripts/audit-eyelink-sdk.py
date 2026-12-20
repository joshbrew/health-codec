"""Read public PyLink wheel source as AST; never import/execute/install SDK code.

Usage: python scripts/audit-eyelink-sdk.py <public-wheel> <facts-output.json>
Only API names, numeric constants, source hashes and inheritance facts are emitted.
The wheel/source/binaries are not copied into health-codec packages.
"""
import ast
import hashlib
import json
import pathlib
import re
import sys
import zipfile


def audit(path):
    with zipfile.ZipFile(path) as wheel:
        classes, hashes, functions, setup_calls = {}, {}, {}, []
        for name in ("pylink/tracker.py", "pylink/eyelink.py", "pylink/constants.py", "pylink/__version__.py"):
            raw = wheel.read(name)
            hashes[name] = hashlib.sha256(raw).hexdigest()
            tree = ast.parse(raw.decode("utf-8-sig"))
            if name.endswith(("tracker.py", "eyelink.py")):
                for function in tree.body:
                    if isinstance(function, ast.FunctionDef) and function.name in ('openGraphicsEx','closeGraphics'):
                        functions[function.name] = {'arguments': [a.arg for a in function.args.args],
                                                    'required': len(function.args.args)-len(function.args.defaults)}
                for call in ast.walk(tree):
                    if isinstance(call, ast.Call) and isinstance(call.func, ast.Attribute) and isinstance(call.func.value, ast.Name) and call.func.value.id == 'EyeLinkCBind' and call.func.attr == 'doTrackerSetup':
                        setup_calls.append(len(call.args)-1)
                for node in tree.body:
                    if not isinstance(node, ast.ClassDef):
                        continue
                    tuples = {}
                    for method in node.body:
                        if isinstance(method, ast.FunctionDef) and method.name == "__init__":
                            for assignment in ast.walk(method):
                                if isinstance(assignment, ast.Assign) and isinstance(assignment.value, ast.Tuple):
                                    for target in assignment.targets:
                                        if isinstance(target, ast.Attribute) and isinstance(target.value, ast.Name) and target.value.id == "self":
                                            tuples[target.attr] = len(assignment.value.elts)
                    methods = {}
                    for method in node.body:
                        if isinstance(method, ast.FunctionDef) and not method.name.startswith('_'):
                            methods[method.name] = {
                                "arguments": [a.arg for a in method.args.args[1:]],
                                "required": len(method.args.args) - 1 - len(method.args.defaults),
                            }
                            returns = [n.value for n in ast.walk(method) if isinstance(n, ast.Return)]
                            if len(returns) == 1 and isinstance(returns[0], ast.Attribute) and returns[0].attr in tuples:
                                methods[method.name]["tupleLength"] = tuples[returns[0].attr]
                    classes[node.name] = {
                        "bases": [ast.unparse(b) for b in node.bases], "methods": methods,
                    }
            elif name.endswith("constants.py"):
                constants = {}
                for node in tree.body:
                    if isinstance(node, ast.Assign) and isinstance(node.value, (ast.Constant, ast.UnaryOp)):
                        try:
                            value = ast.literal_eval(node.value)
                        except (ValueError, TypeError):
                            continue
                        if isinstance(value, (int, float)):
                            for target in node.targets:
                                if isinstance(target, ast.Name):
                                    constants[target.id] = value
        binary_name = next(n for n in wheel.namelist() if n.endswith('.pyd'))
        binary = wheel.read(binary_name)
        # Factual signatures + hashes only;never copy SDK documentation bodies.
        wanted = {'open', 'close', 'isConnected', 'getCurrentMode', 'getTrackerVersionString',
                  'startRecording', 'stopRecording', 'isRecording', 'getDataCount', 'getNextData', 'getFloatData',
                  'getModeData', 'trackerTime', 'getTrackerVersion', 'sendCommand', 'sendMessage',
                  'getCalibrationResult', 'getCalibrationMessage', 'doTrackerSetup', 'doDriftCorrect',
                  'openDataFile', 'closeDataFile', 'receiveDataFile'}
        native = {}
        for block in re.findall(rb'[\x09\x0a\x0d\x20-\x7e]{20,}', binary):
            first = block.splitlines()[0].decode('ascii')
            method = first.split('(')[0]
            if method in wanted and '(' in first:
                native[method] = {'signature': first, 'documentationSha256': hashlib.sha256(block).hexdigest()}
        if set(native) != wanted:
            raise ValueError('Selected public native documentation signatures changed')
    return {"schemaVersion": 1, "distribution": pathlib.Path(path).name,
            "wheelSha256": hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest(),
            "sourceHashes": hashes, "classes": classes, "constants": constants,
            "nativeBinary": {'path': binary_name, 'sha256': hashlib.sha256(binary).hexdigest()},
            "nativeMethods": native, "moduleFunctions": functions,
            "nativeSetupCallArgumentCounts": setup_calls,
            "rawOpticsAudit": {"typedClass": "rawSample", "toggle": "enablePCRSample",
                               "nativeReadContract": "not established by inspected public signatures/docstrings;not enabled or guessed"}}


if __name__ == "__main__":
    pathlib.Path(sys.argv[2]).write_text(json.dumps(audit(sys.argv[1]), indent=2) + "\n", encoding="utf-8")
