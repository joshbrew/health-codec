"""Original nonvisual test of the trusted custom display lifecycle,not a GUI renderer."""
def createDisplay(tracker, sdk):
    tracker.log('display:create')
    class Display(sdk.EyeLinkCustomDisplay):
        pass
    display = Display()
    display.tracker = tracker
    return display

def closeDisplay(display):
    display.tracker.log('display:close')
