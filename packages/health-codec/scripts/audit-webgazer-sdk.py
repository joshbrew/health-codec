"""Static source/package audit only. Never imports or executes the optional SDK."""
import base64
import hashlib
import io
import json
import pathlib
import re
import sys
import tarfile

root = pathlib.Path(sys.argv[1])
registry = json.loads((root / "registry.json").read_text(encoding="utf-8"))
release = registry["versions"]["3.5.3"]
archive = (root / "package.tgz").read_bytes()
integrity = "sha512-" + base64.b64encode(hashlib.sha512(archive).digest()).decode()
assert integrity == release["dist"]["integrity"]
files = []
with tarfile.open(fileobj=io.BytesIO(archive), mode="r:gz") as tar:
    for name in ["package.json", "LICENSE.md", "src/index.mjs", "src/params.mjs", "src/facemesh.mjs", "src/ridgeReg.mjs", "src/ridgeWeightedReg.mjs", "src/ridgeRegThreaded.mjs", "src/util_regression.mjs", "src/util.mjs", "dist/webgazer.js"]:
        payload = tar.extractfile("package/" + name).read()
        assert payload == (root / "package" / name).read_bytes()
        files.append({"path": name, "bytes": len(payload), "sha256": hashlib.sha256(payload).hexdigest()})
    assets = []
    for member in sorted(tar.getmembers(), key=lambda m: m.name):
        if member.isfile() and member.name.startswith("package/dist/mediapipe/face_mesh/"):
            payload = tar.extractfile(member).read()
            assert payload == (root / member.name).read_bytes()
            assets.append({"path": member.name.removeprefix("package/"), "bytes": len(payload), "sha256": hashlib.sha256(payload).hexdigest()})
source = (root / "package/src/index.mjs").read_text(encoding="utf-8")
params = (root / "package/src/params.mjs").read_text(encoding="utf-8")
reg = (root / "package/src/util_regression.mjs").read_text(encoding="utf-8")
thread = (root / "package/src/ridgeRegThreaded.mjs").read_text(encoding="utf-8")
assert "callback(latestGazeData, elapsedTime)" in source
assert source.index("callback(latestGazeData, elapsedTime)") < source.index("var pred = util.bound(")
assert "await loop();" in source and "requestAnimationFrame(loop)" in source
assert "if (paused) {\n    return;" in source
assert "//webgazer.stopVideo();" in source
assert "localforage.clear();" in source
assert "saveDataAcrossSessions: true" in params
assert "var dataWindow = 50" in reg and "var trailDataWindow = 10" in reg
assert "this.dataClicks.push({'eyes':eyes, 'screenPos':screenPos, 'type':type})" in reg
assert "new Worker('ridgeWorker.mjs')" in thread
manifest = json.loads((root / "package/package.json").read_text(encoding="utf-8"))
assert manifest["version"] == "3.5.3" and manifest["license"] == "GPL-3.0-or-later"
facts = {
    "schemaVersion": 1,
    "sdkContract": "webgazer@3.5.3",
    "package": {"name": manifest["name"], "version": manifest["version"], "license": manifest["license"], "sourceCommit": release["gitHead"], "integrity": integrity, "tarball": release["dist"]["tarball"], "unpackedBytes": release["dist"]["unpackedSize"], "runtimeDependencies": manifest["dependencies"]},
    "sourceFiles": files,
    "runtimeAssets": assets,
    "nativeMethods": sorted(set(re.findall(r"webgazer\.(\w+)\s*=\s*(?:async\s+)?function", source))),
    "prediction": {"fields": ["x", "y", "eyeFeatures", "all"], "eyeFields": ["patch", "imagex", "imagey", "width", "height"], "all": "One native x/y or null per selected regression;baseline owns exactly one.", "unavailable": None, "coordinates": "CSS client/viewport pixels,not physical screen units", "confidence": "not provided", "time": "performance.now()-clockStart sampled before async prediction;milliseconds since begin,not camera exposure/UTC", "callbackBeforeDisplaySmoothingAndBounds": True},
    "calibration": {"automaticMouseListenersInBegin": True, "recordScreenPositionRequiresNotPaused": True, "getData": "native click-only eyes/screenPos/type rows,50-slot ring order;move trails are separate", "clickHistoryLimit": 50, "moveHistoryLimit": 10, "persistenceDefault": True, "clearDataClearsSharedLocalforage": True},
    "lifecycle": {"beginAndResumeEachAwaitOneLoopBeforeSchedulingNextRaf": True, "endDoesNotStopVideo": True, "selectedRegressions": ["ridge", "weightedRidge"], "threadedRidgeExcluded": "Hardcoded relative ridgeWorker.mjs URL,shared weights and no exposed owned-worker cleanup contract;not silently advertised as safe thread offload.", "execution": "DOM main-thread SDK in an owned frame;not a Worker implementation"},
    "implementationPolicy": {"saveDataAcrossSessions": False, "automaticMouseCalibration": False, "oneStartupWarmup": True, "thenOneInferencePerDemand": True, "cameraAudio": False, "sdkBundledInApi": False, "sdkExecutedByThisStaticAudit": False}
}
text = json.dumps(facts, indent=2) + "\n"
if len(sys.argv) > 2:
    pathlib.Path(sys.argv[2]).write_text(text, encoding="utf-8")
else:
    print(text, end="")
