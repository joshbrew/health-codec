"""Explicit development-only serializer comparison. No SDK client/socket is imported or executed."""
import json,sys,types,pathlib
root=pathlib.Path(sys.argv[1]).resolve()
package=types.ModuleType("weartsdk");package.__path__=[str(root/"weartsdk")];sys.modules["weartsdk"]=package
from weartsdk import WeArtMessages as M,WeArtCommon as C
out=[]
def emit(command,message):
    if hasattr(message,"_timestamp"):message._timestamp=1700000000123
    out.append({"command":command,"text":message.serialize()})
emit({"type":"StartFromClient","tracking":"DEFAULT"},M.StartFromClientMessage(C.TrackingType.DEFAULT))
emit({"type":"StartFromClient","tracking":"WEART_HAND","clientType":C.WEART_SDK_TYPE,"clientVersion":C.WEART_SDK_VERSION},M.StartFromClientMessage(C.TrackingType.WEART_HAND))
for name,cls in [("StopFromClient",M.StopFromClientMessage),("StartCalibration",M.StartCalibrationMessage),("StopCalibration",M.StopCalibrationMessage)]:
    emit({"type":name},cls())
for name,cls in [("RAW_DATA_ON",M.RawDataOn),("RAW_DATA_OFF",M.RawDataOff),("MW_GET_STATUS",M.GetMiddlewareStatus),("DEVICES_GET_STATUS",M.GetDevicesStatusMessage)]:
    emit({"type":name,"ts":1700000000123},cls())
for hand in [C.HandSide.Left,C.HandSide.Right]:
    for point in [C.ActuationPoint.Thumb,C.ActuationPoint.Index,C.ActuationPoint.Middle,C.ActuationPoint.Annular,C.ActuationPoint.Pinky,C.ActuationPoint.Palm]:
        cases=[
          ({"type":"temperature","level":.25},M.SetTemperatureMessage(.25)),
          ({"type":"force","force":[.25,0.,0.]},M.SetForceMessage([.25,0.,0.])),
          ({"type":"texture","index":21,"velocity":[.5,0.,.125],"volume":75.},M.SetTextureMessage(21,.125,75.)),
          ({"type":"stopTemperature"},M.StopTemperatureMessage()),
          ({"type":"stopForce"},M.StopForceMessage()),
          ({"type":"stopTexture"},M.StopTextureMessage())]
        for command,message in cases:
            command.update(handSide=M.HandsideToString(hand),point=M.ActuationPointToString(point))
            message.setHandSide(hand);message.setActuationPoint(point);emit(command,message)
tracking=[]
for mode in [C.TrackingType.DEFAULT,C.TrackingType.WEART_HAND]:
    message=M.TrackingMessage(mode)
    for name,value in [("RightThumbClosure",17),("RightIndexClosure",33),("RightMiddleClosure",91),("RightPalmClosure",44),("LeftThumbClosure",55),("LeftIndexClosure",66),("LeftMiddleClosure",77),("LeftPalmClosure",88),("RightThumbAbduction",99),("LeftThumbAbduction",111)]:
        setattr(message,"_TrackingMessage__"+name,value)
    tracking.append({"text":message.serialize(),"rightThumb":message.GetClosure(C.HandSide.Right,C.ActuationPoint.Thumb),"leftIndex":message.GetClosure(C.HandSide.Left,C.ActuationPoint.Index)})
print(json.dumps({"sdkVersion":C.WEART_SDK_VERSION,"commands":out,"tracking":tracking,"vendorNetworkExecuted":False}))
